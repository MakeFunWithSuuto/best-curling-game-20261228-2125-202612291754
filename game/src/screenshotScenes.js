// Deterministic real-engine screenshot scenes (?shot=cover|aim|impact|measure).
// Every scene runs the exact 120Hz curling physics, Living Pebble Ice brushing, and rules engine
// so every captured screenshot is a genuine live render of gameplay.

import { SHEET, PHYSICS, TEAM_RED, TEAM_YELLOW, CLUB_VENUES } from './rinkConfig.js';
import {
  createStone,
  weightFactorToSpeed,
  computeDeliveryVelocity,
  stepCurlingPhysics,
  simulateDualShotPreview,
} from './curlingPhysics.js';
import { measureHouse, applyEndScoring } from './curlingRules.js';

function simulateRealShot(
  match,
  { team, broomY, turnDir, weightFactor, sweepFromX, sweepToX, sweepPower = 0.88, stopAtX = null }
) {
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

    const ev = stepCurlingPhysics(match.stones, match.pebbleMap, match.venue, match.sweep, dt, false);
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
  match.showIceMap = false;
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
    // End 4 mid-action: crowded 4-ft & 8-ft house + FGZ guards + live Red stone being vigorously swept
    // around the center guard along a gleaming wet-ice brush trail toward the Button!
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.58, turnDir: 1, weightFactor: 0.20 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.82, turnDir: 1, weightFactor: 0.352 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.04, turnDir: -1, weightFactor: 0.345, sweepFromX: 5.5, sweepToX: 8.2, sweepPower: 0.45 });
    simulateRealShot(match, { team: TEAM_RED, broomY: -0.35, turnDir: 1, weightFactor: 0.34, sweepFromX: 5.8, sweepToX: 8.3, sweepPower: 0.40 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: 0.72, turnDir: -1, weightFactor: 0.358, sweepFromX: 5.8, sweepToX: 8.4, sweepPower: 0.42 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.15, turnDir: -1, weightFactor: 0.20 });

    match.stonesRemaining = { [TEAM_RED]: 4, [TEAM_YELLOW]: 5 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 7;
    match.phase = 'sliding';
    simulateRealShot(match, {
      team: TEAM_RED,
      broomY: -1.16,
      turnDir: 1,
      weightFactor: 0.36,
      sweepFromX: 4.1,
      sweepToX: 13.0,
      sweepPower: 1.0,
      stopAtX: 9.95,
    });
    match.sweep.setCall('HURRY HARD!', 1.2);
    match.sweep.heat = 0.86;
    match.sweep.stamina = 0.69;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Sweeping hard — bending curl around the guard!';
    return;
  }

  if (shotName === 'aim') {
    // End 2: 5-Rock FGZ active with genuine FGZ Yellow guard; aiming Out-Turn Draw where
    // natural crimson curve stops short at Top-12ft while blue SWEPT LINE lands squarely inside the 4-foot!
    match.venueIndex = 1;
    match.venue = CLUB_VENUES[1];
    match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'AYRSHIRE' };
    match.currentEnd = 2;
    match.endScores = { [TEAM_RED]: [1], [TEAM_YELLOW]: [0] };
    match.totals = { [TEAM_RED]: 1, [TEAM_YELLOW]: 0 };
    match.pebbleMap.resetForEnd(match.venue.frostPattern, 2);

    // Yellow center guard sits cleanly in the upper FGZ while Red aims an Out-Turn Come-Around
    // underneath it: natural red line stops at Top-8ft, blue SWEPT LINE bends straight into the 4-foot!
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -1.10, turnDir: 1, weightFactor: 0.20 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.50, turnDir: -1, weightFactor: 0.355 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -1.32, turnDir: 1, weightFactor: 0.36 });

    match.stonesRemaining = { [TEAM_RED]: 7, [TEAM_YELLOW]: 6 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 4;
    match.phase = 'aim';
    match.aim.broomX = SHEET.teeX;
    match.aim.broomY = 0.72;
    match.aim.turnDir = -1;
    match.aim.weightFactor = 0.255;
    const spd = weightFactorToSpeed(match.aim.weightFactor, match.venue.muScale);
    match.preview = simulateDualShotPreview({
      broomX: match.aim.broomX,
      broomY: match.aim.broomY,
      speed: spd,
      turnDir: match.aim.turnDir,
      hackY: 0,
      existingStones: match.stones,
      pebbleMap: match.pebbleMap,
      venue: match.venue,
    });
    match.previewDirty = false;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Skip: "Out-turn Draw — sweep hard to carry the 4-foot!"';
    return;
  }

  if (shotName === 'impact') {
    // Full-width HOUSE zoom: Red takeout blasts Yellow cleanly off the crimson 4-foot ring!
    match.cameraMode = 'house';
    match.venueIndex = 7;
    match.venue = CLUB_VENUES[7];
    match.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'CALEDONIA' };
    match.currentEnd = 6;
    match.hammer = TEAM_RED;
    match.endScores = {
      [TEAM_RED]: [1, 0, 2, 0, 1],
      [TEAM_YELLOW]: [0, 2, 0, 1, 0],
    };
    match.totals = { [TEAM_RED]: 4, [TEAM_YELLOW]: 3 };
    match.pebbleMap.resetForEnd(match.venue.frostPattern, 6);

    simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.78, turnDir: 1, weightFactor: 0.355 });
    simulateRealShot(match, { team: TEAM_RED, broomY: 1.46, turnDir: -1, weightFactor: 0.355, sweepFromX: 5.2, sweepToX: 8.6, sweepPower: 0.42 });
    simulateRealShot(match, { team: TEAM_YELLOW, broomY: 1.12, turnDir: -1, weightFactor: 0.37, sweepFromX: 5.4, sweepToX: 8.6, sweepPower: 0.40 });
    simulateRealShot(match, { team: TEAM_RED, broomY: -1.65, turnDir: 1, weightFactor: 0.21 });

    const yellowTarget = match.stones
      .filter((s) => s.active && s.team === TEAM_YELLOW)
      .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))[0];

    match.stonesRemaining = { [TEAM_RED]: 3, [TEAM_YELLOW]: 3 };
    match.currentTeam = TEAM_RED;
    match.shotInEnd = 10;
    match.phase = 'sliding';
    match.pebbleMap.advanceBetweenShots();

    const ratio = yellowTarget ? (SHEET.teeX - SHEET.hackX) / Math.max(4, yellowTarget.x - SHEET.hackX) : 1;
    const aimY = yellowTarget ? yellowTarget.y * ratio - 0.14 : -0.14;
    const speed = weightFactorToSpeed(0.76, match.venue.muScale);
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
      const swOn = thrown.x > 4.2 && thrown.x < SHEET.teeX - 1.3;
      if (swOn) match.sweep.addScrubImpulse(0.28, 0);
      match.sweep.update(dt, thrown, match.pebbleMap, swOn, 0);
      match.stoneVisuals.updateEffects(dt);
      const ev = stepCurlingPhysics(match.stones, match.pebbleMap, match.venue, match.sweep, dt, false);
      if (ev.collisions.length > 0 && framesAfterHit < 0) {
        const c = ev.collisions[0];
        match.stoneVisuals.spawnImpactEffect(c.x, c.y, Math.max(3.8, c.speed));
        framesAfterHit = 0;
      } else if (framesAfterHit >= 0) {
        framesAfterHit++;
        if (framesAfterHit >= 13) break;
      }
      if (!ev.anyMoving) break;
    }

    match.sweep.heat = 0.78;
    match.sweep.stamina = 0.72;
    match.houseResult = measureHouse(match.stones);
    match.statusMessage = 'Granite takeout — blasting Caledonia off the 4-foot!';
    return;
  }

  // 'measure': Full-width HOUSE zoom — nail-biting 3cm razor-close brass caliper measure!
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

  // Genuine simulated draws converging to a thrilling 3cm margin (~56cm Red vs ~59cm Yellow!)
  simulateRealShot(match, { team: TEAM_YELLOW, broomY: -0.60, turnDir: 1, weightFactor: 0.20 });
  simulateRealShot(match, { team: TEAM_RED, broomY: -1.00, turnDir: 1, weightFactor: 0.350 });
  simulateRealShot(match, { team: TEAM_YELLOW, broomY: 1.04, turnDir: -1, weightFactor: 0.349 });
  simulateRealShot(match, { team: TEAM_RED, broomY: 1.38, turnDir: -1, weightFactor: 0.335 });
  simulateRealShot(match, { team: TEAM_YELLOW, broomY: -1.42, turnDir: 1, weightFactor: 0.365 });

  match.stonesRemaining = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
  match.shotInEnd = 16;
  match.houseResult = measureHouse(match.stones);
  match.lastEndOutcome = applyEndScoring(match, match.houseResult);
  match.phase = 'endSummary';
  match.overlay = 'endSummary';
  match.statusMessage = match.lastEndOutcome.summary;
}
