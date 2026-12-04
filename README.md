# pc-tools — marketplace for the `/pc` + `/pcq` + `/pcdesgin` + `/pcset` commands

A Claude Code marketplace hosting the **`pc-commands`** plugin: slash commands that let Claude team up with **Codex** (OpenAI). Claude plans, orchestrates, and verifies; Codex does the heavy code work (on your OpenAI quota).

- **`/pc-commands:qcanim <brief>`** creates, edits or records Unity 2D and 3D animation. The workflow checks the rendered motion against your description or reference at specific frames. [Animation workflow](plugins/pc-commands/skills/qcanim/SKILL.md)
- **`/qcvfx <brief>`** builds and reviews Unity effects for UI, particles, beams, meshes, shaders and GPU VFX. A small change uses `/pcq`; a complex effect or commercial review uses `/pc`. [VFX workflow](plugins/pc-commands/references/vfx/workflow.md)
- **`/pc <task>`** — full flow: plan → Codex cross-reviews the plan → approve → Codex executes → Claude verifies + fills in whatever Codex can't do. For larger / riskier tasks.
- **`/pcq <task>`** — quick flow: short plan → fast approval → hand to Codex (no cross-review) → minimal verify. For light tasks.
- **`/pcdesgin [UI request or demo]`** — use the demo from `/desgin` (or an explicit reference): Codex implements → Claude visually reviews → Codex fixes until the UI matches. No default ten-retry cap; real access/tool/quota blockers pause with saved progress.
- **`/pcset [model] [effort]`** — set the model + reasoning effort that `/pc`, `/pcq`, and `/pcdesgin` hand to Codex. Persists across sessions.

The marketplace also lists **`task-grid`**: `/grid 2x3` opens parallel tasks in one Windows Terminal window, split as a grid of any size, each in its own git worktree running `claude`. See [task-grid](#task-grid) below.

## Layout
```
.claude-plugin/marketplace.json              ← marketplace manifest
plugins/pc-commands/
├── .claude-plugin/plugin.json               ← plugin manifest
├── skills/qcanim/                           ← Unity animation, recording and visual review
├── commands/{pc.md, pcq.md, pcdesgin.md, pcset.md, qcset.md, qcvfx.md, pcstatus.md}       ← the slash commands
└── references/{handoff-contract.md, live-progress.md, codex-settings.md} ← shared handoff and progress rules
```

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
Type `/pc`, `/pcq`, `/pc-commands:qcanim`, `/qcvfx`, or `/pcdesgin` to confirm they loaded.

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

Use `/pcset` to choose the Codex executor model and reasoning effort for new tasks. Settings persist in `~/.claude/pc-codex.json` (Windows: `%USERPROFILE%\.claude\pc-codex.json`). Open the same picker with `/qcset`. It reads the local Codex Desktop and CLI model catalogs and shows GPT-6.2 Sol and Astra first when listed. You can browse more models, enter an exact ID, keep the saved choice, or restore the Codex default. Your executor determines access when a task runs.

```text
/pcset                         # interactive model + effort selection
/qcset model gpt-6.2-sol        # save GPT-6.2 Sol and keep the current effort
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

## Match a UI demo (`/pcdesgin`)

After `/desgin` produces a demo in the current conversation, run:

```text
/pcdesgin
/pcdesgin Build the settings screen to match D:\designs\settings.png
```

The spelling `pcdesgin` is intentional. This command consumes an existing demo; it does not install or invoke `/desgin`. You can also supply a reference directly. Claude records the reference and acceptance criteria, delegates implementation to Codex, then opens the actual UI and compares layout, spacing, fonts, colors, assets, responsive states, and required interactions. Each mismatch goes back to Codex with fresh evidence until all criteria pass. Calling the command authorizes this implementation loop without a new approval each round.

Claude first prepares a measured UI spec and selects a review mode. Small, well-defined screens/components use `compact`: Codex checks reference access and understanding inside the first write handoff, builds the complete UI, and submits it for visual review. Larger, uncertain or broadly shared UI changes use `staged`: a read-only confirmation followed by layout, fonts/assets/colors, fine details, then interactions and responsive states, with visual reviews between stages. Feedback uses stable issue IDs, measured differences, and side-by-side or overlay evidence where available. Passed regions are checked for regressions; an issue that makes no progress for two consecutive fix rounds requires a new diagnosis and approach.

The roles explicitly prioritize matching the reference image. Inspect original-resolution images and prefer native asset display sizes, preserving aspect ratio. Record source and display dimensions, DPR/zoom or Canvas scale, and @2x/@3x density; follow the demo when it requires scaling or cropping. Do not resize screenshots to hide mismatches or use the demo screenshot as the implemented UI.

It shares `/pcset` configuration and saves progress under `~/.claude/pc-handoffs/` with workflow `pcdesgin`. It requires a way to render and inspect the target UI. Missing references, tools, access, or quota are reported as blockers, never as a successful visual match. Unlike `/pc` and `/pcq`, it has no default ten-retry limit and does not automatically fall back to Claude writing the UI.

## Faster Claude → Codex handoffs

Commands now pass a compact code map, reusable symbols, exact verification commands, and focused error evidence; related work is bundled into one execution handoff. Codex avoids repeating broad discovery without new evidence. Existing approval and independent verification steps remain.

For retries and follow-ups, use `--resume` only after checking that the installed wrapper supports it and its last session belongs to this task and workspace, with no intervening task. The installed wrapper maps it to `--resume-last`; otherwise use `--fresh` with a self-contained handoff. Record timings to measure results; these prompt changes have not been benchmarked.

Commands keep discovery and handoff prompts compact to reduce Claude context usage.

Claude records observed phase durations and handoff/retry counts to identify the bottleneck. User approval time is separate from dispatch-to-result time; queue time and model execution are unknown unless the runtime reports them. Reports must not present dispatch duration as model thinking time. Every write handoff also forwards a compact execution directive to Codex itself: start from the supplied code map, implement and self-check within the authorized scope, and return once criteria are met instead of replanning or adding optional polish. Read-only reviews never receive write instructions. These are prompt-level optimizations, not measured performance gains.

For small tasks, `/pcq` already skips the cross-review round. You can choose `/pcset medium` or `/pcset low` when appropriate for the selected model and task; commands never change your model or effort automatically. See OpenAI's [best practices](https://developers.openai.com/codex/learn/best-practices) and [speed guidance](https://developers.openai.com/codex/speed).

The 10-retry limit applies to `/pc` and `/pcq`: initial attempt + at most 10 retries per failed item, including verification failures. Old records retain their used count when the limit rises to 10. A resolved item stops immediately; unavailable permissions/quota or an executor whose termination cannot be confirmed pauses the workflow without burning retries. `/pcdesgin` retains its visual convergence loop.

### Job lifecycle and recovery



Repeated errors are classified and tracked: after two attempts without progress on the same error, the next attempt must change the diagnosis or approach. External blockers pause with a clear recovery condition. Monitoring does not consume the 10-retry budget. Results include changed files, checks, remaining work and the next action; timings are recorded only when available.

These are Claude command instructions, not an independently enforced job scheduler. Live Claude → Codex execution and latency have not been benchmarked. No model, effort, approval gate or runtime installation is changed automatically.

### Token-efficient handoffs

Commands send one self-contained handoff to Codex, wait for its returned result, then verify the actual changes. They do not poll Codex status, run heartbeat updates, or use `/pcstatus`; this keeps Claude context and tool calls small.

### Shared understanding and acceptance

All three execution commands load the [handoff contract](plugins/pc-commands/references/handoff-contract.md). It ties results to task, plan version and attempt; maps stable acceptance criteria to evidence; separates requirements from assumptions; and defines how agents resolve disagreements without silently changing scope. Codex's execution status is separate from Claude's review acceptance. Results from older plans and tests before later edits must be reconciled before acceptance.

Small tasks use a compact form without an extra acknowledgement call. Missing formatting alone does not trigger another mutation. This remains a prompt-level contract; it has not been validated in a live two-agent run.

### Focused approval and review

Version 0.4.5 keeps one initial scope approval for `/pc` and `/pcq`; in-scope fixes continue automatically. Codex checks its work before handoff. Claude independently reviews the diff and criteria, reuses verifiable current test evidence where appropriate, and reruns checks when changes, risk or missing evidence require it. Mandatory repository checks and actual UI review remain required.

Each review produces one consolidated issue list, separating `must_fix` from optional `suggestion`. Suggestions do not create fix rounds. After fixes, review covers the reported issues and affected regressions; all required criteria and evidence must pass before acceptance. `/pcdesgin` records `review_mode: compact|staged` and retains its visual acceptance standard in both modes. These workflow changes have only been checked statically, not benchmarked in a live Claude–Codex run.

## Updating later
Current version: **0.4.12**.

Edit a command → bump `version` in **all three fields** → `git push`. On other machines run `/plugin marketplace update pc-tools` (then `/reload-plugins`) to pull the new version.

The three `version` fields to keep in sync:
- `.claude-plugin/marketplace.json` → `metadata.version`
- `.claude-plugin/marketplace.json` → `plugins[0].version`
- `plugins/pc-commands/.claude-plugin/plugin.json` → `version`

## task-grid

Source: [yalza/TaskGrid](https://github.com/yalza/TaskGrid). **Windows only** (needs Windows Terminal, `wt.exe`).

Run several tasks in parallel without them overwriting each other's files: each task gets its own git worktree + branch, and all of them open in **one** Windows Terminal window, split as a grid, each pane already running `claude`.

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
That opens a new, maximized window split into 2 rows × 3 columns: 6 panes `t1`…`t6`, each in its own worktree and branch, each running `claude`. (`/grid` is the short name; if another plugin also has a `grid` skill, use `/task-grid:grid`.)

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
- In both `/pc` and `/pcq`, failed execution gets up to **10 Codex retries after the initial attempt** (11 attempts total per failed work item). Each retry includes the latest error and prior approaches, preserves completed work, and stops on success. Verification failures use the same remaining retry budget. Claude takes over only the work still failing after all 10 retries.
- Both commands use structured handoffs (scope, workspace, acceptance criteria), per-item results with verification evidence, and a Claude-maintained task record at `~/.claude/pc-handoffs/<task_id>.json`. Retry counts survive session changes and switching from `/pcq` to `/pc`.
- Only one executor may write at a time. A timeout requires confirming the previous run has stopped before retry or fallback. Codex checks its own Unity connection and project before editing; denied or unavailable tools are reported explicitly. Unresolved work falls back to Claude only after all 10 retries; permissions are never bypassed.
- `/pcq` still keeps **one quick approval gate** before Codex touches any file.
- Heavy Unity MCP reads (large `get_hierarchy`, component dumps, long console) should be delegated to a subagent that returns a summary, to avoid bloating Claude's context.
- A public repo means the command contents are world-readable (nothing sensitive here).

