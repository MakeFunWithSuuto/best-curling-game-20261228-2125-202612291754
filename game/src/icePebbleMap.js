// Living Pebble Ice model: tracks pebble polish (brush trails), frost seams,
// stone wear tracks, and live surface friction/curl modifiers across the entire sheet.
// Sweeping visibly polishes a glossy track on the ice that persists through the end
// and genuinely changes the speed and curl of subsequent stones crossing that path.

import { SHEET, PHYSICS } from './rinkConfig.js';

export const PEBBLE_GRID_X = 124;
export const PEBBLE_GRID_Y = 26;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class IcePebbleMap {
  constructor() {
    const count = PEBBLE_GRID_X * PEBBLE_GRID_Y;
    // polish: 0..1 (increased by sweeping, lowers friction & reduces curl)
    this.polish = new Float32Array(count);
    // frost: 0..1 (natural frost patches + gradual late-end frost creep; raises friction & curl)
    this.frost = new Float32Array(count);
    // wear: 0..1 (stone running-band tracks carved during the end)
    this.wear = new Float32Array(count);
    // Brush trail strokes for crisp rendering: { x0, y0, x1, y1, intensity, width, team, age }
    this.brushStrokes = [];
    // Stone glide tracks for subtle frosted runner arcs
    this.glideTracks = [];
    this.shotAge = 0;
    this.venuePattern = 'wings';
    this.endNumber = 1;
  }

  resetForEnd(venuePattern = 'wings', endNumber = 1) {
    this.venuePattern = venuePattern;
    this.endNumber = endNumber;
    this.shotAge = 0;
    this.polish.fill(0);
    this.wear.fill(0);
    this.brushStrokes.length = 0;
    this.glideTracks.length = 0;
    this.seedFrostPattern(venuePattern, endNumber);
  }

  seedFrostPattern(pattern, endNumber) {
    const endCreep = Math.min(0.28, (endNumber - 1) * 0.045);
    for (let gy = 0; gy < PEBBLE_GRID_Y; gy++) {
      const ny = (gy + 0.5) / PEBBLE_GRID_Y; // 0..1
      const y = (ny - 0.5) * SHEET.width;
      for (let gx = 0; gx < PEBBLE_GRID_X; gx++) {
        const nx = (gx + 0.5) / PEBBLE_GRID_X;
        const x = nx * SHEET.length;
        let f = 0.06 + endCreep * 0.4;

        // Subtle deterministic grain so the ice has organic character
        const grain = Math.sin(x * 1.9 + y * 3.1) * 0.04 + Math.cos(x * 0.7 - y * 2.3) * 0.04;

        if (pattern === 'wings') {
          const wingDist = Math.max(0, Math.abs(y) - 1.20) / 1.70;
          f += wingDist * 0.52 + (x > SHEET.farHogX ? 0.08 : 0);
        } else if (pattern === 'center-patch') {
          const dx = (x - (SHEET.farHogX + 1.6)) / 2.6;
          const dy = y / 1.25;
          const patch = Math.exp(-(dx * dx + dy * dy));
          f += patch * 0.62 + Math.max(0, Math.abs(y) - 1.50) * 0.22;
        } else if (pattern === 'late-house') {
          const houseBand = clamp((x - (SHEET.teeX - 2.1)) / 3.4, 0, 1);
          f += houseBand * 0.44 * (0.5 + 0.5 * Math.abs(y) / SHEET.halfWidth);
        } else if (pattern === 'diagonal') {
          const diag = Math.abs((y / SHEET.halfWidth) - ((x - 9.2) / 7.2) * 0.65);
          f += Math.exp(-diag * diag * 4.5) * 0.56;
        } else if (pattern === 'guard-belt') {
          const belt = Math.exp(-Math.pow((x - (SHEET.farHogX + 1.4)) / 1.5, 2));
          f += belt * 0.60;
        } else {
          const wing = Math.pow(Math.abs(y) / SHEET.halfWidth, 2) * 0.36;
          const far = clamp((x - (SHEET.teeX - 1.0)) / 2.6, 0, 1) * 0.22;
          f += wing + far;
        }

        this.frost[gy * PEBBLE_GRID_X + gx] = clamp(f + grain, 0.02, 0.92);
      }
    }
  }

  worldToCell(x, y) {
    const gx = clamp(Math.floor((x / SHEET.length) * PEBBLE_GRID_X), 0, PEBBLE_GRID_X - 1);
    const gy = clamp(Math.floor(((y + SHEET.halfWidth) / SHEET.width) * PEBBLE_GRID_Y), 0, PEBBLE_GRID_Y - 1);
    return { gx, gy, idx: gy * PEBBLE_GRID_X + gx };
  }

  sampleSurface(x, y) {
    const { idx } = this.worldToCell(x, y);
    const polish = this.polish[idx];
    const frost = this.frost[idx];
    const wear = this.wear[idx];

    // Polished brush trail reduces friction & straightens the stone; frost does the opposite.
    const muFactor = 1.0 - polish * PHYSICS.trailMuReduction - wear * 0.05 + frost * PHYSICS.frostMuIncrease;
    const curlFactor = 1.0 - polish * PHYSICS.trailCurlReduction + frost * PHYSICS.frostCurlIncrease + wear * 0.08;
    return {
      polish,
      frost,
      wear,
      muFactor: clamp(muFactor, 0.66, 1.32),
      curlFactor: clamp(curlFactor, 0.52, 1.55),
    };
  }

  applyBrushStroke(x0, y0, x1, y1, intensity, team) {
    const clamped = clamp(intensity, 0.05, 1.0);
    const steps = 3;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      const { gx, gy } = this.worldToCell(sx, sy);
      for (let dy = -1; dy <= 1; dy++) {
        const ny = gy + dy;
        if (ny < 0 || ny >= PEBBLE_GRID_Y) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx;
          if (nx < 0 || nx >= PEBBLE_GRID_X) continue;
          const weight = dx === 0 && dy === 0 ? 1.0 : 0.42;
          const idx = ny * PEBBLE_GRID_X + nx;
          this.polish[idx] = clamp(this.polish[idx] + clamped * 0.22 * weight, 0, 1);
          this.frost[idx] = clamp(this.frost[idx] - clamped * 0.18 * weight, 0, 1);
        }
      }
    }

    this.brushStrokes.push({
      x0,
      y0,
      x1,
      y1,
      intensity: clamped,
      width: 0.34 + clamped * 0.18,
      team,
      shotId: this.shotAge,
      phase: this.brushStrokes.length,
    });
    if (this.brushStrokes.length > 520) {
      this.brushStrokes.shift();
    }
  }

  recordStoneGlide(x0, y0, x1, y1, team, sweptIntensity) {
    const { idx } = this.worldToCell(x1, y1);
    this.wear[idx] = clamp(this.wear[idx] + 0.04, 0, 1);
    this.glideTracks.push({
      x0,
      y0,
      x1,
      y1,
      team,
      swept: sweptIntensity,
      shotId: this.shotAge,
    });
    if (this.glideTracks.length > 900) {
      this.glideTracks.shift();
    }
  }

  // Slight frost recovery between stones in an end (realistic moisture settling)
  advanceBetweenShots() {
    this.shotAge += 1;
    for (let i = 0; i < this.polish.length; i++) {
      this.polish[i] *= 0.86;
      this.frost[i] = clamp(this.frost[i] + 0.012, 0.02, 0.94);
    }
  }
}
