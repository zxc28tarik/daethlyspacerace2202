# P0-04 — Verified current full-race baseline
Runs 46472695776 (6/6) and 46472695679 (5/5), source d0a3f65435f7ec91eb40f6438144ad13ddbeaff6. All six old/current pairs show exactRaceParity=true, including positions, sampled states, bot stats and race outcomes. Scripted player finished all six current trials. No claim of human acceptance or device FPS.
| Map | Scale | Seed | Player time seconds | Bots finished / 5 |
|---|---:|---:|---:|---:|
| 1 | 1 | 17 | 42.1578 | 5 |
| 1 | 1 | 41 | 41.2183 | 5 |
| 2 | 1 | 17 | 167.6935 | 1 |
| 2 | 1 | 41 | 172.0662 | 1 |
| 2 | 3 | 17 | 47.4797 | 4 |
| 2 | 3 | 41 | 46.0338 | 4 |
Map2 sampled bot gate crossings: 267+276+291+290=1124, zero outside at sampled crossing; all bot obstacleHits/wreckHits zero in these runs. 10 bot DNFs in four Map2 races; all occurred with 76–100 shield at 18-second post-player finish cutoff. This is preserved behavior, not a new regression. Investigate race design before changing it; an early-ending podium may be intentional. Diagnostic only: compare current 18-second vs 60-second deadline in 4 same-seed/scale pairs, same player outcome and state at finish, without changing actual source, bot physics or production deadline. 60 seconds is a test bound, not a proposed shipping value. Map4 historical tests still unresolved and excluded from active-map acceptance. No release acceptance. No game changes.
