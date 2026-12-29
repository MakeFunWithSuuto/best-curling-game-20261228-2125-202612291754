// AI Skip Tactical Brain:
// Evaluates end state, hammer ownership, 5-rock Free Guard Zone legality,
// and runs physics-grounded candidate rollouts to pick draws, guards, freezes,
// come-arounds, or takeouts — then sweeps live during the glide.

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
    score += 18 + hr.points * 24;
    if (hr.rankedStones[0]) {
      score += Math.max(0, 12 - hr.rankedStones[0].centerDist * 6);
    }
  } else if (hr.scoringTeam === oppTeam) {
    score -= 22 + hr.points * 26;
  } else if (hasHammer && stonesRemainingAi <= 1) {
    // Blank end is mildly positive when holding hammer
    score += 6;
  }

  // Reward well-placed guards early in the end
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.active) continue;
    if (isStoneInFreeGuardZone(s) && Math.abs(s.y) < 0.75) {
      score += s.team === aiTeam ? (hasHammer ? 2.5 : 8.5) : -3.5;
    } else if (isStoneInHouse(s)) {
      const dist = Math.hypot(s.x - SHEET.teeX, s.y);
      score += (s.team === aiTeam ? 1 : -1) * Math.max(0, 6 - dist * 2.5);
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

  const dt = 1 / 45;
  for (let step = 0; step < 1100; step++) {
    const sw =
      candidate.sweepLevel > 0 && thrown.x > SHEET.nearHogX
        ? { targetStoneId: id, intensity: candidate.sweepLevel, lateralBias: 0 }
        : null;
    const ev = stepCurlingPhysics(clones, pebbleMap, venue, sw, dt);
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

  // 1. Draw to button / 4-foot (both turns)
  candidates.push(
    { label: 'Button Draw (In-Turn)', broomY: -0.68, turnDir: 1, weightFactor: 0.355, sweepLevel: 0.2 },
    { label: 'Button Draw (Out-Turn)', broomY: 0.68, turnDir: -1, weightFactor: 0.355, sweepLevel: 0.2 },
    { label: 'Top-4 Draw', broomY: -0.62, turnDir: 1, weightFactor: 0.32, sweepLevel: 0.15 },
    { label: 'Come-Around Draw', broomY: -1.10, turnDir: 1, weightFactor: 0.365, sweepLevel: 0.2 },
    { label: 'Come-Around Draw', broomY: 1.10, turnDir: -1, weightFactor: 0.365, sweepLevel: 0.2 }
  );

  // 2. Center / corner guard early in the end
  if (shotInEnd <= 6) {
    candidates.push(
      { label: 'Center Guard', broomY: -0.52, turnDir: 1, weightFactor: 0.19, sweepLevel: 0.1 },
      { label: 'Corner Guard', broomY: 1.05, turnDir: -1, weightFactor: 0.21, sweepLevel: 0.1 }
    );
  }

  // 3. Targeted takeouts & freezes against opponent stones in the house
  const oppHouse = stones
    .filter((s) => s.active && s.team === oppTeam && isStoneInHouse(s))
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))
    .slice(0, 3);

  for (let i = 0; i < oppHouse.length; i++) {
    const target = oppHouse[i];
    const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(4, target.x - SHEET.hackX);
    const baseBroomY = target.y * ratio;
    const turnDir = target.y >= 0 ? 1 : -1;
    const curlComp = turnDir * -0.28;

    candidates.push(
      {
        label: 'Control Takeout',
        broomY: Math.max(-2.1, Math.min(2.1, baseBroomY + curlComp)),
        turnDir,
        weightFactor: 0.70,
        sweepLevel: 0.15,
      },
      {
        label: 'Peel Takeout',
        broomY: Math.max(-2.1, Math.min(2.1, baseBroomY + curlComp * 0.65)),
        turnDir,
        weightFactor: 0.92,
        sweepLevel: 0.1,
      },
      {
        label: 'Freeze on Nose',
        broomY: Math.max(-2.1, Math.min(2.1, baseBroomY + turnDir * -0.66)),
        turnDir,
        weightFactor: 0.34,
        sweepLevel: 0.22,
      }
    );
  }

  // Pick best candidate via physics rollout
  let best = candidates[0];
  let bestScore = -Infinity;
  const style = venue ? venue.aiStyle : 'balanced';

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const after = simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, cand);
    let score = evaluateBoard(after, aiTeam, hasHammer, stonesRemainingAi);

    if (style === 'aggressive' && cand.weightFactor > 0.72) score += 3.5;
    if (style === 'precision' && cand.weightFactor <= 0.55) score += 2.5;
    if (hr.scoringTeam === oppTeam && cand.weightFactor > 0.72) score += 2.0;

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  // Apply realistic human-like execution variance scaled by venue AI accuracy
  const acc = venue ? venue.aiAccuracy : 0.86;
  const spread = (1 - acc) * 0.85;
  const jitterY = (Math.random() - 0.5) * spread * 0.32;
  const jitterW = (Math.random() - 0.5) * spread * 0.08;

  return {
    label: best.label,
    broomX: SHEET.teeX,
    broomY: Math.max(-2.15, Math.min(2.15, best.broomY + jitterY)),
    turnDir: best.turnDir,
    weightFactor: Math.max(0.22, Math.min(0.98, best.weightFactor + jitterW)),
    desiredSweep: best.sweepLevel,
  };
}

// Live tactical hint for the human player's skip banner
export function generateSkipAdvice(stones, playerTeam, hammer, shotInEnd) {
  const oppTeam = playerTeam === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
  const hr = measureHouse(stones);
  const fgzOn = shotInEnd <= 5;

  if (hr.rankedStones.length === 0) {
    if (hammer !== playerTeam && fgzOn) {
      return 'Skip: "No Hammer — set a Center Guard or draw Top-4 to pressure them."';
    }
    return 'Skip: "Clean house — draw the Button with Tee weight or tuck a Corner Guard."';
  }

  if (hr.scoringTeam === oppTeam) {
    if (hr.points >= 2) {
      return `Skip: "Down ${hr.points} — call a Takeout to clear them or Freeze tight on the button."`;
    }
    return 'Skip: "Opponent lies shot — Hit & Roll into the 4-foot or curl around their guard."';
  }

  if (fgzOn) {
    return `Skip: "Lying ${hr.points}! Place a Guard in the FGZ to protect your shot rock."`;
  }
  return `Skip: "Lying ${hr.points}! Draw another counter behind cover or peel their guard."`;
}
