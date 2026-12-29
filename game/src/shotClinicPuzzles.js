// Eighteen authentic curling tactical drills (Shot Clinic) covering draws, guards,
// come-arounds, splits, freezes, takeouts, hit-and-rolls, peels, raises, runbacks,
// tick shots, double/triple takeouts, swept-lane rides, blank-end strategy, and last-rock finals.

import { SHEET, TEAM_RED, TEAM_YELLOW } from './rinkConfig.js';
import { distanceToButton, isStoneInHouse, isStoneInFreeGuardZone, measureHouse } from './curlingRules.js';

const T = SHEET.teeX;

export const CLINIC_PUZZLES = [
  {
    id: 'open-button-draw',
    title: 'Button Draw',
    tag: 'DRAW • WEIGHT',
    venueIndex: 0,
    advice: 'Land Red inside the 4-foot ring (within 76cm of pin) using Tee weight.',
    defaultAim: { broomY: -0.74, turnDir: 1, weightFactor: 0.36 },
    stones: [],
    check(stones) {
      const red = stones.find((s) => s.active && s.team === TEAM_RED);
      if (!red) return { pass: false, msg: 'Stone left play. Use Tee weight (~36%).' };
      const d = distanceToButton(red);
      return d <= SHEET.houseRadii.four
        ? { pass: true, msg: `Pinpoint draw! Resting ${Math.round(d * 100)}cm from button.` }
        : { pass: false, msg: `Resting ${Math.round(d * 100)}cm away — finish inside 76cm.` };
    },
  },
  {
    id: 'center-guard',
    title: 'Center Guard',
    tag: 'FGZ • DEFENSE',
    venueIndex: 0,
    advice: 'Park a center guard cleanly in the Free Guard Zone ahead of the 12-ft ring.',
    defaultAim: { broomY: -0.56, turnDir: 1, weightFactor: 0.20 },
    stones: [{ team: TEAM_RED, x: T + 0.16, y: 0.08 }],
    check(stones) {
      const guard = stones.find((s) => s.active && s.team === TEAM_RED && isStoneInFreeGuardZone(s) && Math.abs(s.y) < 0.72);
      return guard
        ? { pass: true, msg: 'Textbook center guard shielding the button!' }
        : { pass: false, msg: 'Place Red in the center FGZ between Far Hog and 12-foot.' };
    },
  },
  {
    id: 'come-around-guard',
    title: 'Come-Around Curl',
    tag: 'CURL • FINESSE',
    venueIndex: 1,
    advice: 'Curl around the Yellow center guard to out-count Yellow inside the house.',
    defaultAim: { broomY: -1.04, turnDir: 1, weightFactor: 0.36 },
    stones: [
      { team: TEAM_YELLOW, x: T - 3.05, y: 0.0 },
      { team: TEAM_YELLOW, x: T + 0.36, y: 0.52 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.points >= 1
        ? { pass: true, msg: `Curled past cover! Lying shot at ${hr.rankedStones[0].cmFromPin}cm.` }
        : { pass: false, msg: 'Curl cleanly around the guard to sit closer to the button.' };
    },
  },
  {
    id: 'nose-takeout',
    title: 'Nose Hit Takeout',
    tag: 'TAKEOUT • POWER',
    venueIndex: 0,
    advice: 'Drive out the Yellow stone sitting on the button and stick inside the house.',
    defaultAim: { broomY: -0.24, turnDir: 1, weightFactor: 0.70 },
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
    title: 'Hit & Roll Cover',
    tag: 'TAKEOUT • ROLL',
    venueIndex: 2,
    advice: 'Clear the Yellow wing biter and roll Red toward the center behind your guard.',
    defaultAim: { broomY: 0.98, turnDir: -1, weightFactor: 0.66 },
    stones: [
      { team: TEAM_RED, x: T - 2.95, y: -0.35 },
      { team: TEAM_YELLOW, x: T - 0.1, y: 0.85 },
    ],
    check(stones) {
      const yellowIn = stones.some((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s));
      const hr = measureHouse(stones);
      return !yellowIn && hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: 'Clinical hit-and-roll into scoring position!' }
        : { pass: false, msg: 'Remove Yellow and roll Red inside the 12-foot.' };
    },
  },
  {
    id: 'button-freeze',
    title: 'Button Freeze',
    tag: 'FREEZE • TOUCH',
    venueIndex: 2,
    advice: 'Draw gently onto the front of Yellow on the button so Red lies shot.',
    defaultAim: { broomY: -0.68, turnDir: 1, weightFactor: 0.34 },
    stones: [{ team: TEAM_YELLOW, x: T + 0.30, y: 0.0 }],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin <= 48
        ? { pass: true, msg: `Frozen dead on the nose — ${hr.rankedStones[0].cmFromPin}cm to pin!` }
        : { pass: false, msg: 'Draw softly in front of Yellow within 48cm of the pin.' };
    },
  },
  {
    id: 'split-the-house',
    title: 'Split the House',
    tag: 'TACTICS • DEUCE',
    venueIndex: 3,
    advice: 'Draw opposite your wing Red stone to place two Red counters in the 8-foot.',
    defaultAim: { broomY: -1.10, turnDir: 1, weightFactor: 0.35 },
    stones: [
      { team: TEAM_RED, x: T - 0.15, y: 1.05 },
      { team: TEAM_YELLOW, x: T + 0.72, y: -1.25 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.points >= 2
        ? { pass: true, msg: `House split! Red lies ${hr.points} across opposite wings.` }
        : { pass: false, msg: 'Land Red inside the 8-foot opposite your partner for 2.' };
    },
  },
  {
    id: 'double-takeout',
    title: 'Double Takeout',
    tag: 'DOUBLE • POWER',
    venueIndex: 4,
    advice: 'Use peel weight to clear BOTH Yellow stones from the house in one shot.',
    defaultAim: { broomY: -0.36, turnDir: 1, weightFactor: 0.94 },
    stones: [
      { team: TEAM_YELLOW, x: T - 0.36, y: -0.25 },
      { team: TEAM_YELLOW, x: T + 0.25, y: 0.28 },
    ],
    check(stones) {
      const yellowCount = stones.filter((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s)).length;
      return yellowCount === 0
        ? { pass: true, msg: 'Boom! Double takeout clears the house completely!' }
        : { pass: false, msg: `${yellowCount} Yellow stone(s) remain — angle across both.` };
    },
  },
  {
    id: 'angle-raise',
    title: 'Angle Raise',
    tag: 'RAISE • PROMOTE',
    venueIndex: 4,
    advice: 'Promote your own Red guard into the 4-foot ring to out-count Yellow.',
    defaultAim: { broomY: -0.26, turnDir: 1, weightFactor: 0.56 },
    stones: [
      { team: TEAM_RED, x: T - 2.45, y: 0.05 },
      { team: TEAM_YELLOW, x: T + 0.18, y: 0.62 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin < 65
        ? { pass: true, msg: 'Textbook promotion! Guard raised onto the button.' }
        : { pass: false, msg: 'Strike your Red guard squarely to promote it ahead of Yellow.' };
    },
  },
  {
    id: 'runback-clear',
    title: 'Runback Takeout',
    tag: 'RUNBACK • CHAIN',
    venueIndex: 5,
    advice: 'Drive the Yellow front guard straight back into Yellow sitting on the pin.',
    defaultAim: { broomY: -0.22, turnDir: 1, weightFactor: 0.90 },
    stones: [
      { team: TEAM_YELLOW, x: T - 2.35, y: 0.0 },
      { team: TEAM_YELLOW, x: T + 0.05, y: 0.04 },
      { team: TEAM_RED, x: T + 0.45, y: -0.96 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: 'Laser runback! Yellow button rock vanished.' }
        : { pass: false, msg: 'Hit the front Yellow rock dead-center to chain-clear.' };
    },
  },
  {
    id: 'frost-sweep-draw',
    title: 'Sweep Frost Seam',
    tag: 'SWEEP • PEBBLE',
    venueIndex: 1,
    advice: 'Heavy frost ahead! Deliver Draw weight and SWEEP HARD into the 4-foot.',
    defaultAim: { broomY: -0.72, turnDir: 1, weightFactor: 0.29 },
    stones: [
      { team: TEAM_YELLOW, x: T + 0.52, y: -0.52 },
      { team: TEAM_YELLOW, x: T - 2.85, y: 0.92 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.rankedStones[0].cmFromPin <= 74
        ? { pass: true, msg: 'Power sweeping melted the frost seam into the 4-foot!' }
        : { pass: false, msg: 'Sweep vigorously across the frost seam to reach 74cm.' };
    },
  },
  {
    id: 'tick-shot-guard',
    title: 'Tick Shot Guard',
    tag: 'TICK • FINESSE',
    venueIndex: 5,
    advice: 'Clip the Yellow center guard sideways off the centerline without removing it.',
    defaultAim: { broomY: -0.44, turnDir: 1, weightFactor: 0.62 },
    stones: [{ team: TEAM_YELLOW, x: T - 2.85, y: 0.0 }],
    check(stones) {
      const y = stones.find((s) => s.team === TEAM_YELLOW);
      return y && y.active && Math.abs(y.y) > 0.65
        ? { pass: true, msg: 'Surgical tick shot! Centerline opened cleanly.' }
        : { pass: false, msg: 'Clip the edge of Yellow to push it wide while keeping it in play.' };
    },
  },
  {
    id: 'peel-center-guard',
    title: 'Center Guard Peel',
    tag: 'PEEL • DEFENSE',
    venueIndex: 6,
    advice: 'Shot 6 — FGZ is off! Blast the Yellow guard completely out of play.',
    defaultAim: { broomY: -0.22, turnDir: 1, weightFactor: 0.94 },
    stones: [
      { team: TEAM_YELLOW, x: T - 2.90, y: 0.0 },
      { team: TEAM_RED, x: T + 0.55, y: 0.95 },
    ],
    check(stones) {
      const yellowActive = stones.some((s) => s.active && s.team === TEAM_YELLOW);
      return !yellowActive
        ? { pass: true, msg: 'Clean peel! Yellow guard blasted off the sheet.' }
        : { pass: false, msg: 'Use Peel weight to drive Yellow completely out of play.' };
    },
  },
  {
    id: 'tap-back-two',
    title: 'Tap-Back for Two',
    tag: 'TAP • SCORING',
    venueIndex: 6,
    advice: 'Nudge Yellow back past your second Red stone to count 2 points.',
    defaultAim: { broomY: -0.34, turnDir: 1, weightFactor: 0.54 },
    stones: [
      { team: TEAM_RED, x: T - 0.12, y: -0.78 },
      { team: TEAM_YELLOW, x: T - 0.06, y: 0.06 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED && hr.points >= 2
        ? { pass: true, msg: `Deuce secured! Red lies ${hr.points} in the house.` }
        : { pass: false, msg: 'Tap Yellow back past 8-foot and stick inside for two.' };
    },
  },
  {
    id: 'biter-12ft-draw',
    title: 'Wing Biter Draw',
    tag: 'BITER • TOUCH',
    venueIndex: 3,
    advice: 'Tuck a quiet corner counter biting the 12-foot ring behind your wide guard.',
    defaultAim: { broomY: 1.55, turnDir: -1, weightFactor: 0.34 },
    stones: [{ team: TEAM_RED, x: T - 2.9, y: 1.35 }],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: `Sweet biter tucked behind cover at ${hr.rankedStones[0].cmFromPin}cm!` }
        : { pass: false, msg: 'Draw around your wing guard so Red bites inside the 12-foot.' };
    },
  },
  {
    id: 'blank-end-clear',
    title: 'Blank End Clear',
    tag: 'HAMMER • BLANK',
    venueIndex: 6,
    advice: 'Keep the Hammer! Clear Yellow AND roll your shooter out so the house is empty.',
    defaultAim: { broomY: 0.18, turnDir: -1, weightFactor: 0.94 },
    stones: [{ team: TEAM_YELLOW, x: T + 0.10, y: 0.12 }],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.rankedStones.length === 0
        ? { pass: true, msg: 'Textbook blank end! Hammer retained for the next end.' }
        : { pass: false, msg: 'Hit Yellow thin with Peel weight so both rocks exit the house.' };
    },
  },
  {
    id: 'triple-takeout',
    title: 'Triple Takeout',
    tag: 'TRIPLE • HERO',
    venueIndex: 7,
    advice: 'Championship fireworks: chain-clear ALL THREE Yellow rocks out of the rings!',
    defaultAim: { broomY: -0.42, turnDir: 1, weightFactor: 0.96 },
    stones: [
      { team: TEAM_YELLOW, x: T - 0.50, y: -0.30 },
      { team: TEAM_YELLOW, x: T + 0.02, y: 0.04 },
      { team: TEAM_YELLOW, x: T + 0.56, y: 0.38 },
    ],
    check(stones) {
      const left = stones.filter((s) => s.active && s.team === TEAM_YELLOW && isStoneInHouse(s)).length;
      return left === 0
        ? { pass: true, msg: 'UNBELIEVABLE TRIPLE! The Grand Bonspiel crowd erupts!' }
        : { pass: false, msg: `${left} Yellow rock(s) remain — line up the chain at full Peel!` };
    },
  },
  {
    id: 'hammer-last-rock',
    title: 'Bonspiel Final Rock',
    tag: 'HAMMER • FINALE',
    venueIndex: 7,
    advice: '8th End, last rock, crowded house! Thread the port to claim #1 on the button.',
    defaultAim: { broomY: 0.92, turnDir: -1, weightFactor: 0.36 },
    stones: [
      { team: TEAM_YELLOW, x: T - 2.9, y: -0.60 },
      { team: TEAM_RED, x: T - 2.6, y: 1.05 },
      { team: TEAM_YELLOW, x: T + 0.14, y: -0.40 },
      { team: TEAM_YELLOW, x: T - 0.45, y: 0.50 },
      { team: TEAM_RED, x: T + 0.58, y: 0.80 },
    ],
    check(stones) {
      const hr = measureHouse(stones);
      return hr.scoringTeam === TEAM_RED
        ? { pass: true, msg: `Championship shot! Button claimed at ${hr.rankedStones[0].cmFromPin}cm!` }
        : { pass: false, msg: 'Thread the out-turn port around the guards to steal #1.' };
    },
  },
];
