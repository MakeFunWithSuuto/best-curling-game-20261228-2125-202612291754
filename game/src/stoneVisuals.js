// Overhead Ailsa Craig granite stones, dual swept-vs-unswept trajectory preview
// (showing sweeping bending around guards), cool ice-mist runner wake, and sharp collision bursts.

import { SHEET, TEAM_RED, TEAM_INFO } from './rinkConfig.js';
import { drawSweepersCrew } from './sweeperVisuals.js';

export class StoneVisualsRenderer {
  constructor() {
    this.impactRings = [];
    this.impactSparks = [];
  }

  spawnImpactEffect(x, y, speed) {
    const strength = Math.min(1.5, Math.max(0.45, speed / 2.2));
    this.impactRings.push({
      x,
      y,
      radius: 0.16,
      maxRadius: 0.58 + strength * 0.52,
      life: 0.34,
      maxLife: 0.34,
      strength,
    });

    const sparkCount = Math.round(12 + strength * 14);
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.30;
      const spd = (1.1 + Math.random() * 2.4) * strength;
      this.impactSparks.push({
        x: x + Math.cos(ang) * 0.12,
        y: y + Math.sin(ang) * 0.12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        len: 0.09 + Math.random() * 0.12,
        life: 0.24 + Math.random() * 0.24,
        maxLife: 0.48,
        kind: i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'ice' : 'slate',
      });
    }
  }

  updateEffects(dt) {
    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const r = this.impactRings[i];
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 0.16 + (r.maxRadius - 0.16) * (1 - Math.pow(1 - p, 3));
      if (r.life <= 0) this.impactRings.splice(i, 1);
    }

    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const s = this.impactSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.max(0, 1 - dt * 3.4);
      s.vy *= Math.max(0, 1 - dt * 3.4);
      s.life -= dt;
      if (s.life <= 0) this.impactSparks.splice(i, 1);
    }
  }

  drawAimAndPreview(ctx, view, aimState, preview, activeTeam) {
    if (!aimState) return;
    const { scale, toScreenX, toScreenY } = view;
    const teamColor = TEAM_INFO[activeTeam] ? TEAM_INFO[activeTeam].primary : '#D82A2A';
    const sr = SHEET.stoneRadius * scale;

    ctx.save();

    // 1. Secondary "SWEPT LINE" curve: ALWAYS drawn when available (even if unswept curve clips a guard!)
    // so players immediately see how hard sweeping bends the line straighter & carries further.
    if (preview && preview.sweptPoints && preview.sweptPoints.length > 2) {
      ctx.beginPath();
      for (let i = 0; i < preview.sweptPoints.length; i++) {
        const pt = preview.sweptPoints[i];
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(12, 108, 168, 0.72)';
      ctx.lineWidth = Math.max(2.6, scale * 0.046);
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (preview.sweptInPlay) {
        const sex = toScreenX(preview.sweptEndX);
        const sey = toScreenY(preview.sweptEndY);
        ctx.beginPath();
        ctx.arc(sex, sey, sr * 0.92, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(14, 116, 174, 0.16)';
        ctx.fill();
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        if (Math.hypot(preview.sweptEndX - preview.endX, preview.sweptEndY - preview.endY) > 0.45) {
          ctx.font = '800 11px "Trebuchet MS", sans-serif';
          const tag = 'IF SWEPT';
          const tw = ctx.measureText(tag).width + 14;
          const ly = sey > toScreenY(0.6) ? sey + sr + 14 : sey - sr - 14;
          ctx.fillStyle = 'rgba(12, 36, 54, 0.94)';
          ctx.fillRect(sex - tw * 0.5, ly - 9.5, tw, 19);
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(sex - tw * 0.5, ly - 9.5, tw, 19);
          ctx.fillStyle = '#E0F2FE';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, sex, ly + 0.5);
        }
      }
    }

    // 2. Primary natural (unswept) curl curve + resting ring or concise contact vectors
    if (preview && preview.points.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < preview.points.length; i++) {
        const pt = preview.points[i];
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(16, 36, 58, 0.28)';
      ctx.lineWidth = Math.max(4.2, scale * 0.082);
      ctx.setLineDash([9, 6]);
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = Math.max(2.5, scale * 0.046);
      ctx.setLineDash([9, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (preview.firstHit) {
        const hx = toScreenX(preview.firstHit.x);
        const hy = toScreenY(preview.firstHit.y);

        ctx.beginPath();
        ctx.arc(hx, hy, sr * 0.78, 0, Math.PI * 2);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        const drawShortVec = (pts, color, dashed) => {
          if (!pts || pts.length < 2) return;
          const cap = Math.min(pts.length, 4);
          ctx.beginPath();
          for (let i = 0; i < cap; i++) {
            const sx = toScreenX(pts[i].x);
            const sy = toScreenY(pts[i].y);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          if (dashed) ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        };
        drawShortVec(preview.rollPoints, teamColor, true);
        drawShortVec(preview.targetPoints, '#FACC15', false);
      } else {
        const ex = toScreenX(preview.endX);
        const ey = toScreenY(preview.endY);
        ctx.beginPath();
        ctx.arc(ex, ey, sr, 0, Math.PI * 2);
        ctx.fillStyle = activeTeam === TEAM_RED ? 'rgba(216, 42, 42, 0.20)' : 'rgba(234, 166, 20, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = teamColor;
        ctx.stroke();

        if (preview.sweptInPlay && Math.hypot(preview.sweptEndX - preview.endX, preview.sweptEndY - preview.endY) > 0.55) {
          ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
          const nTag = 'UNSWEPT';
          const tw = ctx.measureText(nTag).width + 12;
          const ny = ey + sr + 14;
          ctx.fillStyle = 'rgba(42, 16, 16, 0.90)';
          ctx.fillRect(ex - tw * 0.5, ny - 9, tw, 18);
          ctx.strokeStyle = teamColor;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(ex - tw * 0.5, ny - 9, tw, 18);
          ctx.fillStyle = '#FECACA';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nTag, ex, ny + 0.5);
        }
      }
    }

    // 3. Skip's broom target marker on ice
    const bx = toScreenX(aimState.broomX);
    const by = toScreenY(aimState.broomY);
    const headLen = Math.max(15, scale * 0.40);
    ctx.strokeStyle = '#141E26';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by - headLen * 0.5);
    ctx.lineTo(bx, by + headLen * 0.5);
    ctx.stroke();

    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx, by - headLen * 0.45);
    ctx.lineTo(bx, by + headLen * 0.45);
    ctx.stroke();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + headLen * 0.95, by - headLen * 0.55);
    ctx.stroke();

    // 4. Ready granite stone & curl-spin indicator at hack (or compact inset if zoomed into House!)
    const hx = toScreenX(SHEET.hackX);
    const hy = toScreenY(aimState.hackY || 0);
    const isCw = aimState.turnDir > 0;

    if (hx >= 24) {
      this.drawSingleStone(ctx, hx, hy, sr, activeTeam, isCw ? 0.35 : -0.35, false, 0);

      const spinR = sr * 1.58;
      ctx.strokeStyle = isCw ? '#0369A1' : '#B45309';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      if (isCw) {
        ctx.arc(hx, hy, spinR, -Math.PI * 0.65, Math.PI * 0.35, false);
      } else {
        ctx.arc(hx, hy, spinR, Math.PI * 0.65, -Math.PI * 0.35, true);
      }
      ctx.stroke();

      const tipAngle = isCw ? Math.PI * 0.35 : -Math.PI * 0.35;
      ctx.fillStyle = isCw ? '#0369A1' : '#B45309';
      ctx.beginPath();
      ctx.arc(hx + Math.cos(tipAngle) * spinR, hy + Math.sin(tipAngle) * spinR, 4.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#0F2234';
      ctx.textAlign = 'center';
      ctx.fillText(isCw ? 'IN-TURN ↻' : 'OUT-TURN ↺', hx + 12, hy - spinR - 12);
    } else {
      // Compact turn/hack stance inset when aiming in CAM: HOUSE
      const ix = 18;
      const iy = view.sheetTop + 18;
      ctx.fillStyle = 'rgba(16, 33, 27, 0.92)';
      ctx.fillRect(ix, iy, 136, 46);
      ctx.strokeStyle = '#D4A13E';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(ix, iy, 136, 46);
      this.drawSingleStone(ctx, ix + 24, iy + 23, 13, activeTeam, isCw ? 0.4 : -0.4, false, 0);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isCw ? 'IN-TURN ↻' : 'OUT-TURN ↺', ix + 46, iy + 16);
      const hackLbl = aimState.hackY < -0.05 ? 'LEFT HACK' : aimState.hackY > 0.05 ? 'RIGHT HACK' : 'CENTER HACK';
      ctx.fillStyle = '#B8D4CA';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.fillText(hackLbl, ix + 46, iy + 32);
    }

    ctx.restore();
  }

  // Draw stones & a cool, subtle frosted ice-mist wake behind moving stones (no warm rocket tail!)
  drawStones(ctx, view, stones, activeStoneId, houseResult, isSliding = false) {
    const { scale, toScreenX, toScreenY } = view;
    const shotRockId = houseResult && houseResult.rankedStones.length > 0 ? houseResult.rankedStones[0].id : null;

    if (isSliding) {
      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        if (!s.active || s.trail.length < 2) continue;
        const spd = Math.hypot(s.vx, s.vy);
        if (spd < 0.25) continue;

        const maxPts = Math.min(s.trail.length, spd > 2.2 ? 15 : 22);
        const startIdx = s.trail.length - maxPts;
        const pFirst = s.trail[startIdx];
        const x0 = toScreenX(pFirst.x);
        const y0 = toScreenY(pFirst.y);
        const x1 = toScreenX(s.x);
        const y1 = toScreenY(s.y);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let t = startIdx + 1; t < s.trail.length; t++) {
          ctx.lineTo(toScreenX(s.trail[t].x), toScreenY(s.trail[t].y));
        }
        ctx.lineTo(x1, y1);

        // Cool frosted glacier-mist wake (matches real curling ice physics rather than warm exhaust)
        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, 'rgba(220, 240, 252, 0)');
        grad.addColorStop(0.6, spd > 2.0 ? 'rgba(186, 224, 246, 0.34)' : 'rgba(204, 232, 248, 0.22)');
        grad.addColorStop(1, spd > 2.0 ? 'rgba(248, 253, 255, 0.56)' : 'rgba(244, 251, 255, 0.38)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(4, scale * (spd > 2.0 ? 0.19 : 0.12));
        ctx.stroke();
        ctx.restore();
      }
    }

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

    if (isShotRock) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = Math.max(2.6, r * 0.16);
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(r * 0.14, r * 0.20, r * 1.04, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 24, 40, 0.36)';
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-r * 0.30, -r * 0.32, r * 0.12, 0, 0, r);
    bodyGrad.addColorStop(0, '#AAB6C2');
    bodyGrad.addColorStop(0.62, '#5F6B76');
    bodyGrad.addColorStop(1, '#303841');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, r * 0.08);
    ctx.strokeStyle = '#161E26';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(235, 244, 250, 0.50)';
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.stroke();

    const capGrad = ctx.createRadialGradient(-r * 0.24, -r * 0.24, r * 0.06, 0, 0, r * 0.67);
    capGrad.addColorStop(0, info.highlight);
    capGrad.addColorStop(0.62, info.primary);
    capGrad.addColorStop(1, info.dark);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.stroke();

    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.lineWidth = Math.max(3.4, r * 0.36);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, 1.7);
    ctx.lineTo(r * 0.48, 1.7);
    ctx.stroke();

    ctx.strokeStyle = info.highlight;
    ctx.lineWidth = Math.max(2.6, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-r * 0.40, 0);
    ctx.lineTo(r * 0.46, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.1, r * 0.18), 0, Math.PI * 2);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    if (impactFlash > 0.08) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.07, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${(impactFlash * 0.90).toFixed(3)})`;
      ctx.lineWidth = Math.max(2.4, r * 0.16);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawSweepers(ctx, view, stone, allStones, sweepController) {
    drawSweepersCrew(ctx, view, stone, allStones, sweepController);
  }

  drawParticlesAndImpacts(ctx, view, sweepController) {
    const { scale, toScreenX, toScreenY } = view;
    ctx.save();

    if (sweepController && sweepController.iceChips.length > 0) {
      for (let i = 0; i < sweepController.iceChips.length; i++) {
        const c = sweepController.iceChips[i];
        const alpha = Math.max(0, c.life / c.maxLife);
        ctx.fillStyle = `rgba(240, 250, 255, ${(alpha * 0.82).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(toScreenX(c.x), toScreenY(c.y), Math.max(1.4, c.size * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < this.impactRings.length; i++) {
      const r = this.impactRings[i];
      const alpha = Math.max(0, r.life / r.maxLife);
      const sx = toScreenX(r.x);
      const sy = toScreenY(r.y);
      const radPx = r.radius * scale;

      ctx.strokeStyle = `rgba(18, 34, 48, ${(alpha * 0.52).toFixed(3)})`;
      ctx.lineWidth = Math.max(3.6, 5.0 * alpha + 1.2);
      ctx.beginPath();
      ctx.arc(sx, sy, radPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(254, 240, 138, ${(alpha * 0.96).toFixed(3)})`;
      ctx.lineWidth = Math.max(2.0, 3.0 * alpha + 0.8);
      ctx.beginPath();
      ctx.arc(sx, sy, radPx, 0, Math.PI * 2);
      ctx.stroke();

      if (alpha > 0.30) {
        ctx.strokeStyle = `rgba(255, 250, 210, ${(alpha * 0.90).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8 + 0.3;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * radPx * 0.72, sy + Math.sin(ang) * radPx * 0.72);
          ctx.lineTo(sx + Math.cos(ang) * radPx * 1.12, sy + Math.sin(ang) * radPx * 1.12);
          ctx.stroke();
        }
      }
    }

    ctx.lineCap = 'round';
    for (let i = 0; i < this.impactSparks.length; i++) {
      const s = this.impactSparks[i];
      const alpha = Math.max(0, s.life / s.maxLife);
      const sx = toScreenX(s.x);
      const sy = toScreenY(s.y);
      const spd = Math.hypot(s.vx, s.vy) || 1;
      const tailX = sx - (s.vx / spd) * s.len * scale;
      const tailY = sy - (s.vy / spd) * s.len * scale;

      ctx.strokeStyle =
        s.kind === 'gold'
          ? `rgba(250, 204, 21, ${alpha.toFixed(3)})`
          : s.kind === 'slate'
          ? `rgba(30, 41, 59, ${(alpha * 0.72).toFixed(3)})`
          : `rgba(240, 250, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = s.kind === 'gold' ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.restore();
  }
}
