// AI Skip Tactical Brain:
// Evaluates end state, hammer ownership, 5-rock Free Guard Zone legality,
// guard peels after shot 5, runbacks, hit-and-roll offsets, and blank-end hammer retention
// via read-only physics rollouts that never mutate live pebble ice.

import { SHEET, PHYSICS, TEAM_RED, TEAM_YELLOW } from './rinkConfig.js';
import {
  createStone,
  weightFactorToSpeed,
  computeDeliveryVelocity,
  stepCurlingPhysics,
} from './curlingPhysics.js';
import {
  measureHouse,
  isStoneInHouse,
  isStoneInFreeGuardZone,
  snapshotStonesForFgz,
  resolveShotRules,
} from './curlingRules.js';

function evaluateBoard(stones, aiTeam, hasHammer, stonesRemainingAi) {
  const oppTeam = aiTeam === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
  const hr = measureHouse(stones);
  let score = 0;

  if (hr.scoringTeam === aiTeam) {
    // With hammer on last rock, scoring 2+ is huge; taking a forced 1 is less attractive than blanking
    if (hasHammer && stonesRemainingAi <= 1 && hr.points === 1) {
      score += 14;
    } else {
      score += 20 + hr.points * 26;
    }
    if (hr.rankedStones[0]) {
      score += Math.max(0, 12 - hr.rankedStones[0].centerDist * 5.2);
    }
  } else if (hr.scoringTeam === oppTeam) {
    score -= 24 + hr.points * 28;
  } else if (hasHammer && stonesRemainingAi <= 1) {
    // Blank end preserves last-stone hammer advantage for the next end!
    score += 18;
  }

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.active) continue;
    if (isStoneInFreeGuardZone(s) && Math.abs(s.y) < 0.85) {
      score += s.team === aiTeam ? (hasHammer ? 2.5 : 9.0) : -4.2;
    } else if (isStoneInHouse(s)) {
      const dist = Math.hypot(s.x - SHEET.teeX, s.y);
      score += (s.team === aiTeam ? 1 : -1) * Math.max(0, 6.5 - dist * 2.4);
    }
  }

  return score;
}

function simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, candidate) {
  const clones = stones.map((s) => ({ ...s, trail: [], impactFlash: 0 }));
  const snapshot = snapshotStonesForFgz(clones);
  const speed = weightFactorToSpeed(candidate.weightFactor, venue ? venue.muScale : 1.0);
  const { vx, vy } = computeDeliveryVelocity(SHEET.teeX, candidate.broomY, speed, 0);
  const id = 9999;
  const thrown = createStone({
    id,
    team: aiTeam,
    x: SHEET.hackX,
    y: 0,
    vx,
    vy,
    spin: candidate.turnDir * PHYSICS.defaultSpinRate,
  });
  clones.push(thrown);

  // Read-only simulation so AI candidate search never mutates live pebbleMap wear/tracks
  const dt = 1 / 60;
  for (let step = 0; step < 1500; step++) {
    const sw =
      candidate.sweepLevel > 0 && thrown.x > SHEET.nearHogX
        ? { targetStoneId: id, intensity: candidate.sweepLevel, lateralBias: 0 }
        : null;
    const ev = stepCurlingPhysics(clones, pebbleMap, venue, sw, dt, true);
    if (!ev.anyMoving) break;
  }

  resolveShotRules(clones, id, shotInEnd, snapshot);
  return clones;
}

export function chooseAiSkipShot({
  stones,
  pebbleMap,
  venue,
  aiTeam,
  hammer,
  shotInEnd,
  stonesRemainingAi,
}) {
  const oppTeam = aiTeam === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
  const hasHammer = hammer === aiTeam;
  const hr = measureHouse(stones);
  const candidates = [];

  // 1. Draws to button / top-4 / come-arounds (both turns)
  candidates.push(
    { label: 'Button Draw (In-Turn)', broomY: -0.74, turnDir: 1, weightFactor: 0.36, sweepLevel: 0.2 },
    { label: 'Button Draw (Out-Turn)', broomY: 0.74, turnDir: -1, weightFactor: 0.36, sweepLevel: 0.2 },
    { label: 'Top-4 Draw', broomY: -0.68, turnDir: 1, weightFactor: 0.32, sweepLevel: 0.18 },
    { label: 'Come-Around Draw', broomY: -1.16, turnDir: 1, weightFactor: 0.365, sweepLevel: 0.2 },
    { label: 'Come-Around Draw', broomY: 1.16, turnDir: -1, weightFactor: 0.365, sweepLevel: 0.2 }
  );

  // 2. Center / corner guards early in the end
  if (shotInEnd <= 6) {
    candidates.push(
      { label: 'Center Guard', broomY: -0.56, turnDir: 1, weightFactor: 0.20, sweepLevel: 0.05 },
      { label: 'Corner Guard', broomY: 1.12, turnDir: -1, weightFactor: 0.20, sweepLevel: 0.05 }
    );
  }

  // 3. FGZ Guard Peels & Runbacks once 5-Rock rule lifts (shot 6+)
  if (shotInEnd > 5) {
    const oppGuards = stones
      .filter((s) => s.active && s.team === oppTeam && isStoneInFreeGuardZone(s))
      .slice(0, 2);
    for (let i = 0; i < oppGuards.length; i++) {
      const g = oppGuards[i];
      const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(3.5, g.x - SHEET.hackX);
      const baseBroomY = g.y * ratio;
      const turnDir = g.y >= 0 ? 1 : -1;
      candidates.push(
        {
          label: 'Guard Peel',
          broomY: Math.max(-2.3, Math.min(2.3, baseBroomY - turnDir * 0.16)),
          turnDir,
          weightFactor: 0.92,
          sweepLevel: 0.1,
        },
        {
          label: 'Runback Takeout',
          broomY: Math.max(-2.3, Math.min(2.3, baseBroomY - turnDir * 0.18)),
          turnDir,
          weightFactor: 0.86,
          sweepLevel: 0.12,
        }
      );
    }
  }

  // 4. Nose takeouts, off-nose Hit & Roll, Peel, and Freezes against opponent house stones
  const oppHouse = stones
    .filter((s) => s.active && s.team === oppTeam && isStoneInHouse(s))
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))
    .slice(0, 3);

  for (let i = 0; i < oppHouse.length; i++) {
    const target = oppHouse[i];
    const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(4, target.x - SHEET.hackX);
    const baseBroomY = target.y * ratio;
    const turnDir = target.y >= 0 ? 1 : -1;
    const curlComp = turnDir * -0.26;

    candidates.push(
      {
        label: 'Control Takeout',
        broomY: Math.max(-2.3, Math.min(2.3, baseBroomY + curlComp)),
        turnDir,
        weightFactor: 0.70,
        sweepLevel: 0.15,
      },
      {
        label: 'Hit & Roll',
        broomY: Math.max(-2.3, Math.min(2.3, baseBroomY + curlComp + (target.y >= 0 ? 0.10 : -0.10))),
        turnDir,
        weightFactor: 0.66,
        sweepLevel: 0.15,
      },
      {
        label: 'Peel Takeout',
        broomY: Math.max(-2.3, Math.min(2.3, baseBroomY + curlComp * 0.65)),
        turnDir,
        weightFactor: 0.94,
        sweepLevel: 0.1,
      },
      {
        label: 'Freeze on Nose',
        broomY: Math.max(-2.3, Math.min(2.3, baseBroomY + turnDir * -0.72)),
        turnDir,
        weightFactor: 0.34,
        sweepLevel: 0.22,
      }
    );
  }

  // 5. Intentional Blank-End throw-through option if holding Hammer on last rock with empty house
  if (hasHammer && stonesRemainingAi <= 1 && hr.rankedStones.length === 0) {
    candidates.push({
      label: 'Blank End — Retain Hammer',
      broomY: 0,
      turnDir: 1,
      weightFactor: 0.94,
      sweepLevel: 0,
    });
  }

  let best = candidates[0];
  let bestScore = -Infinity;
  const style = venue ? venue.aiStyle : 'balanced';

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const after = simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, cand);
    let score = evaluateBoard(after, aiTeam, hasHammer, stonesRemainingAi);

    if (style === 'aggressive' && cand.weightFactor > 0.70) score += 3.5;
    if (style === 'precision' && cand.weightFactor <= 0.55) score += 2.5;
    if (hr.scoringTeam === oppTeam && cand.weightFactor > 0.70) score += 2.0;

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  const acc = venue ? venue.aiAccuracy : 0.86;
  const spread = (1 - acc) * 0.82;
  const jitterY = (Math.random() - 0.5) * spread * 0.28;
  const jitterW = (Math.random() - 0.5) * spread * 0.06;

  return {
    label: best.label,
    broomX: SHEET.teeX,
    broomY: Math.max(-2.35, Math.min(2.35, best.broomY + jitterY)),
    turnDir: best.turnDir,
    weightFactor: Math.max(0.17, Math.min(0.98, best.weightFactor + jitterW)),
    desiredSweep: best.sweepLevel,
  };
}

export function generateSkipAdvice(stones, playerTeam, hammer, shotInEnd) {
  const oppTeam = playerTeam === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
  const hr = measureHouse(stones);
  const fgzOn = shotInEnd <= 5;

  if (hr.rankedStones.length === 0) {
    if (hammer !== playerTeam && fgzOn) {
      return 'Skip: "No Hammer — set a Center Guard or draw Top-4."';
    }
    return 'Skip: "Open house — draw the Button with Tee weight."';
  }

  if (hr.scoringTeam === oppTeam) {
    if (hr.points >= 2) {
      return `Skip: "Down ${hr.points} — call a Takeout or Freeze on the pin."`;
    }
    return 'Skip: "Opponent lies shot — Hit & Roll or curl around cover."';
  }

  if (fgzOn) {
    return `Skip: "Lying ${hr.points}! Tuck a Center Guard in the FGZ."`;
  }
  return `Skip: "Lying ${hr.points}! Draw behind cover or peel their guard."`;
}
