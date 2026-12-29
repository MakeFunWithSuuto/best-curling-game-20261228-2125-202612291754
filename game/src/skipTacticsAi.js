// AI Skip Tactical Brain:
// Venue-aware draw/freeze scaling, dual-turn (In-Turn & Out-Turn) takeouts & guard peels,
// angle raises, double-takeouts, blank-end hammer logic, and exact 1/120s top-candidate refinement.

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

function simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, candidate, dt = 1 / 60) {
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

  const maxSteps = Math.round(25 / dt);
  for (let step = 0; step < maxSteps; step++) {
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
  const curlScale = venue ? venue.curlScale : 1.0;
  const candidates = [];

  // 1. Venue-curl-scaled draws to button, top-4 & come-arounds (both turns)
  const drawCurl = 0.72 * curlScale;
  const wideCurl = 1.15 * curlScale;
  candidates.push(
    { label: 'Button Draw (In-Turn)', broomY: -drawCurl, turnDir: 1, weightFactor: 0.35, sweepLevel: 0.2 },
    { label: 'Button Draw (Out-Turn)', broomY: drawCurl, turnDir: -1, weightFactor: 0.35, sweepLevel: 0.2 },
    { label: 'Top-4 Draw', broomY: -drawCurl * 0.92, turnDir: 1, weightFactor: 0.31, sweepLevel: 0.18 },
    { label: 'Come-Around Draw', broomY: -wideCurl, turnDir: 1, weightFactor: 0.355, sweepLevel: 0.2 },
    { label: 'Come-Around Draw', broomY: wideCurl, turnDir: -1, weightFactor: 0.355, sweepLevel: 0.2 }
  );

  // 2. Center / corner guards early in the end
  if (shotInEnd <= 6) {
    candidates.push(
      { label: 'Center Guard', broomY: -0.54 * curlScale, turnDir: 1, weightFactor: 0.19, sweepLevel: 0.05 },
      { label: 'Corner Guard', broomY: 1.08 * curlScale, turnDir: -1, weightFactor: 0.19, sweepLevel: 0.05 }
    );
  }

  // 3. Raise own FGZ guard into the house
  const ownGuards = stones
    .filter((s) => s.active && s.team === aiTeam && isStoneInFreeGuardZone(s) && Math.abs(s.y) < 1.1)
    .slice(0, 1);
  for (let i = 0; i < ownGuards.length; i++) {
    const g = ownGuards[i];
    const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(3.5, g.x - SHEET.hackX);
    const baseY = g.y * ratio;
    candidates.push({
      label: 'Angle Raise',
      broomY: Math.max(-2.5, Math.min(2.5, baseY - 0.18 * curlScale)),
      turnDir: 1,
      weightFactor: 0.56,
      sweepLevel: 0.12,
    });
  }

  // 4. Dual-turn FGZ guard peels & runbacks once 5-Rock rule lifts (shot 6+)
  if (shotInEnd > 5) {
    const oppGuards = stones
      .filter((s) => s.active && s.team === oppTeam && isStoneInFreeGuardZone(s))
      .slice(0, 2);
    for (let i = 0; i < oppGuards.length; i++) {
      const g = oppGuards[i];
      const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(3.5, g.x - SHEET.hackX);
      const baseY = g.y * ratio;
      for (const turnDir of [1, -1]) {
        candidates.push({
          label: 'Guard Peel',
          broomY: Math.max(-2.5, Math.min(2.5, baseY - turnDir * 0.16 * curlScale)),
          turnDir,
          weightFactor: 0.92,
          sweepLevel: 0.1,
        });
      }
    }
  }

  // 5. Dual-turn takeouts, Hit & Roll, Peels & Freezes on opponent house stones (handles blocked lanes!)
  const oppHouse = stones
    .filter((s) => s.active && s.team === oppTeam && isStoneInHouse(s))
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))
    .slice(0, 3);

  for (let i = 0; i < oppHouse.length; i++) {
    const target = oppHouse[i];
    const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(4, target.x - SHEET.hackX);
    const baseY = target.y * ratio;

    for (const turnDir of [1, -1]) {
      const curlComp = turnDir * -0.26 * curlScale;
      candidates.push(
        {
          label: 'Control Takeout',
          broomY: Math.max(-2.5, Math.min(2.5, baseY + curlComp)),
          turnDir,
          weightFactor: 0.70,
          sweepLevel: 0.15,
        },
        {
          label: 'Hit & Roll',
          broomY: Math.max(-2.5, Math.min(2.5, baseY + curlComp + (target.y >= 0 ? 0.10 : -0.10))),
          turnDir,
          weightFactor: 0.65,
          sweepLevel: 0.15,
        }
      );
    }

    const prefTurn = target.y >= 0 ? 1 : -1;
    candidates.push(
      {
        label: 'Peel Takeout',
        broomY: Math.max(-2.5, Math.min(2.5, baseY - prefTurn * 0.16 * curlScale)),
        turnDir: prefTurn,
        weightFactor: 0.94,
        sweepLevel: 0.1,
      },
      {
        label: 'Freeze on Nose',
        broomY: Math.max(-2.5, Math.min(2.5, baseY - prefTurn * 0.70 * curlScale)),
        turnDir: prefTurn,
        weightFactor: 0.33,
        sweepLevel: 0.22,
      }
    );
  }

  // 6. Double-takeout midpoint candidate when 2 opponent house stones sit within 1.1m
  if (oppHouse.length >= 2) {
    const d12 = Math.hypot(oppHouse[0].x - oppHouse[1].x, oppHouse[0].y - oppHouse[1].y);
    if (d12 < 1.15) {
      const midX = (oppHouse[0].x + oppHouse[1].x) * 0.5;
      const midY = (oppHouse[0].y + oppHouse[1].y) * 0.5;
      const ratio = (SHEET.teeX - SHEET.hackX) / Math.max(4, midX - SHEET.hackX);
      candidates.push({
        label: 'Double Takeout',
        broomY: Math.max(-2.5, Math.min(2.5, midY * ratio - 0.16 * curlScale)),
        turnDir: 1,
        weightFactor: 0.94,
        sweepLevel: 0.1,
      });
    }
  }

  // 7. Intentional Blank-End throw-through when holding Hammer on last rock with empty house
  if (hasHammer && stonesRemainingAi <= 1 && hr.rankedStones.length === 0) {
    candidates.push({
      label: 'Blank End — Retain Hammer',
      broomY: 0,
      turnDir: 1,
      weightFactor: 0.94,
      sweepLevel: 0,
    });
  }

  const style = venue ? venue.aiStyle : 'balanced';
  const scored = [];

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const after = simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, cand, 1 / 60);
    let score = evaluateBoard(after, aiTeam, hasHammer, stonesRemainingAi);
    if (style === 'aggressive' && cand.weightFactor > 0.70) score += 3.5;
    if (style === 'precision' && cand.weightFactor <= 0.55) score += 2.5;
    if (hr.scoringTeam === oppTeam && cand.weightFactor > 0.70) score += 2.0;
    scored.push({ cand, score });
  }

  scored.sort((a, b) => b.score - a.score);

  // Refine top 2 candidates at exact live 120Hz physics timestep
  let best = scored[0].cand;
  let bestExactScore = -Infinity;
  for (let i = 0; i < Math.min(2, scored.length); i++) {
    const c = scored[i].cand;
    const exactAfter = simulateCandidateShot(stones, pebbleMap, venue, aiTeam, shotInEnd, c, PHYSICS.step);
    const exactScore = evaluateBoard(exactAfter, aiTeam, hasHammer, stonesRemainingAi);
    if (exactScore > bestExactScore) {
      bestExactScore = exactScore;
      best = c;
    }
  }

  const acc = venue ? venue.aiAccuracy : 0.86;
  const spread = (1 - acc) * 0.80;
  const jitterY = (Math.random() - 0.5) * spread * 0.26;
  const jitterW = (Math.random() - 0.5) * spread * 0.05;

  return {
    label: best.label,
    broomX: SHEET.teeX,
    broomY: Math.max(-2.55, Math.min(2.55, best.broomY + jitterY)),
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
