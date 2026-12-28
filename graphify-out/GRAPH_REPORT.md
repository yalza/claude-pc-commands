# Graph Report - claude-pc-commands  (2026-12-28)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 79 nodes · 117 edges · 6 communities (5 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `83a4b22d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5

## God Nodes (most connected - your core abstractions)
1. `CameraFrames` - 8 edges
2. `main()` - 5 edges
3. `check_asset()` - 5 edges
4. `load_manifest()` - 5 edges
5. `main()` - 5 edges
6. `resize_premultiplied()` - 4 edges
7. `main()` - 4 edges
8. `interface` - 4 edges
9. `write_mesh()` - 3 edges
10. `review_sheet()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `main()` --calls--> `argparse`  [EXTRACTED]
  plugins/pc-commands/skills/animal-art/scripts/resize_mini_asset.py →   _Bridges community 1 → community 0_

## Import Cycles
- None detected.

## Communities (6 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.22
Nodes (7): main(), write_mesh(), atlas(), main(), review_sheet(), sequence(), main()

### Community 1 - "Community 1"
Cohesion: 0.21
Nodes (5): main(), resize_premultiplied(), check_asset(), load_manifest(), main()

### Community 2 - "Community 2"
Cohesion: 0.16
Nodes (11): fs, models, os, path, durations(), fs, groups, path (+3 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (3): CameraFrames, Count, CaptureClipFrames

### Community 5 - "Community 5"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

## Knowledge Gaps
- **1 isolated node(s):** `Count`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 30 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CameraFrames` connect `Community 3` to `Community 4`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `Count` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Why does `CaptureClipFrames` connect `Community 3` to `Community 4`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `main()` connect `Community 1` to `Community 0`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._