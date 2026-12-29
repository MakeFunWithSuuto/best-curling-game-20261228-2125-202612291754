// Real-time two-sweeper mechanics:
// - Players scrub with mouse motion, Space taps, or A/D keys to generate ice heat
// - Sweeping polishes the Living Pebble Map, leaving visible glossy brush trails
// - Directional sweep (top/bottom sweeper) subtly holds the line or carves curl
// - Authentic skip calls ("HARD!", "HURRY!", "LINE!", "WHOA!")

import { SHEET } from './rinkConfig.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class SweepingController {
  constructor() {
    this.reset();
  }

  reset() {
    this.targetStoneId = null;
    this.intensity = 0; // 0..1 active sweeping power
    this.heat = 0; // 0..1 ice film warmth
    this.stamina = 1.0; // 0..1 sweeper endurance
    this.lateralBias = 0; // -1..+1 (top vs bottom sweeper emphasis)
    this.strokePhase = 0;
    this.scrubEnergy = 0;
    this.callText = '';
    this.callTimer = 0;
    this.lastBrushX = null;
    this.lastBrushY = null;
    this.iceChips = [];
  }

  attachStone(stoneId) {
    this.targetStoneId = stoneId;
    this.intensity = 0;
    this.heat = 0;
    this.stamina = 1.0;
    this.lateralBias = 0;
    this.scrubEnergy = 0;
    this.lastBrushX = null;
    this.lastBrushY = null;
    this.callText = '';
    this.callTimer = 0;
  }

  // Triggered by player scrubbing mouse, tapping Space, or AI skip calling sweep
  addScrubImpulse(amount, bias = 0) {
    if (this.stamina <= 0.04) return;
    this.scrubEnergy = clamp(this.scrubEnergy + amount, 0, 1.35);
    this.lateralBias = clamp(this.lateralBias * 0.65 + bias * 0.35, -1, 1);
  }

  setCall(text, duration = 0.85) {
    if (this.callText !== text || this.callTimer < 0.25) {
      this.callText = text;
      this.callTimer = duration;
    }
  }

  update(dt, stone, pebbleMap, holdSweepKey, biasInput) {
    // Update flying frost chips
    for (let i = this.iceChips.length - 1; i >= 0; i--) {
      const c = this.iceChips[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      if (c.life <= 0) this.iceChips.splice(i, 1);
    }

    if (this.callTimer > 0) {
      this.callTimer = Math.max(0, this.callTimer - dt);
      if (this.callTimer === 0) this.callText = '';
    }

    if (!stone || !stone.active) {
      this.intensity *= Math.max(0, 1 - dt * 8);
      this.heat *= Math.max(0, 1 - dt * 3);
      return false;
    }

    const spd = Math.hypot(stone.vx, stone.vy);
    const canSweep = spd > 0.08 && stone.x > SHEET.hackX + 1.2 && stone.x < SHEET.backLineX - 0.1;

    if (canSweep && holdSweepKey && this.stamina > 0.05) {
      this.scrubEnergy = clamp(this.scrubEnergy + dt * 2.6, 0, 1.15);
      if (biasInput !== 0) {
        this.lateralBias = clamp(this.lateralBias * 0.8 + biasInput * 0.2, -1, 1);
      }
    }

    this.scrubEnergy = Math.max(0, this.scrubEnergy - dt * 1.9);

    if (canSweep && this.scrubEnergy > 0.06 && this.stamina > 0.03) {
      const targetIntensity = clamp(this.scrubEnergy, 0, 1);
      this.intensity += (targetIntensity - this.intensity) * Math.min(1, dt * 14);
      this.heat = clamp(this.heat + this.intensity * dt * 1.5, 0, 1);
      this.stamina = clamp(this.stamina - this.intensity * dt * 0.22, 0, 1);
      this.strokePhase += dt * (14 + this.intensity * 16);

      if (this.intensity > 0.65) {
        this.setCall(Math.abs(this.lateralBias) > 0.35 ? 'LINE! HARD!' : 'HURRY HARD!', 0.65);
      } else if (this.intensity > 0.22) {
        this.setCall('CLEAN IT!', 0.55);
      }

      // Centerline of the polished broom path directly ahead of the gliding stone
      const ux = stone.vx / spd;
      const uy = stone.vy / spd;
      const sweepAhead = 0.44;
      const laneX = stone.x + ux * sweepAhead;
      const laneY = stone.y + uy * sweepAhead;
      const osc = Math.sin(this.strokePhase) * 0.18;
      const bx = laneX - uy * osc;
      const by = laneY + ux * osc;

      if (this.lastBrushX !== null && Math.hypot(laneX - this.lastBrushX, laneY - this.lastBrushY) > 0.11) {
        if (pebbleMap) {
          pebbleMap.applyBrushStroke(this.lastBrushX, this.lastBrushY, laneX, laneY, this.intensity, stone.team);
        }
        this.lastBrushX = laneX;
        this.lastBrushY = laneY;
      } else if (this.lastBrushX === null) {
        this.lastBrushX = laneX;
        this.lastBrushY = laneY;
      }

      // Emit crisp frost spray particles
      if (Math.random() < this.intensity * 0.92 && this.iceChips.length < 70) {
        const side = Math.cos(this.strokePhase) >= 0 ? 1 : -1;
        this.iceChips.push({
          x: bx,
          y: by,
          vx: -ux * (0.4 + Math.random() * 0.7) + (-uy * side) * (0.4 + Math.random() * 0.8),
          vy: -uy * (0.4 + Math.random() * 0.7) + (ux * side) * (0.4 + Math.random() * 0.8),
          size: 0.018 + Math.random() * 0.025,
          life: 0.22 + Math.random() * 0.26,
          maxLife: 0.48,
        });
      }

      return true;
    } else {
      if (this.intensity > 0.28 && canSweep) {
        this.setCall('WHOA — OFF!', 0.55);
      }
      this.intensity *= Math.max(0, 1 - dt * 10);
      this.heat *= Math.max(0, 1 - dt * 1.4);
      this.stamina = clamp(this.stamina + dt * 0.14, 0, 1);
      this.lastBrushX = null;
      this.lastBrushY = null;
      return false;
    }
  }
}
