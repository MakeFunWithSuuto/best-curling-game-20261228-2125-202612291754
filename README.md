# PEBBLELINE — Heritage Granite Curling

An original, offline-first overhead curling game built for the `best-curling-game-20261228-2125` competition.

## Highlights
- **Living Pebble Ice (`icePebbleMap.js`)**: Sweeping visibly polishes a glossy lane on the pebble sheet that reduces friction and straightens curl for the rest of the end, while natural frost seams pull stones into late swing.
- **Authentic Curling Physics & Rules (`curlingPhysics.js`, `curlingRules.js`)**: Speed-dependent curling, granite-on-granite elastic impacts with spin transfer, hog-line checks, 5-Rock Free Guard Zone restoration, brass caliper measurement, hammer rotation, blank-end hammer retention, and extra ends.
- **Game Modes (`matchController.js`, `shotClinicPuzzles.js`, `skipTacticsAi.js`)**:
  - **Quick Match**: 4-End / 6-End vs AI Skip, or 2-Player local Pass & Play.
  - **Club Circuit**: 6 original heritage curling venues with distinct ice speeds, frost seams, and AI skip styles.
  - **Shot Clinic**: 12 one-shot tactical puzzles (Button Draw, Center Guard, Come-Around, Nose Takeout, Hit & Roll, Button Freeze, Double Takeout, Angle Raise, Runback, Frost Sweep, Tap-Back, Championship Last Rock).
- **Controls**: Mouse & keyboard — move broom on sheet (`Mouse` / `Up`/`Down`), flip turn (`Q`/`E` or Right-Click), pick weight (`1`–`6`, scroll wheel, or click bar), deliver (`Click` / `Space`), and sweep live (`Scrub Mouse` / `Space` + `A`/`D` directional lean).

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080
```

## Build Dossier
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
