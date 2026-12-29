// Layered overhead curling sweepers with athletic silhouettes, striding slider boots,
// tapered carbon brooms, active ice-melt glow, skip callouts, and stone collision avoidance.

import { SHEET, TEAM_RED, TEAM_INFO } from './rinkConfig.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Compute safe world position for a sweeper so they never clip onto stationary stones.
function findSafeSweeperPosition(stone, allStones, ux, uy, px, py, side, baseLateral, stagger) {
  const candidates = [
    { lat: baseLateral, stag: stagger },
    { lat: baseLateral + 0.24, stag: stagger },
    { lat: baseLateral + 0.16, stag: stagger - 0.34 },
    { lat: baseLateral + 0.38, stag: stagger - 0.42 },
  ];

  const minClearance = SHEET.stoneRadius + 0.36;

  for (let c = 0; c < candidates.length; c++) {
    const wx = stone.x + ux * candidates[c].stag + px * side * candidates[c].lat;
    const wy = stone.y + uy * candidates[c].stag + py * side * candidates[c].lat;

    // Keep sweepers inside the ice sheet margin
    if (Math.abs(wy) > SHEET.halfWidth - 0.22 || wx > SHEET.backLineX - 0.25) continue;

    let blocked = false;
    for (let i = 0; i < allStones.length; i++) {
      const other = allStones[i];
      if (!other.active || other.id === stone.id) continue;
      if (Math.hypot(other.x - wx, other.y - wy) < minClearance) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      return { wx, wy, visible: true };
    }
  }

  return { wx: 0, wy: 0, visible: false };
}

export function drawSweepersCrew(ctx, view, stone, allStones, sweepController) {
  if (!stone || !stone.active || !sweepController) return;
  if (stone.touchedOther) return; // Sweepers peel off cleanly upon stone-on-stone impact
  const spd = Math.hypot(stone.vx, stone.vy);
  if (spd < 0.09 || stone.x < SHEET.hackX + 1.1) return;

  const { scale, toScreenX, toScreenY } = view;
  const ux = stone.vx / spd;
  const uy = stone.vy / spd;
  const px = -uy;
  const py = ux;

  const active = sweepController.intensity > 0.08;
  const phase = sweepController.strokePhase;
  const osc = active ? Math.sin(phase) * 0.22 : 0;

  // Check if another stone is directly ahead in the broom contact area
  let broomAhead = 0.50;
  for (let i = 0; i < allStones.length; i++) {
    const other = allStones[i];
    if (!other.active || other.id === stone.id) continue;
    const dAhead = Math.hypot(other.x - (stone.x + ux * 0.5), other.y - (stone.y + uy * 0.5));
    if (dAhead < SHEET.stoneRadius * 2.2) {
      broomAhead = 0.34;
      break;
    }
  }

  const broomWx = stone.x + ux * broomAhead + px * osc;
  const broomWy = stone.y + uy * broomAhead + py * osc;
  const info = TEAM_INFO[stone.team] || TEAM_INFO[TEAM_RED];
  const sides = [-1, 1];

  ctx.save();

  // Soft wet-melt pressure sheen right beneath the scrubbing broom pads
  if (active) {
    const gx = toScreenX(broomWx);
    const gy = toScreenY(broomWy);
    const gr = Math.max(12, scale * (0.30 + sweepController.intensity * 0.22));
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
    glow.addColorStop(0.55, 'rgba(186, 232, 252, 0.34)');
    glow.addColorStop(1, 'rgba(186, 232, 252, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  let anySweeperDrawn = false;

  for (let i = 0; i < sides.length; i++) {
    const side = sides[i];
    const baseLateral = active ? 0.66 : 0.80;
    const stagger = side === -1 ? 0.22 : 0.56;
    const pos = findSafeSweeperPosition(stone, allStones, ux, uy, px, py, side, baseLateral, stagger);
    if (!pos.visible) continue;
    anySweeperDrawn = true;

    const sx = toScreenX(pos.wx);
    const sy = toScreenY(pos.wy);
    const bx = toScreenX(broomWx + (side === -1 ? -ux * 0.08 : ux * 0.08));
    const by = toScreenY(broomWy + (side === -1 ? -uy * 0.04 : uy * 0.04));
    const aimAngle = Math.atan2(by - sy, bx - sx);
    const stride = active ? Math.sin(phase * 0.45 + i * Math.PI) * 0.08 : 0;

    // 1. Striding curling boots (slider foot + gripper foot) beneath body
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(uy, ux));

    // Grounded soft shadow on ice
    ctx.fillStyle = 'rgba(12, 28, 44, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 4, scale * 0.22, scale * 0.31, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trailing gripper boot
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse((-0.14 - stride) * scale, side * 0.07 * scale, scale * 0.11, scale * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    // Leading Teflon slider boot (pale ice-white sole trim)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse((0.13 + stride) * scale, -side * 0.06 * scale, scale * 0.115, scale * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Broom head pad on the ice (angled across glide lane)
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI * 0.5);
    const padW = Math.max(10, scale * 0.31);
    const padH = Math.max(4.5, scale * 0.11);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-padW * 0.5 + 1.5, -padH * 0.5 + 2, padW, padH);
    ctx.fillStyle = active ? '#D97706' : '#475569';
    ctx.fillRect(-padW * 0.5, -padH * 0.5, padW, padH);
    ctx.fillStyle = active ? '#FDE047' : '#94A3B8';
    ctx.fillRect(-padW * 0.42, -padH * 0.25, padW * 0.84, padH * 0.5);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-padW * 0.5, -padH * 0.5, padW, padH);
    ctx.restore();

    // 3. Tapered carbon broom shaft + forearms/gloved hands
    const reachX = sx + Math.cos(aimAngle) * scale * 0.26;
    const reachY = sy + Math.sin(aimAngle) * scale * 0.26;
    const midHandX = sx + (bx - sx) * 0.56;
    const midHandY = sy + (by - sy) * 0.56;

    // Forearms in team jacket sleeves
    ctx.strokeStyle = info.dark;
    ctx.lineWidth = Math.max(4, scale * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - Math.sin(aimAngle) * scale * 0.15, sy + Math.cos(aimAngle) * scale * 0.15);
    ctx.lineTo(reachX, reachY);
    ctx.moveTo(sx + Math.sin(aimAngle) * scale * 0.15, sy - Math.cos(aimAngle) * scale * 0.15);
    ctx.lineTo(midHandX, midHandY);
    ctx.stroke();

    // Tapered carbon shaft
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(2.6, scale * 0.068);
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(aimAngle) * scale * 0.08, sy - Math.sin(aimAngle) * scale * 0.08);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Brass ferrule collar near broom head
    const ferX = bx - Math.cos(aimAngle) * scale * 0.08;
    const ferY = by - Math.sin(aimAngle) * scale * 0.08;
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = Math.max(2.8, scale * 0.075);
    ctx.beginPath();
    ctx.moveTo(ferX, ferY);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Gloved hands gripping the shaft
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(reachX, reachY, Math.max(2.6, scale * 0.068), 0, Math.PI * 2);
    ctx.arc(midHandX, midHandY, Math.max(2.6, scale * 0.068), 0, Math.PI * 2);
    ctx.fill();

    // 4. Layered athletic torso, collar stripe & knit toque head
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(aimAngle);

    // Jacket shoulders with gradient shading
    const bodyGrad = ctx.createRadialGradient(-scale * 0.05, -scale * 0.06, scale * 0.04, 0, 0, scale * 0.28);
    bodyGrad.addColorStop(0, info.highlight);
    bodyGrad.addColorStop(0.55, info.primary);
    bodyGrad.addColorStop(1, info.dark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, scale * 0.165, scale * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp heritage shoulder stripe
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.72)';
    ctx.lineWidth = Math.max(1.4, scale * 0.04);
    ctx.beginPath();
    ctx.moveTo(-scale * 0.03, -scale * 0.22);
    ctx.lineTo(-scale * 0.03, scale * 0.22);
    ctx.stroke();

    // Knit toque / head with subtle crown highlight
    const headR = Math.max(5.5, scale * 0.13);
    const headGrad = ctx.createRadialGradient(scale * 0.03, -scale * 0.03, headR * 0.15, scale * 0.04, 0, headR);
    headGrad.addColorStop(0, '#FFFFFF');
    headGrad.addColorStop(0.7, '#E2E8F0');
    headGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(scale * 0.04, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = info.dark;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Team-colored toque pom on crown
    ctx.fillStyle = info.primary;
    ctx.beginPath();
    ctx.arc(scale * 0.02, 0, Math.max(2, headR * 0.34), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Skip callout badge ("HURRY HARD!", "LINE! HARD!", "WHOA!")
  if (anySweeperDrawn && sweepController.callText) {
    const cx = clamp(toScreenX(stone.x + 0.4), 100, 1180);
    const cy = Math.max(view.sheetTop + 26, toScreenY(stone.y) - Math.max(38, scale * 1.15));
    ctx.font = '800 12.5px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(sweepController.callText).width + 20;
    ctx.fillStyle = 'rgba(18, 35, 30, 0.94)';
    ctx.fillRect(cx - tw * 0.5, cy - 12, tw, 24);
    ctx.strokeStyle = '#D4A13E';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - tw * 0.5, cy - 12, tw, 24);
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sweepController.callText, cx, cy + 0.5);
  }

  ctx.restore();
}
