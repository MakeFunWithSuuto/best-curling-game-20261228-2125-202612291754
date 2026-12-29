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
// Aspect 15.8 x 6.45 fills ~67% of total 800px viewport height so granite stones (~37px dia),
// painted house rings, athletic sweepers, and wet-ice brush sheen pop even at 768x480.
export const SHEET = {
  length: 15.8,
  width: 6.45,
  halfWidth: 3.225,
  hackX: 0.90,
  nearHogX: 3.45,
  farHogX: 9.05,
  teeX: 12.75,
  backLineX: 14.95,
  farBoardX: 15.55,
  stoneRadius: 0.235,
  houseRadii: {
    twelve: 2.38,
    eight: 1.58,
    four: 0.79,
    button: 0.24,
  },
};

export const PHYSICS = {
  step: 1 / 120,
  baseMu: 0.095,
  gravity: 9.81,
  minSpeed: 0.03,
  maxSpeed: 12.0,
  minDeliverySpeed: 3.55,
  maxDeliverySpeed: 7.15,
  restitution: 0.91,
  stoneFrictionOnHit: 0.08,
  curlBaseCoeff: 0.124,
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
  { id: 'guard', label: 'GUARD', zone: 'FGZ', speedFactor: 0.19 },
  { id: 'draw', label: 'DRAW', zone: 'TOP 8ft', speedFactor: 0.28 },
  { id: 'tee', label: 'TEE', zone: 'BUTTON', speedFactor: 0.35 },
  { id: 'hack', label: 'HACK', zone: 'BACK 12ft', speedFactor: 0.42 },
  { id: 'hit', label: 'TAKEOUT', zone: 'CONTROL', speedFactor: 0.70 },
  { id: 'peel', label: 'PEEL', zone: 'POWER', speedFactor: 0.94 },
];
