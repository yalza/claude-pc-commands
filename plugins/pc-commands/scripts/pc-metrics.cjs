const fs = require("node:fs");
const path = require("node:path");

function readMetrics(file) {
  const bytes = fs.readFileSync(file);
  let encoding = "utf-8";
  if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = "utf-16le";
  if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = "utf-16be";
  try {
    const record = JSON.parse(new TextDecoder(encoding).decode(bytes));
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new Error("expected a task record");
    }
    const metrics = record.pc_metrics ?? {};
    if (typeof metrics !== "object" || Array.isArray(metrics)) {
      throw new Error("expected pc_metrics to be an object");
    }
    return metrics;
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
}

function timestamp(value) {
  if (typeof value !== "string") return NaN;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return NaN;
  // Date.parse normalizes some invalid dates. Check the local calendar before applying the offset.
  const calendar = new Date(match[1] + "Z");
  if (!Number.isFinite(calendar.getTime()) || !calendar.toISOString().startsWith(match[1])) return NaN;
  return Date.parse(value);
}

function durations(metrics, endField) {
  const seconds = [];
  for (const row of metrics) {
    const elapsed = (timestamp(row[endField]) - timestamp(row.approved_at)) / 1000;
    if (Number.isFinite(elapsed) && elapsed >= 0) seconds.push(elapsed);
  }
  seconds.sort((a, b) => a - b);
  const n = seconds.length;
  const median = n ? (seconds[Math.floor((n - 1) / 2)] + seconds[Math.floor(n / 2)]) / 2 : null;
  return { measured: n, median_seconds: median };
}

function summarize(input) {
  const files = fs.statSync(input).isDirectory()
    ? fs.readdirSync(input, { withFileTypes: true })
        .filter(entry => entry.isFile() && path.extname(entry.name).toLowerCase() === ".json")
        .map(entry => path.join(input, entry.name))
    : [input];
  const metrics = files.map(readMetrics);
  const reviews = metrics.map(row => row.first_review_status)
    .filter(status => ["accepted", "changes_requested", "blocked"].includes(status));
  const accepted = reviews.filter(status => status === "accepted").length;
  return {
    group: input,
    records: files.length,
    first_evidence: durations(metrics, "first_evidence_at"),
    acceptance: durations(metrics, "accepted_at"),
    first_review: {
      reviewed: reviews.length,
      accepted,
      blocked: reviews.filter(status => status === "blocked").length,
      accepted_percent: reviews.length ? Number((100 * accepted / reviews.length).toFixed(1)) : null,
    },
  };
}

const groups = process.argv.slice(2);
if (!groups.length || groups.includes("--help")) {
  console.log("Usage: node pc-metrics.cjs <record.json|group-directory> [...]");
  console.log("Each input is a separate group. Select comparable tasks, one JSON record per run.");
  process.exitCode = groups.length ? 0 : 1;
} else {
  try {
    console.log(JSON.stringify(groups.map(summarize), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
