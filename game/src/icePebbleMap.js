// Living Pebble Ice model: tracks pebble polish (brush trails), frost seams,
// stone wear tracks, and live surface friction/curl modifiers across the sheet.
// Stores continuous per-shot ribbons for smooth wet-ice rendering without joint artifacts.

import { SHEET, PHYSICS } from './rinkConfig.js';

export const PEBBLE_GRID_X = 124;
export const PEBBLE_GRID_Y = 28;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class IcePebbleMap {
  constructor() {
    const count = PEBBLE_GRID_X * PEBBLE_GRID_Y;
    this.polish = new Float32Array(count);
    this.frost = new Float32Array(count);
    this.wear = new Float32Array(count);
    // Continuous brush ribbons grouped by shot: [{ shotId, team, points: [{x, y, intensity, width}] }]
    this.brushRibbons = [];
    // Continuous hairline stone runner ribbons: [{ shotId, team, points: [{x, y, swept}] }]
    this.glideRibbons = [];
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
    this.brushRibbons.length = 0;
    this.glideRibbons.length = 0;
    this.seedFrostPattern(venuePattern, endNumber);
  }

  seedFrostPattern(pattern, endNumber) {
    const endCreep = Math.min(0.28, (endNumber - 1) * 0.045);
    for (let gy = 0; gy < PEBBLE_GRID_Y; gy++) {
      const ny = (gy + 0.5) / PEBBLE_GRID_Y;
      const y = (ny - 0.5) * SHEET.width;
      for (let gx = 0; gx < PEBBLE_GRID_X; gx++) {
        const nx = (gx + 0.5) / PEBBLE_GRID_X;
        const x = nx * SHEET.length;
        let f = 0.06 + endCreep * 0.4;
        const grain = Math.sin(x * 1.9 + y * 3.1) * 0.04 + Math.cos(x * 0.7 - y * 2.3) * 0.04;

        if (pattern === 'wings') {
          const wingDist = Math.max(0, Math.abs(y) - 1.25) / 1.80;
          f += wingDist * 0.52 + (x > SHEET.farHogX ? 0.08 : 0);
        } else if (pattern === 'center-patch') {
          const dx = (x - (SHEET.farHogX + 1.5)) / 2.5;
          const dy = y / 1.30;
          const patch = Math.exp(-(dx * dx + dy * dy));
          f += patch * 0.62 + Math.max(0, Math.abs(y) - 1.60) * 0.22;
        } else if (pattern === 'late-house') {
          const houseBand = clamp((x - (SHEET.teeX - 2.0)) / 3.2, 0, 1);
          f += houseBand * 0.44 * (0.5 + 0.5 * Math.abs(y) / SHEET.halfWidth);
        } else if (pattern === 'diagonal') {
          const diag = Math.abs(y / SHEET.halfWidth - ((x - 8.6) / 6.8) * 0.65);
          f += Math.exp(-diag * diag * 4.5) * 0.56;
        } else if (pattern === 'guard-belt') {
          const belt = Math.exp(-Math.pow((x - (SHEET.farHogX + 1.3)) / 1.4, 2));
          f += belt * 0.60;
        } else {
          const wing = Math.pow(Math.abs(y) / SHEET.halfWidth, 2) * 0.36;
          const far = clamp((x - (SHEET.teeX - 1.0)) / 2.5, 0, 1) * 0.22;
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

    let ribbon = this.brushRibbons[this.brushRibbons.length - 1];
    const lastPt = ribbon && ribbon.points[ribbon.points.length - 1];
    const shouldStartNew =
      !ribbon ||
      ribbon.shotId !== this.shotAge ||
      !lastPt ||
      Math.hypot(x0 - lastPt.x, y0 - lastPt.y) > 0.65;

    if (shouldStartNew) {
      ribbon = {
        shotId: this.shotAge,
        team,
        points: [{ x: x0, y: y0, intensity: clamped, width: 0.36 + clamped * 0.16 }],
      };
      this.brushRibbons.push(ribbon);
      if (this.brushRibbons.length > 18) this.brushRibbons.shift();
    }

    ribbon.points.push({ x: x1, y: y1, intensity: clamped, width: 0.36 + clamped * 0.16 });
  }

  recordStoneGlide(stoneId, x0, y0, x1, y1, team, sweptIntensity) {
    const { idx } = this.worldToCell(x1, y1);
    this.wear[idx] = clamp(this.wear[idx] + 0.035, 0, 1);

    let ribbon = null;
    for (let i = this.glideRibbons.length - 1; i >= 0; i--) {
      const r = this.glideRibbons[i];
      if (r.shotId === this.shotAge && r.stoneId === stoneId) {
        ribbon = r;
        break;
      }
    }

    if (!ribbon) {
      ribbon = {
        shotId: this.shotAge,
        stoneId,
        team,
        points: [{ x: x0, y: y0, swept: sweptIntensity }],
      };
      this.glideRibbons.push(ribbon);
      if (this.glideRibbons.length > 20) this.glideRibbons.shift();
    }

    ribbon.points.push({ x: x1, y: y1, swept: sweptIntensity });
  }

  advanceBetweenShots() {
    this.shotAge += 1;
    for (let i = 0; i < this.polish.length; i++) {
      this.polish[i] *= 0.86;
      this.frost[i] = clamp(this.frost[i] + 0.012, 0.02, 0.94);
    }
  }
}
