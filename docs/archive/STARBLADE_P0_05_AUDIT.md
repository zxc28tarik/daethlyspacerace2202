# STARBLADE P0-05 — Finish deadline diagnosis and baseline handoff
30 November 2026. Current production reference main 1bed65a8ff2164e3e98dcd8da72d70bcf453c23d, index blob bacbd52027d115792b7683d0e7689d8f4e8cda78, offline blob 82e4081f99312e7255a7b69ed31e6fac476e56ad. Test branch fix/starblade-p0-test-isolation. No production edits.

## Verified deadline diagnosis
Run 46478048794: four jobs passed; same current source and same initial state/player outcome, normal shield. Only the post-player-finish time bound was overridden inside the diagnostic.
| Map2 scale | Seed | Finishers 18s | Finishers 60s | Actual time to final bot (s) |
|---|---:|---:|---:|---:|
| 1 | 17 | 1/5 | 5/5 | 42.70 |
| 1 | 41 | 1/5 | 5/5 | 38.70 |
| 3 | 17 | 4/5 | 5/5 | 20.70 |
| 3 | 41 | 4/5 | 5/5 | 22.40 |
All ten previously timed-out bots finished 175km with the same shield as at the original cutoff. No artificial bot coordinate, speed, collision or outcome manipulation. The observed DNFs are deadline-driven, not inability to traverse the track. This does not establish bot competitiveness for natural players; scripted player used a route-aware controller. The 60s test bound is not a recommended production wait.

## Decision
Keep 18s production rule unchanged until user approves a rules change. Consider results-screen pacing and competitive bot pace together in P6/area 12; 25s at 3x would cover these two observations, but cannot be accepted as universal or shipped without a broader natural-race sample. No artificial boost or collision relaxation. No Map4 unlock. Baseline source and offline HTML preserved.
## Handoff
P0 automated startup, race parity, archive-failure handling and finish diagnostic are verified (5+6+4 jobs). Real device performance and human visual/gameplay review still open; P0 is not a full release acceptance. Historical Map4 test unresolved, not counted as pass. Old P8 candidate branch not accepted or merged. 
For P1, reuse prior source-specific evidence in STARBLADE_P1_AUDIT.md at 51496a7562361bd08e47baeb4dd027835aae4e06, including prior surface/contrast tests, eight-camera and sixteen-camera Map2 evidence, and documented historical GANTRY probe mismatch; do not repeat every historic test mechanically. Compare only remaining gaps against the current baseline: actual rendered view quality, current asset inventory, and performance in representative scenes. No unsupported declaration of completed visual quality. Treat rules and DNF behavior as a separate design decision, not an art revision.
