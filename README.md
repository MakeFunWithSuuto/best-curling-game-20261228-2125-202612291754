# PEBBLELINE — Heritage Granite Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/MakeFunWithSuuto/best-curling-game-20261228-2125-202612291754/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/MakeFunWithSuuto/best-curling-game-20261228-2125-202612291754/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original, offline-first overhead curling game built for the [best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125) competition on make.fun.

## Highlights
- **Living Pebble Ice (`icePebbleMap.js`, `rinkRenderer.js`)**: Sweeping polishes a tapered wet-ice sheen lane on real pebbled ice that reduces friction and straightens curl for the entire end, while smooth frost seams pull stones into late swing (`[I]` Ice Map).
- **Exact 120Hz Curling Physics & Dual Sweep Preview (`curlingPhysics.js`, `curlingRules.js`, `caliperMeasure.js`)**: Speed-dependent late curling, elastic granite-on-granite impacts with gear-effect spin transfer, live physics hog-to-hog split timer, dual Natural vs. Swept trajectory curves, 5-Rock Free Guard Zone restoration, brass caliper edge measurement, hammer rotation, blank-end retention, and extra ends.
- **Game Modes (`matchController.js`, `clubVenues.js`, `shotClinicPuzzles.js`, `skipTacticsAi.js`)**:
  - **Quick Match**: 4-End / 6-End vs Dual-Turn Rollout AI Skip, or 2-Player local Pass & Play.
  - **Club Circuit**: 8 original heritage curling clubs with distinct ice speeds, curl profiles, frost seams, timber/stone hall tones, and named AI skips.
  - **Shot Clinic**: 18 one-shot tactical drills (Button Draw, Center Guard, Come-Around, Nose Hit, Hit & Roll, Freeze, Split the House, Double & Triple Takeouts, Angle Raise, Runback, Frost Sweep, Tick Shot, Center Peel, Tap-Back, Wing Biter, Blank End Clear, Bonspiel Final Rock).
- **Controls**: Mouse & keyboard — move broom on sheet (`Mouse` / `Up`/`Down`), flip curl (`Q`/`E` or Right-Click), shift hack angle (`H`), pick weight (`1`–`6`, scroll wheel, or drag gauge), deliver (`Click` / `Space`), sweep live (`Scrub Mouse` / `Space` + `A`/`D` directional sweeper lean), toggle House camera (`C`) and Ice Map (`I`).

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080
```

## Build Dossier
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
