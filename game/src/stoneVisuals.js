// Overhead granite stones, animated two-sweeper crew, skip's broom target,
// physics-matched curl trajectory preview, and crisp granite collision effects.

import { SHEET, TEAM_RED, TEAM_INFO } from './rinkConfig.js';

export class StoneVisualsRenderer {
  constructor() {
    this.impactRings = [];
    this.impactSparks = [];
  }

  spawnImpactEffect(x, y, speed) {
    const strength = Math.min(1.5, Math.max(0.35, speed / 2.6));
    this.impactRings.push({
      x,
      y,
      radius: 0.08,
      maxRadius: 0.45 + strength * 0.55,
      life: 0.34,
      maxLife: 0.34,
      strength,
    });

    const sparkCount = Math.round(10 + strength * 14);
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.4;
      const spd = (0.7 + Math.random() * 2.1) * strength;
      this.impactSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 0.02 + Math.random() * 0.032,
        life: 0.24 + Math.random() * 0.24,
        maxLife: 0.48,
        bright: i % 3 === 0,
      });
    }
  }

  updateEffects(dt) {
    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const r = this.impactRings[i];
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 0.08 + (r.maxRadius - 0.08) * (1 - Math.pow(1 - p, 3));
      if (r.life <= 0) this.impactRings.splice(i, 1);
    }

    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const s = this.impactSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.max(0, 1 - dt * 3.5);
      s.vy *= Math.max(0, 1 - dt * 3.5);
      s.life -= dt;
      if (s.life <= 0) this.impactSparks.splice(i, 1);
    }
  }

  drawAimAndPreview(ctx, view, aimState, preview, activeTeam) {
    if (!aimState) return;
    const { scale, toScreenX, toScreenY } = view;
    const teamColor = TEAM_INFO[activeTeam] ? TEAM_INFO[activeTeam].primary : '#D92B2B';

    ctx.save();
    // 1. Physics-matched curved path preview
    if (preview && preview.points.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < preview.points.length; i++) {
        const pt = preview.points[i];
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(20, 44, 72, 0.30)';
      ctx.lineWidth = Math.max(3, scale * 0.09);
      ctx.setLineDash([8, 6]);
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = Math.max(1.8, scale * 0.045);
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Projected resting stone ghost ring (exact physics landing)
      const ex = toScreenX(preview.endX);
      const ey = toScreenY(preview.endY);
      const sr = SHEET.stoneRadius * scale;
      ctx.beginPath();
      ctx.arc(ex, ey, sr, 0, Math.PI * 2);
      ctx.fillStyle = activeTeam === TEAM_RED ? 'rgba(217, 43, 43, 0.22)' : 'rgba(239, 169, 21, 0.24)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = teamColor;
      ctx.stroke();

      if (preview.firstHit) {
        const hx = toScreenX(preview.firstHit.x);
        const hy = toScreenY(preview.firstHit.y);
        ctx.beginPath();
        ctx.arc(hx, hy, sr * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }

    // 2. Skip's broom target marker on the ice
    const bx = toScreenX(aimState.broomX);
    const by = toScreenY(aimState.broomY);
    const headLen = Math.max(12, scale * 0.38);
    ctx.strokeStyle = '#18242E';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by - headLen * 0.5);
    ctx.lineTo(bx, by + headLen * 0.5);
    ctx.stroke();

    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, by - headLen * 0.45);
    ctx.lineTo(bx, by + headLen * 0.45);
    ctx.stroke();

    // Handle extending from skip's broom
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + headLen * 0.9, by - headLen * 0.55);
    ctx.stroke();

    // 3. Spin direction arc around ready stone at hack
    const hx = toScreenX(SHEET.hackX);
    const hy = toScreenY(aimState.hackY || 0);
    const r = SHEET.stoneRadius * scale * 1.75;
    const isCw = aimState.turnDir > 0;
    ctx.strokeStyle = isCw ? '#0284C7' : '#D97706';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (isCw) {
      ctx.arc(hx, hy, r, -Math.PI * 0.65, Math.PI * 0.35, false);
    } else {
      ctx.arc(hx, hy, r, Math.PI * 0.65, -Math.PI * 0.35, true);
    }
    ctx.stroke();

    // Arrowhead for spin direction
    const tipAngle = isCw ? Math.PI * 0.35 : -Math.PI * 0.35;
    const ax = hx + Math.cos(tipAngle) * r;
    const ay = hy + Math.sin(tipAngle) * r;
    ctx.fillStyle = isCw ? '#0284C7' : '#D97706';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Label curl direction cleanly beside the hack
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#12263A';
    ctx.textAlign = 'center';
    ctx.fillText(isCw ? 'IN-TURN ↻' : 'OUT-TURN ↺', hx, hy - r - 8);

    ctx.restore();
  }

  drawStones(ctx, view, stones, activeStoneId, houseResult) {
    const { scale, toScreenX, toScreenY } = view;
    const shotRockId = houseResult && houseResult.rankedStones.length > 0 ? houseResult.rankedStones[0].id : null;

    // Draw live motion ribbons behind moving stones first
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      if (!s.active || s.trail.length < 2) continue;
      const spd = Math.hypot(s.vx, s.vy);
      if (spd < 0.04 && s.id !== activeStoneId) continue;

      ctx.save();
      ctx.lineCap = 'round';
      for (let t = 1; t < s.trail.length; t++) {
        const p0 = s.trail[t - 1];
        const p1 = s.trail[t];
        const frac = t / s.trail.length;
        ctx.strokeStyle =
          p1.swept > 0.15
            ? `rgba(56, 189, 248, ${(frac * 0.55).toFixed(3)})`
            : `rgba(255, 255, 255, ${(frac * 0.42).toFixed(3)})`;
        ctx.lineWidth = Math.max(2, scale * (0.09 + p1.swept * 0.12) * frac);
        ctx.beginPath();
        ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
        ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw each granite stone
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      if (!s.active) continue;
      this.drawSingleStone(
        ctx,
        toScreenX(s.x),
        toScreenY(s.y),
        s.radius * scale,
        s.team,
        s.angle,
        s.id === shotRockId,
        s.impactFlash
      );
    }
  }

  drawSingleStone(ctx, sx, sy, r, team, angle, isShotRock = false, impactFlash = 0) {
    const info = TEAM_INFO[team] || TEAM_INFO[TEAM_RED];

    ctx.save();
    ctx.translate(sx, sy);

    // Subtle shot-rock brass crown halo for #1 closest stone
    if (isShotRock) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Grounded shadow on pebbled ice
    ctx.beginPath();
    ctx.arc(r * 0.16, r * 0.22, r * 1.03, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 26, 42, 0.34)';
    ctx.fill();

    // Outer granite body (Ailsa Craig speckled grey)
    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    bodyGrad.addColorStop(0, '#99A5B0');
    bodyGrad.addColorStop(0.68, '#5C6670');
    bodyGrad.addColorStop(1, '#363E46');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#1E252C';
    ctx.stroke();

    // Polished lighter striking band
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(225, 236, 244, 0.42)';
    ctx.lineWidth = Math.max(1.2, r * 0.13);
    ctx.stroke();

    // Team-colored cap ring
    const capGrad = ctx.createRadialGradient(-r * 0.22, -r * 0.22, r * 0.05, 0, 0, r * 0.66);
    capGrad.addColorStop(0, info.highlight);
    capGrad.addColorStop(0.65, info.primary);
    capGrad.addColorStop(1, info.dark);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.stroke();

    // Rotating gooseneck handle (clearly shows clockwise/counter-clockwise spin!)
    ctx.rotate(angle);
    // Handle stem & grip bar
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = Math.max(2.6, r * 0.34);
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, 1.2);
    ctx.lineTo(r * 0.46, 1.2);
    ctx.stroke();

    ctx.strokeStyle = info.highlight;
    ctx.lineWidth = Math.max(2.0, r * 0.26);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, 0);
    ctx.lineTo(r * 0.44, 0);
    ctx.stroke();

    // Center bolt cap
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.6, r * 0.16), 0, Math.PI * 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();

    // Impact flash highlight when granite hits granite
    if (impactFlash > 0.05) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 210, ${(impactFlash * 0.55).toFixed(3)})`;
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw two animated top-down sweepers gliding beside the active stone
  drawSweepers(ctx, view, stone, sweepController) {
    if (!stone || !stone.active || !sweepController) return;
    const spd = Math.hypot(stone.vx, stone.vy);
    if (spd < 0.09 || stone.x < SHEET.hackX + 1.0) return;

    const { scale, toScreenX, toScreenY } = view;
    const ux = stone.vx / spd;
    const uy = stone.vy / spd;
    const px = -uy;
    const py = ux;

    const active = sweepController.intensity > 0.08;
    const phase = sweepController.strokePhase;
    const osc = active ? Math.sin(phase) * 0.19 : 0;
    const broomWx = stone.x + ux * 0.44 + px * osc;
    const broomWy = stone.y + uy * 0.44 + py * osc;

    const info = TEAM_INFO[stone.team] || TEAM_INFO[TEAM_RED];
    const sides = [-1, 1];

    ctx.save();
    for (let i = 0; i < sides.length; i++) {
      const side = sides[i];
      const lateralDist = active ? 0.58 : 0.72;
      const stagger = side === -1 ? 0.34 : 0.62;
      const wx = stone.x + ux * stagger + px * side * lateralDist;
      const wy = stone.y + uy * stagger + py * side * lateralDist;
      const sx = toScreenX(wx);
      const sy = toScreenY(wy);
      const bx = toScreenX(broomWx + (side === -1 ? -ux * 0.06 : ux * 0.06));
      const by = toScreenY(broomWy);

      // Sweeper broom handle from hands to ice contact point
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(2.2, scale * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Broom pad on the ice
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.atan2(uy, ux) + Math.PI * 0.5);
      const padW = Math.max(8, scale * 0.25);
      const padH = Math.max(3.5, scale * 0.09);
      ctx.fillStyle = active ? '#F59E0B' : '#475569';
      ctx.fillRect(-padW * 0.5, -padH * 0.5, padW, padH);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.strokeRect(-padW * 0.5, -padH * 0.5, padW, padH);
      ctx.restore();

      // Top-down sweeper shoulders & head
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(by - sy, bx - sx));

      // Shadow
      ctx.fillStyle = 'rgba(12, 24, 38, 0.28)';
      ctx.beginPath();
      ctx.ellipse(2, 3, scale * 0.16, scale * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Team jacket shoulders
      ctx.fillStyle = info.primary;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 0.15, scale * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Knit toque / head
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(scale * 0.04, 0, Math.max(4, scale * 0.115), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = info.dark;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Active sweeping glow & callout bubble ("HURRY HARD!" / "WHOA!")
    if (active) {
      const gx = toScreenX(broomWx);
      const gy = toScreenY(broomWy);
      const gr = Math.max(10, scale * (0.28 + sweepController.intensity * 0.22));
      const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sweepController.callText) {
      const cx = toScreenX(stone.x + 0.5);
      const cy = toScreenY(stone.y) - Math.max(30, scale * 1.05);
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(sweepController.callText).width + 18;
      ctx.fillStyle = 'rgba(20, 38, 32, 0.92)';
      ctx.fillRect(cx - tw * 0.5, cy - 11, tw, 22);
      ctx.strokeStyle = '#D9A441';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - tw * 0.5, cy - 11, tw, 22);
      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sweepController.callText, cx, cy);
    }

    ctx.restore();
  }

  drawParticlesAndImpacts(ctx, view, sweepController) {
    const { scale, toScreenX, toScreenY } = view;
    ctx.save();

    // Flying frost chips from sweeping
    if (sweepController && sweepController.iceChips.length > 0) {
      for (let i = 0; i < sweepController.iceChips.length; i++) {
        const c = sweepController.iceChips[i];
        const alpha = Math.max(0, c.life / c.maxLife);
        ctx.fillStyle = `rgba(235, 250, 255, ${(alpha * 0.92).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(toScreenX(c.x), toScreenY(c.y), Math.max(1.5, c.size * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Granite collision shockwave rings
    for (let i = 0; i < this.impactRings.length; i++) {
      const r = this.impactRings[i];
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = `rgba(255, 245, 190, ${(alpha * 0.95).toFixed(3)})`;
      ctx.lineWidth = Math.max(2, (3.5 * alpha + 1));
      ctx.beginPath();
      ctx.arc(toScreenX(r.x), toScreenY(r.y), r.radius * scale, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.65).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 2 * alpha);
      ctx.beginPath();
      ctx.arc(toScreenX(r.x), toScreenY(r.y), r.radius * scale * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Impact mineral & ice sparks
    for (let i = 0; i < this.impactSparks.length; i++) {
      const s = this.impactSparks[i];
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.bright
        ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
        : `rgba(224, 247, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(toScreenX(s.x), toScreenY(s.y), Math.max(1.6, s.size * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
