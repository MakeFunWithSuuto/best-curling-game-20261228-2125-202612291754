// Twelve authentic curling tactical puzzles (Shot Clinic) covering draws,
// guards, come-arounds, takeouts, hit-and-roll, freezes, doubles, and raises.

import { SHEET, TEAM_RED, TEAM_YELLOW } from './rinkConfig.js';
import { distanceToButton, isStoneInHouse, isStoneInFreeGuardZone, measureHouse } from './curlingRules.js';

const T = SHEET.teeX;

export const CLINIC_PUZZLES = [
  {
    id: 'open-button-draw',
    title: 'Button Draw',
    tag: 'DRAW • WEIGHT',
    venueIndex: 0,
    advice: 'Land Red inside the 4-foot ring (within 61cm of the pin). Use Tee weight.',
    defaultAim: { broomY: -0.68, turnDir: 1, weightFactor: 0.355 },
    stones: [],
    check(stones) {
      const red = stones.find((s) => s.active && s.team === TEAM_RED);
      if (!red) return { pass: false, msg: 'Stone left play. Aim with Tee weight (~50%).' };
      const d = distanceToButton(red);
      return d <= SHEET.houseRadii.four
        ? { pass: true, msg: `Pinpoint draw! Resting ${Math.round(d * 100)} cm from button.` }
        : { pass: false, msg: `Resting ${Math.round(d * 100)} cm away — reach inside the 4-foot (61 cm).` };
    },
  },
  {
    id: 'center-guard',
    title: 'Center Guard',
    tag: 'FGZ • DEFENSE',
    venueIndex: 0,
    advice: 'Park a center guard in the Free Guard Zone (between Far Hog and 12-ft ring).',
    defaultAim: { broomY: -0.52, turnDir: 1, weightFactor: 0.19 },
    stones: [{ team: TEAM_RED, x: T + 0.15, y: 0.08 }],
    check(stones) {
      const guard = stones.find((s) => s.active && s.team === TEAM_RED && isStoneInFreeGuardZone(s) && Math.abs(s.y) < 0.65);
      return guard
        ? { pass: true, msg: 'Textbook center guard shielding the button!' }
        : { pass: false, msg: 'Place the stone cleanly in the center FGZ in front of the house.' };
    },
  },
  {
    id: 'come-around-guard',
    title: 'Come-Around Curl',
    tag: 'CURL • FINESSE',
    venueIndex: 1,
    advice: 'Curl around the Yellow center guard to rest closer to the pin than Yellow.',
    defaultAim: { broomY: -0.92, turnDir: 1, weightFactor: 0.365 },
    stones: [
      { team: TEAM_YELLOW, x: T - 3.0, y: 0.0 },
      { team: TEAM_YELLOW, x: T + 0.35, y: 0.45 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.points >= 1
        ? { pass: true, msg: `Curled past the guard! Lying shot at ${hr.rankedStones[0].cmFromPin} cm.` }
        : { pass: false, msg: 'Use the curl around the guard to out-count Yellow inside the house.' };
    },
  },
  {
    id: 'nose-takeout',
    title: 'Nose Hit Takeout',
    tag: 'TAKEOUT • POWER',
    venueIndex: 0,
    advice: 'Drive out the Yellow stone sitting on the button and stay in the house.',
    defaultAim: { broomY: -0.26, turnDir: 1, weightFactor: 0.70 },
    stones: [{ team: TEAM_YELLOW, x: T, y: 0.0 }],
    check(stones) {
      const yellowIn = stones.some((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s));
      const hr = measureHouse(stones);
      return !yellowIn && hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: 'Clean nose hit! Yellow cleared and Red sits shot.' }
        : { pass: false, msg: 'Clear Yellow out of the house while keeping Red inside.' };
    },
  },
  {
    id: 'hit-and-roll',
    title: 'Hit & Roll Behind Cover',
    tag: 'TAKEOUT • ROLL',
    venueIndex: 2,
    advice: 'Remove the Yellow biter on the wing and roll Red into the house.',
    defaultAim: { broomY: 0.92, turnDir: -1, weightFactor: 0.64 },
    stones: [
      { team: TEAM_RED, x: T - 2.9, y: -0.35 },
      { team: TEAM_YELLOW, x: T - 0.1, y: 0.75 },
    ],
    check(stones) {
      const yellowIn = stones.some((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s));
      const hr = measureHouse(stones);
      return !yellowIn && hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: 'Clinical hit-and-roll into scoring position!' }
        : { pass: false, msg: 'Knock Yellow out and keep Red counting inside the 12-foot.' };
    },
  },
  {
    id: 'button-freeze',
    title: 'Button Freeze',
    tag: 'FREEZE • TOUCH',
    venueIndex: 2,
    advice: 'Draw gently onto the front of Yellow on the button so Red sits shot.',
    defaultAim: { broomY: -0.62, turnDir: 1, weightFactor: 0.34 },
    stones: [{ team: TEAM_YELLOW, x: T + 0.24, y: 0.0 }],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin <= 36
        ? { pass: true, msg: `Frozen right on the nose — ${hr.rankedStones[0].cmFromPin} cm to pin!` }
        : { pass: false, msg: 'Draw gently to rest in front of Yellow within 36 cm of the pin.' };
    },
  },
  {
    id: 'double-takeout',
    title: 'Double Takeout',
    tag: 'DOUBLE • POWER',
    venueIndex: 3,
    advice: 'Use peel weight to clear BOTH Yellow stones from the house in one shot.',
    defaultAim: { broomY: -0.38, turnDir: 1, weightFactor: 0.92 },
    stones: [
      { team: TEAM_YELLOW, x: T - 0.32, y: -0.22 },
      { team: TEAM_YELLOW, x: T + 0.22, y: 0.24 },
    ],
    check(stones) {
      const yellowCount = stones.filter((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s)).length;
      return yellowCount === 0
        ? { pass: true, msg: 'Boom! Double takeout clears the house completely!' }
        : { pass: false, msg: `${yellowCount} Yellow stone(s) remain — angle across both with Peel weight.` };
    },
  },
  {
    id: 'angle-raise',
    title: 'Angle Raise to Button',
    tag: 'RAISE • PROMOTE',
    venueIndex: 3,
    advice: 'Promote your own Red guard into the 4-foot ring to out-count Yellow.',
    defaultAim: { broomY: -0.28, turnDir: 1, weightFactor: 0.56 },
    stones: [
      { team: TEAM_RED, x: T - 2.35, y: 0.05 },
      { team: TEAM_YELLOW, x: T + 0.15, y: 0.55 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin < 55
        ? { pass: true, msg: 'Beautiful promotion! Guard raised right onto the button.' }
        : { pass: false, msg: 'Strike your Red guard squarely to promote it ahead of Yellow.' };
    },
  },
  {
    id: 'runback-clear',
    title: 'Runback Takeout',
    tag: 'RUNBACK • TACTICS',
    venueIndex: 4,
    advice: 'Drive the Yellow front guard straight back into Yellow sitting on the button.',
    defaultAim: { broomY: -0.22, turnDir: 1, weightFactor: 0.88 },
    stones: [
      { team: TEAM_YELLOW, x: T - 2.2, y: 0.0 },
      { team: TEAM_YELLOW, x: T + 0.05, y: 0.04 },
      { team: TEAM_RED, x: T + 0.4, y: -0.88 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: 'Laser runback! Yellow button rock vanished.' }
        : { pass: false, msg: 'Hit the front Yellow rock dead-center to chain-clear the button stone.' };
    },
  },
  {
    id: 'frost-sweep-draw',
    title: 'Sweep the Frost Gap',
    tag: 'SWEEP • PEBBLE',
    venueIndex: 1,
    advice: 'Heavy frost ahead! Deliver Draw weight and SWEEP HARD to reach the 4-foot.',
    defaultAim: { broomY: -0.65, turnDir: 1, weightFactor: 0.29 },
    stones: [
      { team: TEAM_YELLOW, x: T + 0.42, y: -0.45 },
      { team: TEAM_YELLOW, x: T - 2.7, y: 0.85 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin <= 62
        ? { pass: true, msg: 'Power sweeping melted the frost seam straight to the 4-foot!' }
        : { pass: false, msg: 'Sweep vigorously across the frost seam to carry Red inside 62 cm.' };
    },
  },
  {
    id: 'tap-back-two',
    title: 'Tap-Back for Two',
    tag: 'TAP • SCORING',
    venueIndex: 4,
    advice: 'Nudge Yellow back past your second Red rock to score 2 points.',
    defaultAim: { broomY: -0.34, turnDir: 1, weightFactor: 0.52 },
    stones: [
      { team: TEAM_RED, x: T - 0.1, y: -0.68 },
      { team: TEAM_YELLOW, x: T - 0.05, y: 0.05 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.points >= 2
        ? { pass: true, msg: `Deuce secured! Red lies ${hr.points} in the house.` }
        : { pass: false, msg: 'Tap Yellow past the 8-foot and stay inside for a 2-point end.' };
    },
  },
  {
    id: 'hammer-last-rock',
    title: 'Championship Last Rock',
    tag: 'HAMMER • FINALE',
    venueIndex: 5,
    advice: '8th End, last rock, crowded house! Thread the port to lie shot on the button.',
    defaultAim: { broomY: 0.82, turnDir: -1, weightFactor: 0.355 },
    stones: [
      { team: TEAM_YELLOW, x: T - 2.8, y: -0.55 },
      { team: TEAM_RED, x: T - 2.5, y: 0.95 },
      { team: TEAM_YELLOW, x: T + 0.12, y: -0.34 },
      { team: TEAM_YELLOW, x: T - 0.42, y: 0.45 },
      { team: TEAM_RED, x: T + 0.52, y: 0.72 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: `Championship shot! Button claimed at ${hr.rankedStones[0].cmFromPin} cm!` }
        : { pass: false, msg: 'Thread the out-turn port around the guards to steal #1 on the button.' };
    },
  },
];
