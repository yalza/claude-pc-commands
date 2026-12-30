# pc-tools — marketplace for the `/pc` + `/pcq` + `/pcdesgin` + `/pcset` commands

A Claude Code marketplace hosting the **`pc-commands`** plugin: slash commands that let Claude team up with **Codex** (OpenAI). Claude and Codex split independent work into a balanced task pool, run multiple owned lanes in parallel when safe, then cross-check and integrate the results. Codex and Claude still verify the delivered work against the agreed criteria.

- **`/pc-commands:qcanim <brief>`** creates, edits or records Unity 2D and 3D animation. The workflow checks the rendered motion against your description or reference at specific frames. [Animation workflow](plugins/pc-commands/skills/qcanim/SKILL.md)
- **`/qcvfx <brief>`** builds and reviews Unity effects for UI, particles, beams, meshes, shaders and GPU VFX. A small change uses `/pcq`; a complex effect or commercial review uses `/pc`. [VFX workflow](plugins/pc-commands/references/vfx/workflow.md)
- **`/animal-art <brief>`** creates and verifies new or reskinned Animal Makeover ASMR MiniGames art packs. It locks an art bible, generates a hero asset before the batch, validates PNG alpha and padding, and leaves a manifest plus QA report. [Art workflow](plugins/pc-commands/skills/animal-art/SKILL.md)
- **`/creative-video-verify <brief>`** applies `$creative-video-verify` to create and verify a creative video against a supplied reference and brief. It locks shot fingerprints, measures timing and composition, compares rendered anchors with overlays, and retries failed criteria with evidence. [Creative video workflow](plugins/pc-commands/skills/creative-video-verify/SKILL.md)
- **`/pc <task>`** handles larger or riskier changes. Codex reviews the plan, the user approves the scope, and Codex plus Claude run independent lanes in parallel when the paths can be isolated. They cross-check the delivered work against the agreed criteria.
- **`/pcq <task>`** takes a small, well-defined change from a short plan straight to approval. Codex implements its owned item while Claude prepares or checks an independent lane when safe, then both cross-check the result.
- **`/pcdesgin [UI request or demo]`** — use the demo from `/desgin` (or an explicit reference): Claude measures and prepares the review while Codex implements, then Claude visually reviews and Codex fixes until the UI matches. No default ten-retry cap; real access/tool/quota blockers pause with saved progress.
- **`/pcset [model] [effort]`** — set the model + reasoning effort that `/pc`, `/pcq`, and `/pcdesgin` hand to Codex. Persists across sessions.

The marketplace also lists **`task-grid`**: `/grid 2x3` opens a pool of parallel tasks in one Windows Terminal window, split as a grid of any size, each in its own git worktree. The pool can be assigned to multiple Claude and Codex lanes when the runtime launchers are available. See [task-grid](#task-grid) below.

## Layout
```
.claude-plugin/marketplace.json              ← marketplace manifest
plugins/pc-commands/
├── .claude-plugin/plugin.json               ← plugin manifest
├── skills/{qcanim,animal-art,creative-video-verify}/ ← Unity animation, game-art and reference-verified video workflows
├── commands/{pc.md, pcq.md, pcdesgin.md, animal-art.md, creative-video-verify.md, pcset.md, qcset.md, qcvfx.md, pcstatus.md} ← the slash commands
├── references/{pc-execution.md, pc-recovery.md, pc-task-pool.md, handoff-contract.md, codex-settings.md} ← execution, recovery and durable pool rules
└── scripts/{pc-metrics.cjs,pc-task-pool.cjs}  ← timing reports and durable concurrent worktree pools
```

## Graphify context and quality loop

Graphify is installed globally for Claude, Codex, and Agent Skills. This
workspace also contains the project-scoped Codex skill, its pre-tool hook, and
an initial code-only graph in `graphify-out/`.

Use the graph before investigating unfamiliar or shared code. Run a focused
query such as `graphify callers NAME`, `graphify chain FROM TO`, or
`graphify tests NAME`, then read the source locations it identifies. After a
code change, run the smallest relevant checks and refresh the graph with
`graphify update . --history`. Finish by checking the diff, test output, and
the affected graph path together.

For a new project, install the project guidance with
`graphify install --project --platform codex`, then build a local deterministic
map with `graphify extract . --code-only --no-viz`. API-backed semantic
extraction stays opt-in.

---

## Step 1 — Publish the marketplace (one-time)

Push this folder to a GitHub repo (replace `yalza/claude-pc-commands` with your own):

```bash
cd claude-pc-commands
git init
git add .
git commit -m "pc-tools marketplace: /pc + /pcq"
git branch -M main
git remote add origin https://github.com/yalza/claude-pc-commands.git
git push -u origin main
```

> If you change the owner/repo, also update `owner.name` in `.claude-plugin/marketplace.json` and `plugins/pc-commands/.claude-plugin/plugin.json` to match.

## Step 2 — Install on any machine

In Claude Code:
```
/plugin marketplace add yalza/claude-pc-commands
/plugin install pc-commands@pc-tools
/reload-plugins
```
Type `/pc`, `/pcq`, `/pc-commands:qcanim`, `/animal-art`, `/creative-video-verify`, `/qcvfx`, or `/pcdesgin` to confirm they loaded. Invoke `$creative-video-verify` when a creative video must match a reference and brief with measured QA.

## Step 3 — Dependencies (REQUIRED — not pulled in automatically)

The execution commands call out to Codex, so that machine needs:
```bash
# Node.js must be installed, then:
npm install -g @openai/codex
codex login
```
And the **Codex plugin** (provides the `codex:codex-rescue` subagent):
```
/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
/reload-plugins
```

---

## Codex model + effort (`/pcset`)

Use `/pcset` to choose the Codex executor model and reasoning effort for new tasks. Settings persist in `~/.claude/pc-codex.json` (Windows: `%USERPROFILE%\.claude\pc-codex.json`). Open the same picker with `/qcset`. It reads the local Codex Desktop and CLI model catalogs and shows GPT-6.3 Astra, GPT-6.2 Sol, and GPT-6.2 Astra first when listed. You can browse more models, enter an exact ID, keep the saved choice, or restore the Codex default. Your executor determines access when a task runs.

```text
/pcset                         # interactive model + effort selection
/qcset model gpt-6.3-astra      # save GPT-6.3 Astra and keep the current effort
/pcset MODEL_ID high            # save both
/pcset effort medium            # change effort only
/pcset model default            # remove model override; keep effort
/pcset show                     # show saved settings
/pcset reset                    # clear settings
```

Choose a model for just one task without changing saved defaults:

```text
/pc --model MODEL_ID --effort high Implement the feature
/pcq --model MODEL_ID Fix the login bug
/pcdesgin --model MODEL_ID Build the UI from the demo
/pcq --model default --effort default Fix the typo
```

Replace `MODEL_ID` with the exact ID available to your Codex runtime/account. Options must precede the task; `--` ends option parsing. Each field resolves from task option → saved setting → Codex default. An explicit `default` skips the saved field. Every task saves a settings snapshot used for plan review, execution, retries and continuation; changing `/pcset` affects new tasks. To change an existing task, explicitly request the new settings when continuing it.

Config example: `{ "model": "MODEL_ID", "effort": "high" }`. Missing/null fields omit the corresponding flag. Malformed config is reported before dispatch. Model IDs receive syntax checks only; availability is established by the runtime. Unsupported models/efforts block the handoff instead of silently selecting another model.

The plugin effort interface accepts `none`, `minimal`, `low`, `medium`, `high`, `xhigh`; compatibility also depends on the installed wrapper and selected model. The legacy `spark` alias remains supported. These settings configure the Codex executor, not the Claude orchestrator or Codex desktop app. See the shared [settings rules](plugins/pc-commands/references/codex-settings.md).

## Create or refine Unity VFX

```text
/qcvfx Tạo mask vòng trắng 128 px trên nền trong suốt, giao PNG.
/qcvfx Cho vệt sáng đi theo đầu gậy khi nhân vật di chuyển. Đuôi tan trong 0,3 giây và được xóa khi nhân vật dịch chuyển tức thời.
/qcvfx Dựng cổng URP mở trong 1,2 giây. Viền mesh hiện trước, hạt bị hút vào tâm khi khép. Giao prefab và bản quay từ camera gameplay.
```

For an existing effect, give its asset path and describe what should change. For a new effect, describe its trigger and the motion you want to see, plus the target device or reference if available. The command checks the project's renderer and available packages before choosing a technique. It includes tools to generate radial meshes, pack flipbooks and capture camera frames for playback and timestamped reviews. [Technique guide](plugins/pc-commands/references/vfx/techniques.md) · [Capture guide](plugins/pc-commands/references/vfx/capture.md)

## Create or record a Unity animation

Run the skill from the Unity project you want to work on. Name the subject and the motion, attach a reference if available, and say whether you want an editable Unity clip, a rendered video, or both.

```text
/pc-commands:qcanim Tạo clip 2D cho sprite bóng nhảy tại chỗ, đạt đỉnh ở 0,5 giây rồi đáp. Giao .anim và MP4 1 giây, 24 fps.
/pc-commands:qcanim Xoay rương 3D một vòng quanh trục Y trong 2 giây, camera đứng yên. Xuất MP4 30 fps, kiểm tra chỗ nối vòng.
/pc-commands:qcanim Quay state Idle sẵn có của Robot từ Game View, xuất MP4 1920×1080 trong 3 giây.
```

The skill uses the full `/pc` handoff and its saved model/effort settings. A pass requires reviewing the actual playback against the requested poses, timing, framing and loop or ending. The [capture guide](plugins/pc-commands/skills/qcanim/capture.md) also includes an Editor helper for standalone sprite and transform clips in the Built-in Render Pipeline.

## Create new game art or reskin existing art (`/animal-art`)

Run this in the game project or an output workspace with references attached:

```text
/animal-art Tạo art mới cho một chú mèo tắm spa, 1024x1024 PNG RGBA, camera 3/4 và style pastel. Giữ toàn thân, chừa 12% lề, không nền, không chữ. Dùng ảnh style-ref.png làm art bible.
```

The workflow uses `/pcset gpt-6.3-astra high` when that model is available for planning, prompting and review. The built-in image generator may select its own image backend, so the handoff records the backend actually returned instead of claiming an unsupported image model. A style lock and hero asset are reviewed before the rest of the batch. `validate_art.py` checks dimensions, RGBA alpha, subject bounds, safe padding and possible matte halos. Only assets with current evidence are copied to `art/final` or marked approved.

## Match a UI demo (`/pcdesgin`)

After `/desgin` produces a demo in the current conversation, run:

```text
/pcdesgin
/pcdesgin Build the settings screen to match D:\designs\settings.png
```

The spelling `pcdesgin` is intentional. This command consumes an existing demo; it does not install or invoke `/desgin`. You can also supply a reference directly. Claude records the reference and acceptance criteria, measures the review inputs while Codex implements on its owned workspace, then opens the actual UI after the render barrier and compares layout, spacing, fonts, colors, assets, responsive states, and required interactions. Each mismatch goes back to Codex with fresh evidence until all criteria pass. Calling the command authorizes this implementation loop without a new approval each round.

Claude first prepares a measured UI spec and selects a review mode. Small, well-defined screens/components use `compact`: Codex checks reference access and understanding inside the first write handoff, builds the complete UI, and submits it for visual review. Larger, uncertain or broadly shared UI changes use `staged`: a read-only confirmation followed by layout, fonts/assets/colors, fine details, then interactions and responsive states, with visual reviews between stages. Feedback uses stable issue IDs, measured differences, and side-by-side or overlay evidence where available. Passed regions are checked for regressions; an issue that makes no progress for two consecutive fix rounds requires a new diagnosis and approach.

The roles explicitly prioritize matching the reference image. Inspect original-resolution images and prefer native asset display sizes, preserving aspect ratio. Record source and display dimensions, DPR/zoom or Canvas scale, and @2x/@3x density; follow the demo when it requires scaling or cropping. Do not resize screenshots to hide mismatches or use the demo screenshot as the implemented UI.

It shares `/pcset` configuration and saves progress under `~/.claude/pc-handoffs/` with workflow `pcdesgin`. It requires a way to render and inspect the target UI. Missing references, tools, access, or quota are reported as blockers, never as a successful visual match. Unlike `/pc` and `/pcq`, it has no default ten-retry limit and does not automatically fall back to Claude writing the UI.

## How `/pc` and `/pcq` verify a change

Both commands use one scope approval, then create a balanced task pool and dispatch independent approved lanes concurrently when ownership and workspaces are isolated. `/pc` has Codex review the plan read-only before approval. `/pcq` goes directly from a short plan to approval. Both use the saved model/effort snapshot.

1. Choose the acceptance case that would cost the most to get wrong. Define the real entry point, input, expected result and evidence. For a small task the existing acceptance check can serve as the first case.
2. Inside the **first approved execution**, each write lane exercises its assigned acceptance case as soon as the item can run and keeps the first inspectable result. Claude can prepare independent verification and required checks while Codex writes.
3. After the lanes finish, each side reviews the other lane's diff, behavior and evidence. A missing recording or stale test log calls for focused verification on the matching version. A confirmed product defect calls for a consolidated fix. The task is accepted only after cross-check, integration and current evidence for every required criterion.

The [execution guide](plugins/pc-commands/references/pc-execution.md), [handoff contract](plugins/pc-commands/references/handoff-contract.md) and [durable task-pool guide](plugins/pc-commands/references/pc-task-pool.md) describe the normal path. Claude reads the [recovery guide](plugins/pc-commands/references/pc-recovery.md) when resuming a task, handling an execution error or dispatching a fix. One writer owns each workspace, project, artifact and build process at a time. Separate worktrees can host multiple Codex and Claude lanes in parallel. A timeout with unknown termination blocks another writer on the same scope. `/pcdesgin` keeps its compact/staged visual review and its own retry policy.

### Durable mixed-agent pool

For a task with two or more independent items, `/pc` and `/pcq` create a pool manifest at
`~/.claude/pc-handoffs/<task_id>.pool.json`. The bundled `pc-task-pool.cjs` tool validates claimed-path
locks, creates or reuses one worktree and branch per lane, and launches ready Codex and Claude lanes in
one call. Each lane keeps its own log and state. Claude can continue read-only review, fixture work or
an owned write lane while Codex works elsewhere.

```powershell
$tool = Join-Path $env:CLAUDE_PLUGIN_ROOT "scripts/pc-task-pool.cjs"
node $tool init --manifest "$HOME/.claude/pc-handoffs/<task_id>.pool.json"
node $tool launch --manifest "$HOME/.claude/pc-handoffs/<task_id>.pool.json"
node $tool status --manifest "$HOME/.claude/pc-handoffs/<task_id>.pool.json" --json
node $tool update --manifest "$HOME/.claude/pc-handoffs/<task_id>.pool.json" --lane <lane_id> --status done --delegate-required false --review-status accepted --cross-check-by <owner>
```

After a context compaction, Claude reads the task record and the same manifest before doing any other
work. It resumes lanes marked ready and keeps an unknown running lane locked until its executor is
verified stopped. Approval is not requested again for the already approved scope. Integration happens
in the manifest's clean integration worktree after opposite-owner cross-checks and final checks.

### Compare two versions of the workflow

Compare the same command and executor on the same tasks, starting state, model, effort, environment and acceptance criteria. Run each task in a separate copy of the starting workspace. Keep one JSON record per run in the corresponding comparison folder. For a baseline using an older plugin, capture the same milestones during the trial and add them to the **comparison copy** of the record when observed.

```sh
node plugins/pc-commands/scripts/pc-metrics.cjs ./benchmark/before ./benchmark/after
```

The [read-only report](plugins/pc-commands/scripts/pc-metrics.cjs) summarizes each folder separately. It reports median elapsed seconds from scope approval to first inspectable evidence and to final acceptance, plus the percentage accepted on the first independent review. Each measure includes its sample count. A blocked first review counts as reviewed. Pending reviews and missing measurements have no known outcome for the corresponding measure. Compare sample counts and blockers alongside the medians.

New `/pc` and `/pcq` task records carry `pc_metrics` with `approved_at`, `first_evidence_at`, `first_review_status` and `accepted_at`. A missing timestamp is `null`. Time to first evidence comes from the check or artifact itself, and may precede the executor's final response. These are elapsed workflow times. The CLI's prompt-size estimate is a separate measurement.

## Updating later
Current version: **0.4.25**.

Edit a command → bump `version` in **all three fields** → `git push`. On other machines run `/plugin marketplace update pc-tools` (then `/reload-plugins`) to pull the new version.

The three `version` fields to keep in sync:
- `.claude-plugin/marketplace.json` → `metadata.version`
- `.claude-plugin/marketplace.json` → `plugins[0].version`
- `plugins/pc-commands/.claude-plugin/plugin.json` → `version`

## task-grid

Source: [yalza/TaskGrid](https://github.com/yalza/TaskGrid). **Windows only** (needs Windows Terminal, `wt.exe`).

`task-grid` is an optional terminal layout. The `/pc` and `/pcq` default path uses the bundled durable
pool helper so it can resume after compact even when no grid window is open. Use `/grid` when you want
visible panes. Keep the same pool manifest, lane ownership and worktree paths in both modes.

Run several tasks in parallel without them overwriting each other's files. Each task gets its own git worktree and branch, and all of them open in **one** Windows Terminal window, split as a grid. A task pool can assign lanes to Claude or Codex, while each pane keeps one owner and one claimed scope.

### Install
```
/plugin marketplace add yalza/claude-pc-commands    # skip if pc-tools is already added
/plugin marketplace update pc-tools
/plugin install task-grid@pc-tools
/reload-plugins
```

### Use
Open Claude Code in the repo you work on, then:
```
/grid 2x3
```
That opens a new, maximized window split into 2 rows × 3 columns: 6 panes `t1`…`t6`, each in its own worktree and branch. Use the default Claude launcher, or use separate grid invocations when Codex and Claude need different launchers in the same pool. (`/grid` is the short name; if another plugin also has a `grid` skill, use `/task-grid:grid`.)

| Command | Result |
| --- | --- |
| `/grid 2x3` | 2 rows × 3 columns, panes `t1`…`t6` |
| `/grid 4` | 4 panes `t1`…`t4`, laid out 2×2 automatically |
| `/grid 2x3 guard-ai fence-ui` | 2×3 grid: panes 1–2 are `guard-ai`, `fence-ui`; panes 3–6 are `t1`…`t4` |
| `/grid guard-ai fence-ui fix/noise .` | 4 tasks, auto 2×2; the last pane is the main checkout |

| Argument | Meaning |
| --- | --- |
| `RxC` | grid size, **rows × columns** (`2x3` = 2 rows, 3 columns). Unnamed panes get `t1`, `t2`, … |
| `N` | pane count; the grid is picked for you (3 → 2×2 with one empty slot, 5 or 6 → 2×3, 9 → 3×3) |
| `<task>` | worktree `<repo>-worktrees\<task>` on branch `feat/<task>` |
| `fix/noise` | a name with `/` is used as-is as the branch name (folder `fix-noise`) |
| `.` | a pane in the main checkout (no worktree) |
| `-Base <ref>` | where new branches start (default `origin/main`, fetched first) |
| `-Command "<cmd>"` | what each pane runs (default `claude`), e.g. `-Command "claude --continue"` |
| `-Repo <path>` | target repo (default: current directory) |

Panes fill in reading order: left to right, then top to bottom. `<repo>-worktrees` is a folder next to your repo, e.g. `E:\Work\MyGame-worktrees\` for `E:\Work\MyGame`.

### Mixed Codex-Claude task pool

Create one work item per claimed path and record its owner, worktree, branch, base commit, dependency and acceptance criteria. Assign multiple Codex lanes and multiple Claude lanes by round-robin or current load, then cap the pool by CPU, RAM, Unity license, quota and build slots. When launchers differ, use separate grid invocations or a launcher that dispatches the selected runtime per pane. Each completed lane is reviewed by the opposite owner before merge. Integrate in dependency order inside a clean worktree and run final checks after all required cross-checks pass.

- **Resume:** run the same command again (same names, including `t1`, `t2`, …) → existing worktrees/branches are reused, nothing is recreated.
- **Safe branches:** new branches are created `--no-track`, so `git pull`/`git push` in a pane never touches `main`.
- **Clean up** a merged task (close its pane first, Windows locks the folder):
  ```
  git worktree remove <repo>-worktrees\<task>
  git branch -d <branch>
  ```
- **Unity projects:** a worktree has no `Library/` and no Editor open on it. Verify code there with tests that run outside Unity; to check in the Editor, check the branch out in the main checkout. Don't let a worktree session drive Unity MCP — it would act on the main checkout's Editor.

### Team mode (`/grid team`, 1.2.0+)
Open a whole team of role-based Claude sessions, one pane each, with its own model, effort and rules. You talk to the PM in the first pane. The PM plans, assigns tasks, and stops twice for your approval (the plan, and before any push or merge). Members message each other and share a task board in `<repo>-worktrees\_team\`, outside git.

| Command | Does |
| --- | --- |
| `/grid team init -Preset unity-game` | Creates `.claude/team.json`, `.claude/team-rules.md` and missing role files. Presets: `basic` (pm, dev, reviewer), `unity-game` (pm, designer, 2 devs, artist, Unity integrator, reviewer, qa) |
| `/grid team` | Opens the whole team |
| `/grid team pm gameplay reviewer` | Opens only these members (the PM always opens; members already running are skipped) |
| `/grid team -Resume` | Reopens each member's previous session |
| `/grid team -DryRun` | Generates the team files and prints the plan, without opening anything |

- Edit `.claude/team.json` to change members, models and effort, and commit it with `.claude/agents/` and `.claude/team-rules.md`.
- The first launch asks "trust this folder" once per new member worktree. A session cannot receive messages until you accept.
- A member that works in the main checkout (the Unity integrator) needs a clean main checkout. Don't work there while the team runs, and turn off editor tools that touch git (for example an auto-sync).
- Full design and verification: `docs/specs/` in [yalza/TaskGrid](https://github.com/yalza/TaskGrid).

### Without Claude Code
Clone [yalza/TaskGrid](https://github.com/yalza/TaskGrid), add the folder to your user `PATH`, then from any repo (`grid team ...` works the same way):
```
grid 2x3
```

## Notes
- **Unity (optional):** the Unity/verify steps use UnityMCP; on non-Unity projects those parts are simply skipped.
- In both `/pc` and `/pcq`, failed execution gets up to **10 Codex retries after the initial attempt** (11 attempts total per failed work item). Each retry includes the latest error and prior approaches, preserves completed work, and stops on success. A product fix requested by the reviewer uses the same remaining retry budget. Claude takes over only the work still failing after all 10 retries.
- Both commands use structured handoffs (scope, workspace, acceptance criteria), per-item results with verification evidence, and a Claude-maintained task record at `~/.claude/pc-handoffs/<task_id>.json`. Retry counts survive session changes and switching from `/pcq` to `/pc`. Collecting evidence on the current product uses zero write retries.
- Handoff records include a continuation capsule with the workflow state, next action and `delegate_required` flag. A fresh or compacted Claude session reads that capsule before doing any work, reconstructs the REQUEST and dispatches Codex when the persisted state says it is ready. An unknown or still-running executor blocks the same scope instead of starting a duplicate writer.
- Codex and Claude may work in parallel on independent owned paths or worktrees. The same workspace, project, artifact or build process still has one writer at a time. A timeout requires confirming the previous run has stopped before retry or fallback on that scope. Codex checks its own Unity connection and project before editing; denied or unavailable tools are reported explicitly. Unresolved work falls back to Claude only after all 10 retries; permissions are never bypassed.
- `/pcq` still keeps **one quick approval gate** before Codex touches any file.
- Heavy Unity MCP reads (large `get_hierarchy`, component dumps, long console) should be delegated to a subagent that returns a summary, to avoid bloating Claude's context.
- A public repo means the command contents are world-readable (nothing sensitive here).
