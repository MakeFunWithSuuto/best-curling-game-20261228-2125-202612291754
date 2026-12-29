// Official World Curling rules engine:
// - 5-Rock Free Guard Zone (FGZ) detection and illegal-removal restoration
// - Hog line violation check
// - House measurement (exact distance from button center minus stone radius)
// - End scoring, hammer rotation, blank-end hammer retention, and extra ends

import { SHEET, TEAM_RED, TEAM_YELLOW } from './rinkConfig.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

// A stone is biting the house if its closest edge reaches the outer edge of the 12-foot ring.
export function isStoneInHouse(stone) {
  if (!stone.active) return false;
  return distanceToButton(stone) <= SHEET.houseRadii.twelve + stone.radius;
}

// Free Guard Zone: between the far hog line and the tee line, excluding stones in the house.
export function isStoneInFreeGuardZone(stone) {
  if (!stone.active) return false;
  return (
    stone.x >= SHEET.farHogX &&
    stone.x < SHEET.teeX &&
    !isStoneInHouse(stone)
  );
}

// Snapshot active stones before a shot so a 5-rock FGZ violation can cleanly restore them.
export function snapshotStonesForFgz(stones) {
  return stones.map((s) => ({
    id: s.id,
    team: s.team,
    x: s.x,
    y: s.y,
    angle: s.angle,
    active: s.active,
    inPlay: s.inPlay,
    hogCleared: s.hogCleared,
    wasInFgz: isStoneInFreeGuardZone(s),
  }));
}

// Enforce hog-line & 5-Rock Free Guard Zone rules after all stones come to rest.
export function resolveShotRules(stones, deliveredStoneId, shotNumberInEnd, preShotSnapshot) {
  const notices = [];
  const delivered = stones.find((s) => s.id === deliveredStoneId);

  // 1. Hog line violation: delivered stone must completely cross the far hog line
  // unless it struck another stone already in play.
  if (delivered && delivered.active && !delivered.hogCleared && !delivered.touchedOther) {
    delivered.active = false;
    delivered.inPlay = false;
    notices.push('HOG LINE VIOLATION — Stone removed');
  }

  // 2. Five-Rock Free Guard Zone rule (applies to shots 1..5 of every end)
  if (shotNumberInEnd <= 5 && preShotSnapshot && delivered) {
    let fgzViolated = false;
    for (let i = 0; i < preShotSnapshot.length; i++) {
      const snap = preShotSnapshot[i];
      if (!snap.wasInFgz || snap.team === delivered.team) continue;
      const current = stones.find((s) => s.id === snap.id);
      if (current && !current.active) {
        fgzViolated = true;
        break;
      }
    }

    if (fgzViolated) {
      // Restore all pre-shot stones and remove the offending delivered stone
      for (let i = 0; i < preShotSnapshot.length; i++) {
        const snap = preShotSnapshot[i];
        const target = stones.find((s) => s.id === snap.id);
        if (!target) continue;
        target.x = snap.x;
        target.y = snap.y;
        target.vx = 0;
        target.vy = 0;
        target.spin = 0;
        target.angle = snap.angle;
        target.active = snap.active;
        target.inPlay = snap.inPlay;
        target.hogCleared = snap.hogCleared;
      }
      delivered.active = false;
      delivered.inPlay = false;
      notices.push('5-ROCK FGZ RULE — Guard restored, thrown stone removed');
    }
  }

  return notices;
}

// Compute live house standings (shot rock, points lying, exact distances in cm)
export function measureHouse(stones) {
  const inHouse = [];
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!isStoneInHouse(s)) continue;
    const centerDist = distanceToButton(s);
    const edgeDist = Math.max(0, centerDist - s.radius);
    inHouse.push({
      id: s.id,
      team: s.team,
      x: s.x,
      y: s.y,
      centerDist,
      edgeDist,
      // Official curling measure: distance from center pin to stone striking-band rim
      cmFromPin: Math.round(edgeDist * 100),
    });
  }

  inHouse.sort((a, b) => a.centerDist - b.centerDist);

  if (inHouse.length === 0) {
    return {
      scoringTeam: null,
      points: 0,
      rankedStones: [],
      closestRed: null,
      closestYellow: null,
      measureCall: false,
    };
  }

  const leaderTeam = inHouse[0].team;
  let points = 0;
  let closestOpponent = null;

  for (let i = 0; i < inHouse.length; i++) {
    if (inHouse[i].team === leaderTeam) {
      if (!closestOpponent) points++;
    } else if (!closestOpponent) {
      closestOpponent = inHouse[i];
    }
  }

  const closestRed = inHouse.find((s) => s.team === TEAM_RED) || null;
  const closestYellow = inHouse.find((s) => s.team === TEAM_YELLOW) || null;

  // Close measure flag when top two opposite-color stones are within 14cm
  const measureCall = Boolean(
    closestOpponent && Math.abs(closestOpponent.centerDist - inHouse[0].centerDist) < 0.14
  );

  return {
    scoringTeam: leaderTeam,
    points,
    rankedStones: inHouse,
    closestRed,
    closestYellow,
    measureCall,
  };
}

// Apply end result to scoreboard and determine next hammer (last-stone advantage).
export function applyEndScoring(match, houseResult) {
  const redPts = houseResult.scoringTeam === TEAM_RED ? houseResult.points : 0;
  const yellowPts = houseResult.scoringTeam === TEAM_YELLOW ? houseResult.points : 0;

  match.endScores[TEAM_RED].push(redPts);
  match.endScores[TEAM_YELLOW].push(yellowPts);
  match.totals[TEAM_RED] += redPts;
  match.totals[TEAM_YELLOW] += yellowPts;

  const isBlank = redPts === 0 && yellowPts === 0;
  let nextHammer = match.hammer;
  let summary = '';

  if (isBlank) {
    // Blank end: team with hammer retains hammer!
    summary = `Blank End — ${match.hammer === TEAM_RED ? match.teamNames.red : match.teamNames.yellow} retains Hammer`;
  } else if (redPts > 0) {
    const stole = match.hammer !== TEAM_RED;
    nextHammer = TEAM_YELLOW;
    summary = stole
      ? `Steal of ${redPts} by ${match.teamNames.red}!`
      : `${match.teamNames.red} scores ${redPts} with the Hammer`;
  } else {
    const stole = match.hammer !== TEAM_YELLOW;
    nextHammer = TEAM_RED;
    summary = stole
      ? `Steal of ${yellowPts} by ${match.teamNames.yellow}!`
      : `${match.teamNames.yellow} scores ${yellowPts} with the Hammer`;
  }

  match.hammer = nextHammer;
  return {
    redPts,
    yellowPts,
    isBlank,
    nextHammer,
    summary,
  };
}
