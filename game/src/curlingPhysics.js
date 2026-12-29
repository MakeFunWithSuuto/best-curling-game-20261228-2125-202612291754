// Authentic curling stone rigid-body physics:
// - Speed-dependent late curling force on pebbled ice
// - Read-only simulation mode so previews & AI rollouts never mutate live ice wear
// - Exact 120Hz dual preview solver (natural vs hard-swept) with live hog-to-hog split time
// - Elastic granite-on-granite collisions with spin transfer (gear effect) & hit-and-roll

import { SHEET, PHYSICS } from './rinkConfig.js';

export function createStone({ id, team, x, y, vx = 0, vy = 0, spin = 0, thrownIndex = 0 }) {
  return {
    id,
    team,
    x,
    y,
    vx,
    vy,
    spin,
    angle: 0,
    radius: SHEET.stoneRadius,
    active: true,
    inPlay: true,
    hogCleared: x >= SHEET.farHogX,
    touchedOther: false,
    thrownIndex,
    trail: [],
    lastGlideX: x,
    lastGlideY: y,
    impactFlash: 0,
  };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function weightFactorToSpeed(weightFactor, muScale = 1.0) {
  const base = PHYSICS.minDeliverySpeed + (PHYSICS.maxDeliverySpeed - PHYSICS.minDeliverySpeed) * weightFactor;
  return base * Math.sqrt(muScale);
}

export function computeDeliveryVelocity(broomX, broomY, speed, hackY = 0) {
  const dx = Math.max(2.0, broomX - SHEET.hackX);
  const dy = broomY - hackY;
  const dist = Math.hypot(dx, dy);
  return {
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
  };
}

export function stepCurlingPhysics(stones, pebbleMap, venue, sweepState, dt, readOnly = false) {
  const events = {
    collisions: [],
    outOfBounds: [],
    anyMoving: false,
  };

  const muScale = venue ? venue.muScale : 1.0;
  const curlScale = venue ? venue.curlScale : 1.0;

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.active) continue;
    if (s.impactFlash > 0) s.impactFlash = Math.max(0, s.impactFlash - dt * 3.5);

    const spd = Math.hypot(s.vx, s.vy);
    if (spd < PHYSICS.minSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.spin *= 0.85;
      if (Math.abs(s.spin) < 0.05) s.spin = 0;
      continue;
    }

    events.anyMoving = true;

    const surface = pebbleMap ? pebbleMap.sampleSurface(s.x, s.y) : { muFactor: 1, curlFactor: 1 };

    const isSweptStone = sweepState && sweepState.targetStoneId === s.id && sweepState.intensity > 0.02;
    const sweepHeat = isSweptStone ? sweepState.intensity : 0;
    const sweepBias = isSweptStone ? sweepState.lateralBias : 0;

    const liveMuMod = 1.0 - sweepHeat * PHYSICS.sweepMuReductionMax;
    const liveCurlMod = 1.0 - sweepHeat * PHYSICS.sweepCurlReductionMax;

    const lowSpeedFriction = 1.0 + 0.18 / (spd + 0.85);
    const mu = PHYSICS.baseMu * muScale * surface.muFactor * liveMuMod * lowSpeedFriction;
    const decel = mu * PHYSICS.gravity;

    const ux = s.vx / spd;
    const uy = s.vy / spd;
    const newSpd = Math.max(0, spd - decel * dt);

    const perpX = -uy;
    const perpY = ux;
    const spinSign = Math.sign(s.spin);
    const spinMag = Math.min(1.35, Math.abs(s.spin) / PHYSICS.defaultSpinRate);

    const lateCurlWeight = PHYSICS.curlLowSpeedBoost + 2.2 / (spd + 1.15);
    const curlAccel =
      spinSign *
      spinMag *
      PHYSICS.curlBaseCoeff *
      curlScale *
      surface.curlFactor *
      liveCurlMod *
      lateCurlWeight;

    const directionalSteer = sweepHeat * sweepBias * 0.15;

    s.vx = ux * newSpd + perpX * (curlAccel + directionalSteer) * dt;
    s.vy = uy * newSpd + perpY * (curlAccel + directionalSteer) * dt;

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt;
    s.spin *= Math.max(0, 1.0 - PHYSICS.spinDecay * dt);

    if (!s.hogCleared && s.x - s.radius >= SHEET.farHogX) {
      s.hogCleared = true;
    }

    if (!readOnly) {
      const lastPt = s.trail[s.trail.length - 1];
      if (!lastPt || Math.hypot(s.x - lastPt.x, s.y - lastPt.y) > 0.12) {
        s.trail.push({ x: s.x, y: s.y, swept: sweepHeat });
        if (s.trail.length > 120) s.trail.shift();
      }

      if (pebbleMap && s.lastGlideX !== undefined) {
        const glideStep = Math.hypot(s.x - s.lastGlideX, s.y - s.lastGlideY);
        if (glideStep >= 0.14) {
          pebbleMap.recordStoneGlide(s.id, s.lastGlideX, s.lastGlideY, s.x, s.y, s.team, sweepHeat);
          s.lastGlideX = s.x;
          s.lastGlideY = s.y;
        }
      }
    }

    if (
      Math.abs(s.y) + s.radius >= SHEET.halfWidth ||
      s.x - s.radius > SHEET.backLineX ||
      s.x < 0.25
    ) {
      s.active = false;
      s.inPlay = false;
      s.vx = 0;
      s.vy = 0;
      events.outOfBounds.push({ stoneId: s.id, team: s.team, x: s.x, y: s.y });
    }
  }

  // Pairwise elastic granite-on-granite collisions
  const minDist = SHEET.stoneRadius * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.active) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist || dist === 0) continue;

      const nx = dx / dist;
      const ny = dy / dist;

      const overlap = minDist - dist;
      a.x -= nx * overlap * 0.502;
      a.y -= ny * overlap * 0.502;
      b.x += nx * overlap * 0.502;
      b.y += ny * overlap * 0.502;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const relNormal = rvx * nx + rvy * ny;
      if (relNormal > 0) continue;

      const impulse = -(1 + PHYSICS.restitution) * relNormal * 0.5;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;

      const tx = -ny;
      const ty = nx;
      const relTangential = rvx * tx + rvy * ty + (a.spin + b.spin) * SHEET.stoneRadius * 0.4;
      const tanImpulse = -relTangential * PHYSICS.stoneFrictionOnHit;
      a.vx -= tanImpulse * tx;
      a.vy -= tanImpulse * ty;
      b.vx += tanImpulse * tx;
      b.vy += tanImpulse * ty;

      const avgSpin = (a.spin + b.spin) * 0.25;
      a.spin = a.spin * 0.72 - avgSpin * 0.3 + relTangential * 0.35;
      b.spin = b.spin * 0.72 - avgSpin * 0.3 - relTangential * 0.35;

      a.touchedOther = true;
      b.touchedOther = true;
      a.impactFlash = 1.0;
      b.impactFlash = 1.0;

      const impactSpeed = Math.abs(relNormal);
      events.collisions.push({
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        nx,
        ny,
        speed: impactSpeed,
        stoneA: a.id,
        stoneB: b.id,
      });
    }
  }

  return events;
}

// Read-only exact 120Hz trajectory preview (never mutates pebbleMap, computes live hog-to-hog time).
export function simulateShotPreview({
  broomX,
  broomY,
  speed,
  turnDir,
  hackY = 0,
  existingStones = [],
  pebbleMap = null,
  venue = null,
  sweepLevel = 0,
}) {
  const { vx, vy } = computeDeliveryVelocity(broomX, broomY, speed, hackY);
  const simStone = createStone({
    id: -1,
    team: 'preview',
    x: SHEET.hackX,
    y: hackY,
    vx,
    vy,
    spin: turnDir * PHYSICS.defaultSpinRate,
  });

  const clones = [simStone];
  for (let i = 0; i < existingStones.length; i++) {
    const s = existingStones[i];
    if (!s.active) continue;
    clones.push({
      ...s,
      trail: [],
      impactFlash: 0,
    });
  }

  const points = [{ x: simStone.x, y: simStone.y }];
  const rollPoints = [];
  const targetPoints = [];
  let firstHit = null;
  let postHitSteps = 0;
  let tNearHog = null;
  let tFarHog = null;

  const dt = PHYSICS.step;
  const maxSteps = 3200;

  for (let step = 0; step < maxSteps; step++) {
    const tNow = step * dt;
    const sweepState =
      sweepLevel > 0 && simStone.x > SHEET.nearHogX
        ? { targetStoneId: -1, intensity: sweepLevel, lateralBias: 0 }
        : null;
    const ev = stepCurlingPhysics(clones, pebbleMap, venue, sweepState, dt, true);

    if (tNearHog === null && simStone.x >= SHEET.nearHogX) tNearHog = tNow;
    if (tFarHog === null && simStone.x >= SHEET.farHogX) tFarHog = tNow;

    if (!firstHit) {
      if (step % 6 === 0 && simStone.active) {
        points.push({ x: simStone.x, y: simStone.y });
      }
      if (ev.collisions.length > 0) {
        const hit = ev.collisions[0];
        const targetId = hit.stoneA === -1 ? hit.stoneB : hit.stoneA;
        const targetStone = clones.find((c) => c.id === targetId);
        firstHit = {
          x: hit.x,
          y: hit.y,
          speed: hit.speed,
          targetId,
          targetStartX: targetStone ? targetStone.x : hit.x,
          targetStartY: targetStone ? targetStone.y : hit.y,
        };
        rollPoints.push({ x: simStone.x, y: simStone.y });
        if (targetStone) targetPoints.push({ x: targetStone.x, y: targetStone.y });
      }
    } else {
      postHitSteps++;
      if (postHitSteps % 6 === 0) {
        if (simStone.active) rollPoints.push({ x: simStone.x, y: simStone.y });
        const targetStone = clones.find((c) => c.id === firstHit.targetId);
        if (targetStone && targetStone.active) {
          targetPoints.push({ x: targetStone.x, y: targetStone.y });
        }
      }
      // Show concise initial deflection vector so reading complex rolls still rewards curling skill
      if (postHitSteps >= 36) break;
    }

    if (!ev.anyMoving) break;
  }

  if (!firstHit && simStone.active) {
    points.push({ x: simStone.x, y: simStone.y });
  }

  // Scale sheet hog-to-hog elapsed time onto regulation 21.95m curling split clock
  let hogSplitSec = null;
  if (tNearHog !== null && tFarHog !== null && tFarHog > tNearHog) {
    const rawSplit = tFarHog - tNearHog;
    hogSplitSec = +(rawSplit * 8.4).toFixed(1);
  }

  return {
    points,
    rollPoints,
    targetPoints,
    endX: simStone.x,
    endY: simStone.y,
    inPlay: simStone.active && simStone.hogCleared,
    firstHit,
    hogSplitSec,
  };
}

export function simulateDualShotPreview(args) {
  const natural = simulateShotPreview({ ...args, sweepLevel: 0 });
  const swept = simulateShotPreview({ ...args, sweepLevel: 0.9 });
  return {
    ...natural,
    sweptPoints: swept.points,
    sweptEndX: swept.endX,
    sweptEndY: swept.endY,
    sweptInPlay: swept.inPlay,
  };
}
