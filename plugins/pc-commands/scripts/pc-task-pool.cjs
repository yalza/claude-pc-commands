#!/usr/bin/env node

/*
 * Durable worktree pool helper for /pc and /pcq.
 * It deliberately keeps orchestration state in a manifest outside the repo.
 * Executors write lane result files. The coordinator is the only writer of
 * the manifest, which keeps concurrent Codex and Claude lanes from racing on
 * the same handoff record.
 */

const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const TERMINAL = new Set(["done", "awaiting_cross_check", "failed", "blocked", "accepted"]);
const ACTIVE = new Set(["running", "unknown_running"]);

function fail(message, code = 1) {
  const error = new Error(message);
  error.exitCode = code;
  throw error;
}

function parseArgs(argv) {
  const values = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      values._.push(token);
      continue;
    }
    const equals = token.indexOf("=");
    if (equals > 2) {
      values[token.slice(2, equals)] = token.slice(equals + 1);
    } else {
      const key = token.slice(2);
      const next = argv[index + 1];
      if (next && !next.startsWith("--")) {
        values[key] = next;
        index += 1;
      } else {
        values[key] = true;
      }
    }
  }
  return values;
}

function absolute(value, label) {
  if (typeof value !== "string" || !value.trim()) fail(`${label} must be a non-empty path`);
  return path.resolve(value);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(`${file}: ${error.message}`);
  }
}

function writeJsonAtomic(file, value) {
  const directory = path.dirname(file);
  fs.mkdirSync(directory, { recursive: true });
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  try {
    fs.renameSync(temporary, file);
  } catch (error) {
    // Windows cannot replace an existing file with rename. Keep the critical
    // section short and make the fallback explicit.
    if (fs.existsSync(file)) fs.rmSync(file, { force: true });
    fs.renameSync(temporary, file);
  }
}

function now() {
  return new Date().toISOString();
}

function runtimeDirectory(manifestFile, manifest) {
  const directory = manifest.runtime_dir
    ? absolute(manifest.runtime_dir, "runtime_dir")
    : `${manifestFile}.runtime`;
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}

function laneResultFile(runtimeDir, laneId) {
  return path.join(runtimeDir, `${laneId}.result.json`);
}

function laneLogFile(runtimeDir, laneId, stream) {
  return path.join(runtimeDir, `${laneId}.${stream}.log`);
}

function normalizeClaim(value) {
  let claim = String(value).replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
  claim = claim.replace(/\/\*\*?$/, "").replace(/\/\*$/, "").replace(/\/$/, "");
  claim = path.posix.normalize(claim || ".");
  return claim || ".";
}

function claimsOverlap(left, right) {
  if (left === "." || right === ".") return true;
  return left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`);
}

function ensureObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(`${label} must be an object`);
}

function validateManifest(manifest, manifestFile) {
  ensureObject(manifest, "manifest");
  if (manifest.schema_version !== 1) fail("manifest.schema_version must be 1");
  for (const field of ["pool_id", "task_id"]) {
    if (typeof manifest[field] !== "string" || !manifest[field].trim()) fail(`manifest.${field} is required`);
  }
  const repo = absolute(manifest.repo, "repo");
  if (!fs.existsSync(repo)) fail(`repo does not exist: ${repo}`);
  if (!Array.isArray(manifest.lanes) || !manifest.lanes.length) fail("manifest.lanes must contain at least one lane");
  const ids = new Set();
  const branches = new Set();
  const worktrees = new Map();
  const claims = [];
  for (const lane of manifest.lanes) {
    ensureObject(lane, "lane");
    for (const field of ["lane_id", "owner", "worktree", "branch"]) {
      if (typeof lane[field] !== "string" || !lane[field].trim()) fail(`lane.${field} is required`);
    }
    if (ids.has(lane.lane_id)) fail(`duplicate lane_id: ${lane.lane_id}`);
    ids.add(lane.lane_id);
    if (branches.has(lane.branch)) fail(`duplicate branch: ${lane.branch}`);
    branches.add(lane.branch);
    const worktree = absolute(lane.worktree, `lane ${lane.lane_id}.worktree`);
    if (worktree.toLowerCase() === repo.toLowerCase()) fail(`lane ${lane.lane_id}.worktree cannot be the main repo`);
    const worktreeKey = worktree.toLowerCase();
    const prior = worktrees.get(worktreeKey);
    if (prior) fail(`lanes ${prior.lane_id} and ${lane.lane_id} share a worktree`);
    worktrees.set(worktreeKey, lane);
    if (!Array.isArray(lane.claimed_paths) || !lane.claimed_paths.length) fail(`lane ${lane.lane_id}.claimed_paths is required`);
    if (!Array.isArray(lane.depends_on)) lane.depends_on = [];
    for (const dependency of lane.depends_on) {
      if (typeof dependency !== "string") fail(`lane ${lane.lane_id}.depends_on must contain lane IDs`);
    }
    const normalizedClaims = lane.claimed_paths.map(value => {
      if (typeof value !== "string" || !value.trim()) fail(`lane ${lane.lane_id}.claimed_paths must contain strings`);
      const raw = value.replaceAll("\\", "/");
      if (raw.startsWith("/") || /^[a-z]:\//i.test(raw)) fail(`lane ${lane.lane_id} has an absolute claimed path`);
      const normalized = normalizeClaim(raw);
      if (normalized === ".." || normalized.startsWith("../")) fail(`lane ${lane.lane_id} claimed path escapes the repo: ${value}`);
      return normalized;
    });
    if (!lane.read_only) {
      for (const previous of claims) {
        for (const left of normalizedClaims) {
          for (const right of previous.claims) {
            if (claimsOverlap(left, right)) fail(`claimed path overlap: ${previous.lane_id} and ${lane.lane_id}`);
          }
        }
      }
      claims.push({ lane_id: lane.lane_id, claims: normalizedClaims });
    }
    lane.worktree = worktree;
  }
  for (const lane of manifest.lanes) {
    for (const dependency of lane.depends_on) if (!ids.has(dependency)) fail(`lane ${lane.lane_id} depends on unknown lane ${dependency}`);
  }
  detectCycles(manifest.lanes);
  manifest.repo = repo;
  if (manifest.integration_worktree) {
    manifest.integration_worktree = absolute(manifest.integration_worktree, "integration_worktree");
    if (manifest.integration_worktree.toLowerCase() === repo.toLowerCase()) fail("integration_worktree cannot be the main repo");
    if (worktrees.has(manifest.integration_worktree.toLowerCase())) fail("integration_worktree cannot share a lane worktree");
  }
  const integrationBranch = manifest.integration_branch || `pc/${manifest.task_id}/integration`;
  if (manifest.integration_worktree && branches.has(integrationBranch)) fail(`integration branch overlaps a lane: ${integrationBranch}`);
  manifest.integration_branch = integrationBranch;
  if (!Number.isInteger(manifest.max_parallel) || manifest.max_parallel < 1) manifest.max_parallel = manifest.lanes.length;
  manifest.events = Array.isArray(manifest.events) ? manifest.events : [];
  manifest._manifest_file = manifestFile;
  return manifest;
}

function detectCycles(lanes) {
  const byId = new Map(lanes.map(lane => [lane.lane_id, lane]));
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) fail(`dependency cycle includes lane ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).depends_on || []) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  }
  for (const lane of lanes) visit(lane.lane_id);
}

function git(repo, args, allowFailure = false) {
  const result = spawnSync("git", ["-C", repo, ...args], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0 && !allowFailure) fail(`git ${args.join(" ")} failed: ${(result.stderr || result.stdout || "").trim()}`);
  return result;
}

function branchAt(worktree) {
  const result = spawnSync("git", ["-C", worktree, "branch", "--show-current"], { encoding: "utf8", windowsHide: true });
  return result.status === 0 ? result.stdout.trim() : null;
}

function worktreeExists(worktree) {
  return fs.existsSync(path.join(worktree, ".git")) || fs.existsSync(path.join(worktree, "HEAD"));
}

function addWorktree(repo, worktree, branch, base) {
  fs.mkdirSync(path.dirname(worktree), { recursive: true });
  if (worktreeExists(worktree)) {
    const current = branchAt(worktree);
    if (current !== branch) fail(`worktree ${worktree} is on ${current || "no branch"}, expected ${branch}`);
    return "reused";
  }
  const validBranch = git(repo, ["check-ref-format", "--branch", branch], true);
  if (validBranch.status !== 0) fail(`invalid git branch: ${branch}`);
  const existingBranch = git(repo, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], true).status === 0;
  const args = ["worktree", "add"];
  if (!existingBranch) args.push("-b", branch);
  args.push(worktree, existingBranch ? branch : base);
  git(repo, args);
  return "created";
}

function appendEvent(manifest, type, fields = {}) {
  manifest.events.push({ at: now(), type, ...fields });
  if (manifest.events.length > 200) manifest.events = manifest.events.slice(-200);
}

function saveManifest(manifest, file) {
  const copy = { ...manifest };
  delete copy._manifest_file;
  writeJsonAtomic(file, copy);
}

function loadManifest(file) {
  const manifestFile = absolute(file, "manifest");
  if (!fs.existsSync(manifestFile)) fail(`manifest does not exist: ${manifestFile}`);
  return { manifest: validateManifest(readJson(manifestFile), manifestFile), file: manifestFile };
}

function initPool(file, json) {
  const { manifest } = loadManifest(file);
  const base = manifest.base_commit || "HEAD";
  git(manifest.repo, ["rev-parse", "--verify", base]);
  const changes = [];
  for (const lane of manifest.lanes) {
    changes.push({ lane_id: lane.lane_id, action: addWorktree(manifest.repo, lane.worktree, lane.branch, lane.base_commit || base) });
    if (!lane.status || lane.status === "planned") lane.status = "ready_to_dispatch";
    if (lane.delegate_required === undefined) lane.delegate_required = true;
    lane.worktree = absolute(lane.worktree, "worktree");
  }
  if (manifest.integration_worktree) {
    const integrationBranch = manifest.integration_branch || `pc/${manifest.task_id}/integration`;
    changes.push({ lane_id: "integration", action: addWorktree(manifest.repo, manifest.integration_worktree, integrationBranch, base) });
    manifest.integration_branch = integrationBranch;
  }
  appendEvent(manifest, "pool_initialized", { changes });
  saveManifest(manifest, file);
  return { command: "init", pool_id: manifest.pool_id, changes, lanes: manifest.lanes.map(summaryLane) };
}

function isAlive(pid) {
  if (!Number.isInteger(pid) || pid < 1) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function dependenciesReady(lane, byId) {
  return lane.depends_on.every(id => {
    const dependency = byId.get(id);
    return dependency && ["done", "accepted"].includes(dependency.status);
  });
}

function syncResults(manifest, runtimeDir) {
  let changed = false;
  for (const lane of manifest.lanes) {
    const resultFile = laneResultFile(runtimeDir, lane.lane_id);
    if (lane.status !== "running") continue;
    if (!fs.existsSync(resultFile)) {
      if (lane.status === "running" && lane.pid && !isAlive(lane.pid)) {
        lane.status = "blocked";
        lane.blocked_reason = "executor ended without a result file";
        lane.finished_at = now();
        changed = true;
      }
      continue;
    }
    const result = readJson(resultFile);
    if (result.attempt_id !== lane.attempt_id) continue;
    if (lane.last_result_at === result.finished_at) continue;
    lane.last_result_at = result.finished_at;
    lane.finished_at = result.finished_at;
    lane.exit_code = result.exit_code;
    lane.result_file = resultFile;
    lane.status = result.exit_code === 0 ? "awaiting_cross_check" : "failed";
    lane.pid = null;
    lane.remaining = result.exit_code === 0 ? null : `executor exited with code ${result.exit_code}`;
    changed = true;
  }
  return changed;
}

function summaryLane(lane) {
  return {
    lane_id: lane.lane_id,
    owner: lane.owner,
    status: lane.status || "planned",
    worktree: lane.worktree,
    branch: lane.branch,
    depends_on: lane.depends_on || [],
    pid: lane.pid || null,
    attempt_id: lane.attempt_id || null,
    delegate_required: lane.delegate_required !== false,
    started_at: lane.started_at || null,
    finished_at: lane.finished_at || null,
    barrier_wait: lane.barrier_wait ?? null,
    review_status: lane.review_status || "pending",
    cross_check_by: lane.cross_check_by || null,
    conflict_status: lane.conflict_status || null,
    result_file: lane.result_file || null,
    blocked_reason: lane.blocked_reason || null,
  };
}

function launchPool(file, json) {
  const { manifest } = loadManifest(file);
  const runtimeDir = runtimeDirectory(file, manifest);
  syncResults(manifest, runtimeDir);
  const byId = new Map(manifest.lanes.map(lane => [lane.lane_id, lane]));
  const running = manifest.lanes.filter(lane => ACTIVE.has(lane.status)).length;
  const started = [];
  for (const lane of manifest.lanes) {
    if (running + started.length >= manifest.max_parallel) break;
    if (!["planned", "ready_to_dispatch"].includes(lane.status) || lane.delegate_required === false) continue;
    if (!dependenciesReady(lane, byId)) continue;
    if (!lane.command || typeof lane.command.program !== "string" || !lane.command.program) {
      lane.status = "blocked";
      lane.blocked_reason = "lane.command.program is required for launch";
      appendEvent(manifest, "lane_blocked", { lane_id: lane.lane_id, reason: lane.blocked_reason });
      continue;
    }
    if (!worktreeExists(lane.worktree)) {
      lane.status = "blocked";
      lane.blocked_reason = `worktree does not exist: ${lane.worktree}`;
      appendEvent(manifest, "lane_blocked", { lane_id: lane.lane_id, reason: lane.blocked_reason });
      continue;
    }
    const attemptId = `${manifest.task_id}-${lane.lane_id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    lane.attempt_id = attemptId;
    const resultFile = laneResultFile(runtimeDir, lane.lane_id);
    if (fs.existsSync(resultFile)) fs.rmSync(resultFile, { force: true });
    lane.status = "running";
    lane.started_at = now();
    lane.pid = null;
    lane.runtime_dir = runtimeDir;
    const child = spawn(process.execPath, [__filename, "__run", "--manifest", file, "--lane", lane.lane_id, "--attempt-id", attemptId], {
      cwd: lane.worktree,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.on("error", error => {
      lane.status = "blocked";
      lane.pid = null;
      lane.blocked_reason = `could not start lane runner: ${error.message}`;
      appendEvent(manifest, "lane_blocked", { lane_id: lane.lane_id, reason: lane.blocked_reason });
      saveManifest(manifest, file);
    });
    lane.pid = child.pid;
    child.unref();
    started.push({ lane_id: lane.lane_id, pid: child.pid, attempt_id: attemptId });
  }
  appendEvent(manifest, "lanes_launched", { started });
  saveManifest(manifest, file);
  return { command: "launch", pool_id: manifest.pool_id, started, lanes: manifest.lanes.map(summaryLane) };
}

function runLane(file, laneId, attemptId) {
  const { manifest } = loadManifest(file);
  const lane = manifest.lanes.find(item => item.lane_id === laneId);
  if (!lane) fail(`unknown lane: ${laneId}`);
  const runtimeDir = runtimeDirectory(file, manifest);
  const stdout = fs.openSync(laneLogFile(runtimeDir, laneId, "stdout"), "a");
  const stderr = fs.openSync(laneLogFile(runtimeDir, laneId, "stderr"), "a");
  const args = Array.isArray(lane.command.args) ? lane.command.args.map(String) : [];
  const child = spawn(lane.command.program, args, {
    cwd: lane.worktree,
    env: { ...process.env, ...(lane.command.env || {}) },
    shell: false,
    windowsHide: true,
    stdio: ["ignore", stdout, stderr],
  });
  child.on("error", error => {
    writeJsonAtomic(laneResultFile(runtimeDir, laneId), { lane_id: laneId, attempt_id: attemptId, finished_at: now(), exit_code: 1, error: error.message });
    process.exitCode = 1;
  });
  child.on("exit", (code, signal) => {
    writeJsonAtomic(laneResultFile(runtimeDir, laneId), {
      lane_id: laneId,
      attempt_id: attemptId,
      finished_at: now(),
      exit_code: typeof code === "number" ? code : 1,
      signal: signal || null,
      stdout: laneLogFile(runtimeDir, laneId, "stdout"),
      stderr: laneLogFile(runtimeDir, laneId, "stderr"),
    });
    process.exitCode = typeof code === "number" ? code : 1;
  });
}

function statusPool(file, json) {
  const { manifest } = loadManifest(file);
  const runtimeDir = runtimeDirectory(file, manifest);
  const changed = syncResults(manifest, runtimeDir);
  if (changed) {
    appendEvent(manifest, "status_reconciled", {});
    saveManifest(manifest, file);
  }
  return {
    command: "status",
    pool_id: manifest.pool_id,
    task_id: manifest.task_id,
    runtime_dir: runtimeDir,
    active: manifest.lanes.filter(lane => ACTIVE.has(lane.status)).length,
    ready: manifest.lanes.filter(lane => ["planned", "ready_to_dispatch"].includes(lane.status) && lane.delegate_required !== false).length,
    lanes: manifest.lanes.map(summaryLane),
  };
}

function cleanupPool(file, json, force) {
  const { manifest } = loadManifest(file);
  const active = manifest.lanes.filter(lane => ACTIVE.has(lane.status));
  if (active.length) fail(`cannot cleanup while lanes are active: ${active.map(lane => lane.lane_id).join(", ")}`);
  const removed = [];
  for (const lane of manifest.lanes) {
    if (worktreeExists(lane.worktree)) {
      git(manifest.repo, ["worktree", "remove", ...(force ? ["--force"] : []), lane.worktree]);
      removed.push(lane.worktree);
    }
  }
  if (manifest.integration_worktree && worktreeExists(manifest.integration_worktree)) {
    git(manifest.repo, ["worktree", "remove", ...(force ? ["--force"] : []), manifest.integration_worktree]);
    removed.push(manifest.integration_worktree);
  }
  appendEvent(manifest, "pool_cleaned", { removed, force: Boolean(force) });
  saveManifest(manifest, file);
  return { command: "cleanup", pool_id: manifest.pool_id, removed };
}

function updateLane(file, args) {
  const { manifest } = loadManifest(file);
  const laneId = args.lane;
  const lane = manifest.lanes.find(item => item.lane_id === laneId);
  if (!lane) fail(`unknown lane: ${laneId}`);
  const allowed = new Set(["planned", "ready_to_dispatch", "running", "awaiting_cross_check", "done", "accepted", "failed", "blocked"]);
  if (args.status && !allowed.has(args.status)) fail(`invalid lane status: ${args.status}`);
  if (args.status) lane.status = args.status;
  if (args["review-status"]) lane.review_status = args["review-status"];
  if (args["cross-check-by"]) lane.cross_check_by = args["cross-check-by"];
  if (args["conflict-status"]) lane.conflict_status = args["conflict-status"];
  if (args["barrier-wait"] !== undefined) {
    const wait = Number(args["barrier-wait"]);
    if (!Number.isFinite(wait) || wait < 0) fail("--barrier-wait must be a non-negative number");
    lane.barrier_wait = wait;
  }
  if (args.remaining !== undefined) lane.remaining = args.remaining;
  if (args["blocked-reason"] !== undefined) lane.blocked_reason = args["blocked-reason"];
  if (args["delegate-required"] !== undefined) lane.delegate_required = String(args["delegate-required"]).toLowerCase() !== "false";
  if (args["attempt-id"]) lane.attempt_id = args["attempt-id"];
  appendEvent(manifest, "lane_updated", { lane_id: laneId, status: lane.status, review_status: lane.review_status || null });
  saveManifest(manifest, file);
  return { command: "update", pool_id: manifest.pool_id, lane: summaryLane(lane) };
}

function printResult(result, json) {
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`${result.command} ${result.pool_id || ""}`.trim());
  if (Array.isArray(result.started)) for (const lane of result.started) console.log(`  started ${lane.lane_id} (pid ${lane.pid})`);
  if (Array.isArray(result.lanes)) for (const lane of result.lanes) console.log(`  ${lane.lane_id}: ${lane.status}`);
  if (Array.isArray(result.removed)) for (const worktree of result.removed) console.log(`  removed ${worktree}`);
}

function usage() {
  console.log(`Usage: node pc-task-pool.cjs <init|launch|status|update|cleanup> --manifest <file> [--json] [--force]\n\nThe manifest is a durable pool definition. init validates claims and creates worktrees.\nlaunch starts ready lanes concurrently. status reconciles lane result files. update records coordinator review. cleanup removes worktrees.`);
}

function main(argv) {
  const args = parseArgs(argv);
  const command = args._[0];
  if (!command || args.help) {
    usage();
    if (!command) process.exitCode = 1;
    return;
  }
  if (command === "__run") {
    const file = args.manifest;
    const lane = args.lane;
    if (!file || !lane) fail("__run requires --manifest and --lane");
    runLane(absolute(file, "manifest"), lane, args["attempt-id"] || null);
    return;
  }
  if (!["init", "launch", "status", "update", "cleanup"].includes(command)) fail(`unknown command: ${command}`);
  if (!args.manifest) fail("--manifest is required");
  const file = absolute(args.manifest, "manifest");
  let result;
  if (command === "init") result = initPool(file, args.json);
  if (command === "launch") result = launchPool(file, args.json);
  if (command === "status") result = statusPool(file, args.json);
  if (command === "update") result = updateLane(file, args);
  if (command === "cleanup") result = cleanupPool(file, args.json, args.force);
  printResult(result, Boolean(args.json));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`pc-task-pool: ${error.message}`);
  process.exitCode = error.exitCode || 1;
}

