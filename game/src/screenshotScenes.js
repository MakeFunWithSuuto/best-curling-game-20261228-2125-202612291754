// Deterministic real-engine screenshot scenes (?shot=cover|aim|impact|measure).
// Each scene runs the actual curling physics, Living Pebble Ice brushing, and rules engine
// forward so every captured screenshot is a genuine live render of gameplay.

import { SHEET, PHYSICS, TEAM_RED, TEAM_YELLOW, CLUB_VENUES } from './rinkConfig.js';
import {
  createStone,
  weightFactorToSpeed,
  computeDeliveryVelocity,
  stepCurlingPhysics,
  simulateShotPreview,
} from './curlingPhysics.js';
import { measureHouse, applyEndScoring } from './curlingRules.js';

function simulateRealShot(match, { team, broomY, turnDir, weightFactor, sweepFromX, sweepToX, sweepPower = 0.88, stopAtX = null }) {
  match.pebbleMap.advanceBetweenShots();
  const speed = weightFactorToSpeed(weightFactor, match.venue.muScale);
  const { vx, vy } = computeDeliveryVelocity(SHEET.teeX, broomY, speed, 0);
  const stone = createStone({
    id: match.nextStoneId++,
    team,
    x: SHEET.hackX,
    y: 0,
    vx,
    vy,
    spin: turnDir * PHYSICS.defaultSpinRate,
  });
  match.stones.push(stone);
  match.activeStoneId = stone.id;
  match.sweep.attachStone(stone.id);

  const dt = PHYSICS.step;
  let lastCollision = null;

  for (let step = 0; step < 3600; step++) {
    const inSweepWindow =
      sweepFromX !== undefined &&
      stone.x >= sweepFromX &&
      stone.x <= (sweepToX ?? SHEET.teeX);

    if (inSweepWindow) {
      match.sweep.addScrubImpulse(sweepPower * 0.28, 0);
    }
    match.sweep.update(dt, stone, match.pebbleMap, inSweepWindow, 0);
    match.stoneVisuals.updateEffects(dt);

    const ev = stepCurlingPhysics(match.stones, match.pebbleMap, match.venue, match.sweep, dt);
    if (ev.collisions.length > 0) {
      lastCollision = ev.collisions[0];
      match.stoneVisuals.spawnImpactEffect(lastCollision.x, lastCollision.y, lastCollision.speed);
    }

    if (stopAtX !== null && stone.x >= stopAtX) {
      return { stone, lastCollision };
    }
    if (!ev.anyMoving) break;
  }

  return { stone, lastCollision };
}

export function stageScreenshotScene(shotName, match) {
  match.overlay = null;
  match.canResume = true;
  match.mode = 'circuit';
  match.twoPlayer = false;
  match.cameraMode = 'full';
  match.venueIndex = 0;
  match.venue = CLUB_VENUES[0];
  match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'MORAY' };
  match.totalEnds = 8;
  match.currentEnd = 4;
  match.hammer = TEAM_RED;
  match.endScores = {
    [TEAM_RED]: [2, 0, 1],
    [TEAM_YELLOW]: [0, 2, 0],
  };
  match.totals = { [TEAM_RED]: 3, [TEAM_YELLOW]: 2 };
  match.stones = [];
  match.nextStoneId = 1;
  match.pebbleMap.resetForEnd(match.venue.frostPattern, 4);
  match.sweep.reset();

  if (shotName === 'cover') {
    // End 4 mid-action: crowded house (multiple Red & Yellow stones + FGZ guards) + live sweeping Red stone
    // carving a gleaming polished brush trail around the center guard toward the button!
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.45, turnDir: 1, weightFactor: 0.19, sweepFromX: 7.2, sweepToX: 10.0, sweepPower: 0.45 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.05, turnDir: -1, weightFactor: 0.34, sweepFromX: 7.5, sweepToX: 11.2, sweepPower: 0.55 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.78, turnDir: 1, weightFactor: 0.345, sweepFromX: 8.0, sweepToX: 11.5, sweepPower: 0.52 });
    simulateRealShot(match, { team: TEAM_RED, broomY: -0.22, turnDir: 1, weightFactor: 0.31, sweepFromX: 8.5, sweepToX: 11.0, sweepPower: 0.48 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: 0.48, turnDir: -1, weightFactor: 0.355, sweepFromX: 8.0, sweepToX: 11.4, sweepPower: 0.50 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 0.72, turnDir: -1, weightFactor: 0.21, sweepFromX: 7.5, sweepToX: 9.8, sweepPower: 0.45 });

    // Live gliding Red stone being fiercely swept past the far hog line into the crowded house!
    match.stonesRemaining = { [TEAM_RED]: 4, [TEAM_YELLOW]: 5 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 7;
    match.phase = 'sliding';
    simulateRealShot(match, {
      team: TEAM_RED,
      broomY: -1.16,
      turnDir: 1,
      weightFactor: 0.355,
      sweepFromX: 5.4,
      sweepToX: 17.0,
      sweepPower: 1.0,
      stopAtX: 14.3,
    });
    match.sweep.setCall('HURRY HARD!', 1.2);
    match.sweep.heat = 0.86;
    match.sweep.stamina = 0.68;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Sweeping hard — curling around guard toward the Button!';
    return;
  }

  if (shotName === 'aim') {
    // End 2: 5-Rock FGZ active, player aiming an Out-Turn Come-Around with exact physics curl preview
    match.venueIndex = 1;
    match.venue = CLUB_VENUES[1];
    match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'AYRSHIRE' };
    match.currentEnd = 2;
    match.endScores = { [TEAM_RED]: [1], [TEAM_YELLOW]: [0] };
    match.totals = { [TEAM_RED]: 1, [TEAM_YELLOW]: 0 };
    match.pebbleMap.resetForEnd(match.venue.frostPattern, 2);

    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.45, turnDir: 1, weightFactor: 0.19, sweepFromX: 7.0, sweepToX: 9.8, sweepPower: 0.45 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.08, turnDir: -1, weightFactor: 0.34, sweepFromX: 7.5, sweepToX: 11.4, sweepPower: 0.58 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.85, turnDir: 1, weightFactor: 0.345, sweepFromX: 7.2, sweepToX: 11.6, sweepPower: 0.60 });

    match.stonesRemaining = { [TEAM_RED]: 7, [TEAM_YELLOW]: 6 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 4;
    match.phase = 'aim';
    match.aim.broomX = SHEET.teeX;
    match.aim.broomY = 1.18;
    match.aim.turnDir = -1;
    match.aim.weightFactor = 0.355;
    const spd = weightFactorToSpeed(match.aim.weightFactor, match.venue.muScale);
    match.preview = simulateShotPreview({
      broomX: match.aim.broomX,
      broomY: match.aim.broomY,
      speed: spd,
      turnDir: match.aim.turnDir,
      hackY: 0,
      existingStones: match.stones,
      pebbleMap: match.pebbleMap,
      venue: match.venue,
      sweepLevel: 0,
    });
    match.previewDirty = false;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Skip: "Out-turn Tee draw around the guard into the 4-foot!"';
    return;
  }

  if (shotName === 'impact') {
    // Overhead HOUSE camera zoom: explosive takeout impact & hit-and-roll inside the 4-foot ring!
    match.cameraMode = 'house';
    match.venueIndex = 5;
    match.venue = CLUB_VENUES[5];
    match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'CALEDONIA' };
    match.currentEnd = 6;
    match.hammer = TEAM_RED;
    match.endScores = {
      [TEAM_RED]: [1, 0, 2, 0, 1],
      [TEAM_YELLOW]: [0, 2, 0, 1, 0],
    };
    match.totals = { [TEAM_RED]: 4, [TEAM_YELLOW]: 3 };
    match.pebbleMap.resetForEnd(match.venue.frostPattern, 6);

    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.62, turnDir: 1, weightFactor: 0.34, sweepFromX: 7.5, sweepToX: 11.2, sweepPower: 0.50 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.05, turnDir: -1, weightFactor: 0.33, sweepFromX: 7.8, sweepToX: 11.8, sweepPower: 0.55 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: 0.38, turnDir: -1, weightFactor: 0.35, sweepFromX: 8.2, sweepToX: 12.0, sweepPower: 0.52 });
    simulateRealShot(match, { team: TEAM_RED, broomY: -0.95, turnDir: 1, weightFactor: 0.19, sweepFromX: 7.0, sweepToX: 9.5, sweepPower: 0.40 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.25, turnDir: 1, weightFactor: 0.21, sweepFromX: 7.2, sweepToX: 9.6, sweepPower: 0.42 });

    // Deliver a crisp Takeout directly into the Yellow button stone and capture the impact shockwave!
    match.stonesRemaining = { [TEAM_RED]: 3, [TEAM_YELLOW]: 3 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 10;
    match.phase = 'sliding';
    match.pebbleMap.advanceBetweenShots();
    const target = match.stones
      .filter((s) => s.active && s.team === TEAM_YELLOW && s.x > SHEET.farHogX + 2.5)
      .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))[0];
    const ratio = target ? (SHEET.teeX - SHEET.hackX) / Math.max(4, target.x - SHEET.hackX) : 1;
    const aimY = target ? target.y * ratio - 0.24 : -0.22;
    const speed = weightFactorToSpeed(0.74, match.venue.muScale);
    const { vx, vy } = computeDeliveryVelocity(SHEET.teeX, aimY, speed, 0);
    const thrown = createStone({
      id: match.nextStoneId++,
      team: TEAM_RED,
      x: SHEET.hackX,
      y: 0,
      vx,
      vy,
      spin: PHYSICS.defaultSpinRate,
    });
    match.stones.push(thrown);
    match.activeStoneId = thrown.id;
    match.sweep.attachStone(thrown.id);

    let framesAfterHit = -1;
    const dt = PHYSICS.step;
    for (let step = 0; step < 2400; step++) {
      const swOn = thrown.x > 6.5 && thrown.x < 16.4;
      if (swOn) match.sweep.addScrubImpulse(0.28, 0);
      match.sweep.update(dt, thrown, match.pebbleMap, swOn, 0);
      match.stoneVisuals.updateEffects(dt);
      const ev = stepCurlingPhysics(match.stones, match.pebbleMap, match.venue, match.sweep, dt);
      if (ev.collisions.length > 0 && framesAfterHit < 0) {
        const c = ev.collisions[0];
        match.stoneVisuals.spawnImpactEffect(c.x, c.y, Math.max(3.1, c.speed));
        framesAfterHit = 0;
      } else if (framesAfterHit >= 0) {
        framesAfterHit++;
        if (framesAfterHit >= 12) break;
      }
      if (!ev.anyMoving) break;
    }

    match.sweep.setCall('HARD — LINE!', 1.2);
    match.sweep.heat = 0.78;
    match.sweep.stamina = 0.71;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Granite takeout impact — clearing Caledonia from the 4-foot!';
    return;
  }

  // 'measure': Overhead HOUSE zoom at End 5 close measure with brass calipers, +2 Kilsyth & hammer flip
  match.cameraMode = 'house';
  match.venueIndex = 2;
  match.venue = CLUB_VENUES[2];
  match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'VESTLAND' };
  match.currentEnd = 5;
  match.hammer = TEAM_RED;
  match.endScores = {
    [TEAM_RED]: [1, 0, 1, 0],
    [TEAM_YELLOW]: [0, 2, 0, 1],
  };
  match.totals = { [TEAM_RED]: 2, [TEAM_YELLOW]: 3 };
  match.pebbleMap.resetForEnd(match.venue.frostPattern, 5);

  simulateRealShot(match, { team: TEAM_YELLOW, broomY: -1.18, turnDir: 1, weightFactor: 0.34, sweepFromX: 7.4, sweepToX: 11.4, sweepPower: 0.55 });
  simulateRealShot(match, { team: TEAM_RED, broomY: 0.85, turnDir: -1, weightFactor: 0.345, sweepFromX: 7.5, sweepToX: 12.2, sweepPower: 0.65 });
  simulateRealShot(match, { team: TEAM_YELLOW, broomY: 1.25, turnDir: -1, weightFactor: 0.33, sweepFromX: 8.0, sweepToX: 11.5, sweepPower: 0.50 });
  simulateRealShot(match, { team: TEAM_RED, broomY: -0.66, turnDir: 1, weightFactor: 0.35, sweepFromX: 7.0, sweepToX: 12.5, sweepPower: 0.68 });
  simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.45, turnDir: 1, weightFactor: 0.19, sweepFromX: 7.2, sweepToX: 9.8, sweepPower: 0.45 });

  match.stonesRemaining = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
  match.shotInEnd = 16;
  match.houseResult = measureHouse(match.stones);
  match.lastEndOutcome = applyEndScoring(match, match.houseResult);
  match.phase = 'endSummary';
  match.overlay = 'endSummary';
  match.statusMessage = match.lastEndOutcome.summary;
}
