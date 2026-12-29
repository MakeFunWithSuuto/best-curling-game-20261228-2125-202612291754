// Official-proportion overhead curling sheet geometry, team palettes,
// calibrated stone physics constants, and weight reference presets.

import { CLUB_VENUES } from './clubVenues.js';

export { CLUB_VENUES };

export const TEAM_RED = 'red';
export const TEAM_YELLOW = 'yellow';

export const TEAM_INFO = {
  [TEAM_RED]: {
    id: TEAM_RED,
    name: 'KILSYTH',
    short: 'KIL',
    primary: '#D82A2A',
    dark: '#8A1414',
    highlight: '#FF7870',
    glow: 'rgba(216, 42, 42, 0.34)',
  },
  [TEAM_YELLOW]: {
    id: TEAM_YELLOW,
    name: 'DUNDEE',
    short: 'DUN',
    primary: '#EAA614',
    dark: '#966205',
    highlight: '#FFE27A',
    glow: 'rgba(234, 166, 20, 0.36)',
  },
};

// Horizontal overhead sheet in meters.
// Aspect 16.6 x 6.10 fills ~62% of total viewport height (75% of rink arena) so
// granite stones (~34px dia), house rings, and wet-ice brush sheen pop even at 768x480.
export const SHEET = {
  length: 16.6,
  width: 6.10,
  halfWidth: 3.05,
  hackX: 0.95,
  nearHogX: 3.65,
  farHogX: 9.55,
  teeX: 13.40,
  backLineX: 15.68,
  farBoardX: 16.32,
  stoneRadius: 0.225,
  houseRadii: {
    twelve: 2.28,
    eight: 1.52,
    four: 0.76,
    button: 0.23,
  },
};

export const PHYSICS = {
  step: 1 / 120,
  baseMu: 0.095,
  gravity: 9.81,
  minSpeed: 0.03,
  maxSpeed: 12.0,
  minDeliverySpeed: 3.65,
  maxDeliverySpeed: 7.25,
  restitution: 0.91,
  stoneFrictionOnHit: 0.08,
  curlBaseCoeff: 0.122,
  curlLowSpeedBoost: 0.30,
  spinDecay: 0.055,
  defaultSpinRate: 2.6,
  sweepMuReductionMax: 0.27,
  sweepCurlReductionMax: 0.70,
  trailMuReduction: 0.14,
  trailCurlReduction: 0.36,
  frostMuIncrease: 0.14,
  frostCurlIncrease: 0.40,
};

// Calibrated weight presets mapped directly to physics delivery speeds.
export const WEIGHT_PRESETS = [
  { id: 'guard', label: 'GUARD', zone: 'FGZ', speedFactor: 0.20 },
  { id: 'draw', label: 'DRAW', zone: 'TOP 8ft', speedFactor: 0.29 },
  { id: 'tee', label: 'TEE', zone: 'BUTTON', speedFactor: 0.36 },
  { id: 'hack', label: 'HACK', zone: 'BACK 12ft', speedFactor: 0.43 },
  { id: 'hit', label: 'TAKEOUT', zone: 'CONTROL', speedFactor: 0.70 },
  { id: 'peel', label: 'PEEL', zone: 'POWER', speedFactor: 0.94 },
];
