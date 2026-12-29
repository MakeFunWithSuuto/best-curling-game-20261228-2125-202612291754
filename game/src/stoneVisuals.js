// Overhead Ailsa Craig granite stones, dual swept-vs-unswept trajectory preview,
// hit-and-roll deflection arrows, and high-contrast granite collision bursts.

import { SHEET, TEAM_RED, TEAM_INFO } from './rinkConfig.js';
import { drawSweepersCrew } from './sweeperVisuals.js';

export class StoneVisualsRenderer {
  constructor() {
    this.impactRings = [];
    this.impactSparks = [];
  }

  spawnImpactEffect(x, y, speed) {
    const strength = Math.min(1.6, Math.max(0.45, speed / 2.2));
    this.impactRings.push({
      x,
      y,
      radius: 0.10,
      maxRadius: 0.56 + strength * 0.62,
      life: 0.36,
      maxLife: 0.36,
      strength,
    });

    const sparkCount = Math.round(14 + strength * 18);
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.35;
      const spd = (0.9 + Math.random() * 2.5) * strength;
      this.impactSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 0.025 + Math.random() * 0.036,
        life: 0.26 + Math.random() * 0.28,
        maxLife: 0.54,
        kind: i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'ice' : 'slate',
      });
    }
  }

  updateEffects(dt) {
    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const r = this.impactRings[i];
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 0.10 + (r.maxRadius - 0.10) * (1 - Math.pow(1 - p, 3));
      if (r.life <= 0) this.impactRings.splice(i, 1);
    }

    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const s = this.impactSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.max(0, 1 - dt * 3.2);
      s.vy *= Math.max(0, 1 - dt * 3.2);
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

    // 1. Secondary "IF SWEPT" curve: clearly shows how hard sweeping straightens & extends the shot
    if (preview && preview.sweptPoints && preview.sweptPoints.length > 2 && !preview.firstHit) {
      ctx.beginPath();
      for (let i = 0; i < preview.sweptPoints.length; i++) {
        const pt = preview.sweptPoints[i];
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(14, 116, 174, 0.58)';
      ctx.lineWidth = Math.max(2.2, scale * 0.048);
      ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Swept carry range ring
      if (preview.sweptInPlay) {
        const sex = toScreenX(preview.sweptEndX);
        const sey = toScreenY(preview.sweptEndY);
        ctx.beginPath();
        ctx.arc(sex, sey, sr * 0.85, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(14, 116, 174, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Clean small label showing swept extension positioned cleanly below the ghost ring
        if (Math.hypot(preview.sweptEndX - preview.endX, preview.sweptEndY - preview.endY) > 0.55) {
          ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
          const tag = 'SWEPT LINE';
          const tw = ctx.measureText(tag).width + 10;
          const ly = sey + sr + 12;
          ctx.fillStyle = 'rgba(15, 42, 62, 0.90)';
          ctx.fillRect(sex - tw * 0.5, ly - 8, tw, 16);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sex - tw * 0.5, ly - 8, tw, 16);
          ctx.fillStyle = '#BAE6FD';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, sex, ly + 0.5);
        }
      }
    }

    // 2. Primary natural (unswept) curl curve + resting zone or hit-and-roll deflection vectors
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
      ctx.lineWidth = Math.max(3.8, scale * 0.088);
      ctx.setLineDash([9, 6]);
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = Math.max(2.2, scale * 0.048);
      ctx.setLineDash([9, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (preview.firstHit) {
        const hx = toScreenX(preview.firstHit.x);
        const hy = toScreenY(preview.firstHit.y);

        // Contact point ring
        ctx.beginPath();
        ctx.arc(hx, hy, sr * 0.78, 0, Math.PI * 2);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Shooter hit-and-roll post-contact path
        if (preview.rollPoints && preview.rollPoints.length > 1) {
          ctx.beginPath();
          for (let i = 0; i < preview.rollPoints.length; i++) {
            const p = preview.rollPoints[i];
            if (i === 0) ctx.moveTo(toScreenX(p.x), toScreenY(p.y));
            else ctx.lineTo(toScreenX(p.x), toScreenY(p.y));
          }
          ctx.strokeStyle = teamColor;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Struck target deflection path
        if (preview.targetPoints && preview.targetPoints.length > 1) {
          ctx.beginPath();
          for (let i = 0; i < preview.targetPoints.length; i++) {
            const p = preview.targetPoints[i];
            if (i === 0) ctx.moveTo(toScreenX(p.x), toScreenY(p.y));
            else ctx.lineTo(toScreenX(p.x), toScreenY(p.y));
          }
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      } else {
        // Natural resting zone ring
        const ex = toScreenX(preview.endX);
        const ey = toScreenY(preview.endY);
        ctx.beginPath();
        ctx.arc(ex, ey, sr, 0, Math.PI * 2);
        ctx.fillStyle = activeTeam === TEAM_RED ? 'rgba(216, 42, 42, 0.20)' : 'rgba(234, 166, 20, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = teamColor;
        ctx.stroke();
      }
    }

    // 3. Skip's broom target on the ice
    const bx = toScreenX(aimState.broomX);
    const by = toScreenY(aimState.broomY);
    const headLen = Math.max(14, scale * 0.42);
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

    // 4. Ready stone preview & spin-direction indicator at hack
    const hx = toScreenX(SHEET.hackX);
    const hy = toScreenY(aimState.hackY || 0);
    this.drawSingleStone(ctx, hx, hy, sr, activeTeam, aimState.turnDir > 0 ? 0.35 : -0.35, false, 0);

    const spinR = sr * 1.65;
    const isCw = aimState.turnDir > 0;
    ctx.strokeStyle = isCw ? '#0369A1' : '#B45309';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (isCw) {
      ctx.arc(hx, hy, spinR, -Math.PI * 0.65, Math.PI * 0.35, false);
    } else {
      ctx.arc(hx, hy, spinR, Math.PI * 0.65, -Math.PI * 0.35, true);
    }
    ctx.stroke();

    const tipAngle = isCw ? Math.PI * 0.35 : -Math.PI * 0.35;
    const ax = hx + Math.cos(tipAngle) * spinR;
    const ay = hy + Math.sin(tipAngle) * spinR;
    ctx.fillStyle = isCw ? '#0369A1' : '#B45309';
    ctx.beginPath();
    ctx.arc(ax, ay, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#0F2234';
    ctx.textAlign = 'center';
    ctx.fillText(isCw ? 'IN-TURN ↻' : 'OUT-TURN ↺', hx + 6, hy - spinR - 10);

    ctx.restore();
  }

  drawStones(ctx, view, stones, activeStoneId, houseResult) {
    const { scale, toScreenX, toScreenY } = view;
    const shotRockId = houseResult && houseResult.rankedStones.length > 0 ? houseResult.rankedStones[0].id : null;

    // Crisp velocity ribbons behind actively moving stones (highlights takeouts & rolls!)
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      if (!s.active || s.trail.length < 2) continue;
      const spd = Math.hypot(s.vx, s.vy);
      if (spd < 0.08 && s.id !== activeStoneId) continue;

      ctx.save();
      ctx.lineCap = 'round';
      const info = TEAM_INFO[s.team] || TEAM_INFO[TEAM_RED];
      const maxPts = Math.min(s.trail.length, spd > 2.2 ? 18 : 28);
      const startIdx = s.trail.length - maxPts;

      for (let t = Math.max(1, startIdx); t < s.trail.length; t++) {
        const p0 = s.trail[t - 1];
        const p1 = s.trail[t];
        const frac = (t - startIdx) / Math.max(1, maxPts);
        ctx.strokeStyle =
          spd > 2.0
            ? `rgba(255, 245, 200, ${(frac * 0.55).toFixed(3)})`
            : p1.swept > 0.15
            ? `rgba(186, 232, 252, ${(frac * 0.45).toFixed(3)})`
            : `rgba(255, 255, 255, ${(frac * 0.35).toFixed(3)})`;
        ctx.lineWidth = Math.max(2.5, scale * (0.11 + (spd > 2.0 ? 0.10 : 0.04)) * frac);
        ctx.beginPath();
        ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
        ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
        ctx.stroke();

        // Subtle team speed streak on fast takeout motion
        if (spd > 2.0 && t > s.trail.length - 8) {
          ctx.strokeStyle = info.glow;
          ctx.lineWidth = Math.max(2, scale * 0.14 * frac);
          ctx.beginPath();
          ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
          ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
          ctx.stroke();
        }
      }
      ctx.restore();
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

    // Shot-rock brass crown ring for #1 closest stone in house
    if (isShotRock) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = Math.max(2.4, r * 0.16);
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soft grounded contact shadow on ice
    ctx.beginPath();
    ctx.arc(r * 0.15, r * 0.21, r * 1.04, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 24, 40, 0.36)';
    ctx.fill();

    // Outer Ailsa Craig granite bevel
    const bodyGrad = ctx.createRadialGradient(-r * 0.30, -r * 0.32, r * 0.12, 0, 0, r);
    bodyGrad.addColorStop(0, '#A6B3BE');
    bodyGrad.addColorStop(0.62, '#5F6B76');
    bodyGrad.addColorStop(1, '#313942');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(1.3, r * 0.08);
    ctx.strokeStyle = '#182028';
    ctx.stroke();

    // Machined lighter granite striking band
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(232, 242, 248, 0.48)';
    ctx.lineWidth = Math.max(1.4, r * 0.13);
    ctx.stroke();

    // Team colored cap ring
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

    // Rotating gooseneck curling handle (unmistakably reads spin & team identity)
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.lineWidth = Math.max(3.2, r * 0.36);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, 1.6);
    ctx.lineTo(r * 0.48, 1.6);
    ctx.stroke();

    ctx.strokeStyle = info.highlight;
    ctx.lineWidth = Math.max(2.4, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-r * 0.40, 0);
    ctx.lineTo(r * 0.46, 0);
    ctx.stroke();

    // Brushed steel center bolt cap
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.0, r * 0.18), 0, Math.PI * 2);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Impact flash highlight when granite collides
    if (impactFlash > 0.05) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 200, ${(impactFlash * 0.58).toFixed(3)})`;
      ctx.fill();
    }

    ctx.restore();
  }

  drawSweepers(ctx, view, stone, allStones, sweepController) {
    drawSweepersCrew(ctx, view, stone, allStones, sweepController);
  }

  drawParticlesAndImpacts(ctx, view, sweepController) {
    const { scale, toScreenX, toScreenY } = view;
    ctx.save();

    // Swept frost chips spraying softly off the broom pad
    if (sweepController && sweepController.iceChips.length > 0) {
      for (let i = 0; i < sweepController.iceChips.length; i++) {
        const c = sweepController.iceChips[i];
        const alpha = Math.max(0, c.life / c.maxLife);
        ctx.fillStyle = `rgba(240, 250, 255, ${(alpha * 0.88).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(toScreenX(c.x), toScreenY(c.y), Math.max(1.5, c.size * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // High-contrast granite collision shockwave rings (dark edge + bright core so readable over white ice & crimson rings!)
    for (let i = 0; i < this.impactRings.length; i++) {
      const r = this.impactRings[i];
      const alpha = Math.max(0, r.life / r.maxLife);
      const sx = toScreenX(r.x);
      const sy = toScreenY(r.y);
      const radPx = r.radius * scale;

      // Dark outline for instant readability over bright ice
      ctx.strokeStyle = `rgba(18, 34, 48, ${(alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = Math.max(4, 5.5 * alpha + 1.5);
      ctx.beginPath();
      ctx.arc(sx, sy, radPx, 0, Math.PI * 2);
      ctx.stroke();

      // Bright brass-white shockwave core
      ctx.strokeStyle = `rgba(254, 240, 138, ${(alpha * 0.96).toFixed(3)})`;
      ctx.lineWidth = Math.max(2.2, 3.4 * alpha + 1);
      ctx.beginPath();
      ctx.arc(sx, sy, radPx, 0, Math.PI * 2);
      ctx.stroke();

      // Inner kinetic starburst lines
      if (alpha > 0.35) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8 + 0.25;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * radPx * 0.45, sy + Math.sin(ang) * radPx * 0.45);
          ctx.lineTo(sx + Math.cos(ang) * radPx * 0.92, sy + Math.sin(ang) * radPx * 0.92);
          ctx.stroke();
        }
      }
    }

    // Impact granite sparks & frost shards
    for (let i = 0; i < this.impactSparks.length; i++) {
      const s = this.impactSparks[i];
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle =
        s.kind === 'gold'
          ? `rgba(250, 204, 21, ${alpha.toFixed(3)})`
          : s.kind === 'slate'
          ? `rgba(30, 41, 59, ${(alpha * 0.72).toFixed(3)})`
          : `rgba(240, 250, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(toScreenX(s.x), toScreenY(s.y), Math.max(2.0, s.size * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
