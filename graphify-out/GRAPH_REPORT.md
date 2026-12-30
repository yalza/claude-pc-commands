# Graph Report - claude-pc-commands  (2026-12-30)

## Corpus Check
- 16 files · ~35,803 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .csv 1)

## Summary
- 121 nodes · 239 edges · 9 communities
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `077077b9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- frames.py
- argparse
- pc-metrics.cjs
- CaptureClipFrames.cs
- launchPool
- interface
- pc-task-pool.cjs
- fail
- initPool

## God Nodes (most connected - your core abstractions)
1. `fail()` - 13 edges
2. `launchPool()` - 12 edges
3. `main()` - 12 edges
4. `loadManifest()` - 11 edges
5. `initPool()` - 9 edges
6. `runLane()` - 9 edges
7. `validateManifest()` - 8 edges
8. `statusPool()` - 8 edges
9. `cleanupPool()` - 8 edges
10. `CameraFrames` - 8 edges

## Surprising Connections (you probably didn't know these)
- `initPool()` --indirect_call--> `summaryLane()`  [INFERRED]
  plugins/pc-commands/scripts/pc-task-pool.cjs → plugins/pc-commands/scripts/pc-task-pool.cjs  _Bridges community 8 → community 4_
- `addWorktree()` --calls--> `fail()`  [EXTRACTED]
  plugins/pc-commands/scripts/pc-task-pool.cjs → plugins/pc-commands/scripts/pc-task-pool.cjs  _Bridges community 7 → community 8_
- `main()` --calls--> `fail()`  [EXTRACTED]
  plugins/pc-commands/scripts/pc-task-pool.cjs → plugins/pc-commands/scripts/pc-task-pool.cjs  _Bridges community 7 → community 6_
- `updateLane()` --calls--> `fail()`  [EXTRACTED]
  plugins/pc-commands/scripts/pc-task-pool.cjs → plugins/pc-commands/scripts/pc-task-pool.cjs  _Bridges community 7 → community 4_
- `saveManifest()` --calls--> `writeJsonAtomic()`  [EXTRACTED]
  plugins/pc-commands/scripts/pc-task-pool.cjs → plugins/pc-commands/scripts/pc-task-pool.cjs  _Bridges community 6 → community 8_

## Import Cycles
- None detected.

## Communities (9 total, 0 thin omitted)

### Community 0 - "frames.py"
Cohesion: 0.23
Nodes (7): main(), write_mesh(), atlas(), main(), review_sheet(), sequence(), main()

### Community 1 - "argparse"
Cohesion: 0.20
Nodes (5): main(), resize_premultiplied(), check_asset(), load_manifest(), main()

### Community 2 - "pc-metrics.cjs"
Cohesion: 0.16
Nodes (11): fs, models, os, path, durations(), fs, groups, path (+3 more)

### Community 3 - "CaptureClipFrames.cs"
Cohesion: 0.11
Nodes (5): PcCommands.VfxPreview, PcCommands.AnimationPreview, CameraFrames, Count, CaptureClipFrames

### Community 4 - "launchPool"
Cohesion: 0.31
Nodes (11): appendEvent(), dependenciesReady(), isAlive(), laneResultFile(), launchPool(), now(), runtimeDirectory(), statusPool() (+3 more)

### Community 5 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 6 - "pc-task-pool.cjs"
Cohesion: 0.19
Nodes (13): ACTIVE, claimsOverlap(), fs, laneLogFile(), main(), parseArgs(), path, printResult() (+5 more)

### Community 7 - "fail"
Cohesion: 0.39
Nodes (9): absolute(), detectCycles(), visit(), ensureObject(), fail(), loadManifest(), normalizeClaim(), readJson() (+1 more)

### Community 8 - "initPool"
Cohesion: 0.43
Nodes (7): addWorktree(), branchAt(), cleanupPool(), git(), initPool(), saveManifest(), worktreeExists()

## Knowledge Gaps
- **1 isolated node(s):** `Count`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 36 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fail()` connect `fail` to `launchPool`, `pc-task-pool.cjs`, `initPool`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `Count` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `CaptureClipFrames.cs` be split into smaller, more focused modules?**
  _Cohesion score 0.10507246376811594 - nodes in this community are weakly interconnected._