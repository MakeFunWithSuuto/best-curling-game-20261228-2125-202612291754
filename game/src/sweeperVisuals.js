// Natural overhead curling sweepers with realistic hair/cap silhouettes,
// athletic team-jacket shoulder pads, bent arms gripping tapered carbon brooms,
// striding slider boots, stone collision avoidance, and smooth post-impact peel-off.

import { SHEET, TEAM_RED, TEAM_INFO } from './rinkConfig.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function findSafeSweeperPosition(stone, allStones, ux, uy, px, py, side, baseLateral, stagger) {
  const candidates = [
    { lat: baseLateral, stag: stagger },
    { lat: baseLateral + 0.28, stag: stagger },
    { lat: baseLateral + 0.22, stag: stagger - 0.36 },
    { lat: baseLateral + 0.44, stag: stagger - 0.48 },
  ];

  const minClearance = SHEET.stoneRadius + 0.42;

  for (let c = 0; c < candidates.length; c++) {
    const wx = stone.x + ux * candidates[c].stag + px * side * candidates[c].lat;
    const wy = stone.y + uy * candidates[c].stag + py * side * candidates[c].lat;

    if (Math.abs(wy) > SHEET.halfWidth - 0.24 || wx > SHEET.backLineX - 0.22) continue;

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
  const spd = Math.hypot(stone.vx, stone.vy);
  if (spd < 0.09 || stone.x < SHEET.hackX + 1.0) return;

  const { scale, toScreenX, toScreenY } = view;
  const ux = stone.vx / spd;
  const uy = stone.vy / spd;
  const px = -uy;
  const py = ux;

  // Smooth peel-off stance after stone hits another rock (sweepers pull cleanly to sides with brooms raised)
  const peeledOff = Boolean(stone.touchedOther);
  const active = !peeledOff && sweepController.intensity > 0.08;
  const phase = sweepController.strokePhase;
  const osc = active ? Math.sin(phase) * 0.20 : 0;

  let broomAhead = 0.50;
  for (let i = 0; i < allStones.length; i++) {
    const other = allStones[i];
    if (!other.active || other.id === stone.id) continue;
    const dAhead = Math.hypot(other.x - (stone.x + ux * 0.5), other.y - (stone.y + uy * 0.5));
    if (dAhead < SHEET.stoneRadius * 2.2) {
      broomAhead = 0.36;
      break;
    }
  }

  const broomWx = stone.x + ux * broomAhead + px * osc;
  const broomWy = stone.y + uy * broomAhead + py * osc;
  const info = TEAM_INFO[stone.team] || TEAM_INFO[TEAM_RED];
  const sides = [-1, 1];

  // Distinct realistic hair / dark heritage cap tones per sweeper (zero eyeball look!)
  const headStyles = [
    { crown: '#3B281E', rim: '#241710', cuff: null }, // Dark espresso hair
    { crown: '#1F2D3A', rim: '#0F172A', cuff: '#D4A13E' }, // Deep navy club beanie with subtle brass cuff trim
  ];

  ctx.save();

  if (active) {
    const gx = toScreenX(broomWx);
    const gy = toScreenY(broomWy);
    const gr = Math.max(12, scale * (0.28 + sweepController.intensity * 0.20));
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    glow.addColorStop(0.55, 'rgba(186, 232, 252, 0.28)');
    glow.addColorStop(1, 'rgba(186, 232, 252, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  let anySweeperDrawn = false;

  for (let i = 0; i < sides.length; i++) {
    const side = sides[i];
    // Directional sweep bias emphasizes inside or outside sweeper (visibly leaning in while partner eases)
    const biasFocus = clamp(1 + side * (sweepController.lateralBias || 0) * 0.65, 0.35, 1.35);
    const sweeperActive = active && biasFocus > 0.55;
    const baseLateral = peeledOff ? 1.15 : sweeperActive ? 0.66 : 0.84;
    const stagger = peeledOff ? -0.35 : side === -1 ? 0.18 : 0.54;
    const pos = findSafeSweeperPosition(stone, allStones, ux, uy, px, py, side, baseLateral, stagger);
    if (!pos.visible) continue;
    anySweeperDrawn = true;

    const sx = toScreenX(pos.wx);
    const sy = toScreenY(pos.wy);
    const targetBx = peeledOff
      ? toScreenX(pos.wx + ux * 0.32 - px * side * 0.22)
      : toScreenX(broomWx + (side === -1 ? -ux * 0.08 : ux * 0.08));
    const targetBy = peeledOff
      ? toScreenY(pos.wy + uy * 0.32 - py * side * 0.22)
      : toScreenY(broomWy + (side === -1 ? -uy * 0.04 : uy * 0.04) + py * side * (sweeperActive ? 0 : 0.12));

    const aimAngle = Math.atan2(targetBy - sy, targetBx - sx);
    const stride = sweeperActive ? Math.sin(phase * 0.45 + i * Math.PI) * 0.08 * biasFocus : 0;

    // 1. Striding curling shoes (dark gripper + pale slider sole) & grounded shadow
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(uy, ux));

    ctx.fillStyle = 'rgba(12, 28, 44, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 4, scale * 0.21, scale * 0.31, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse((-0.14 - stride) * scale, side * 0.07 * scale, scale * 0.105, scale * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse((0.14 + stride) * scale, -side * 0.06 * scale, scale * 0.11, scale * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Synthetic curling broom head pad
    ctx.save();
    ctx.translate(targetBx, targetBy);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI * 0.5);
    const padW = Math.max(10, scale * 0.29);
    const padH = Math.max(4.5, scale * 0.10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-padW * 0.5 + 1.5, -padH * 0.5 + 2, padW, padH);
    ctx.fillStyle = active ? '#D97706' : '#475569';
    ctx.fillRect(-padW * 0.5, -padH * 0.5, padW, padH);
    ctx.fillStyle = active ? '#FDE047' : '#94A3B8';
    ctx.fillRect(-padW * 0.42, -padH * 0.24, padW * 0.84, padH * 0.48);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-padW * 0.5, -padH * 0.5, padW, padH);
    ctx.restore();

    // 3. Bent arms + gloved hands gripping tapered matte-carbon shaft
    const cosA = Math.cos(aimAngle);
    const sinA = Math.sin(aimAngle);
    const shL_x = sx - sinA * scale * 0.18;
    const shL_y = sy + cosA * scale * 0.18;
    const shR_x = sx + sinA * scale * 0.18;
    const shR_y = sy - cosA * scale * 0.18;

    const handBackX = sx + cosA * scale * 0.24 - sinA * scale * 0.04;
    const handBackY = sy + sinA * scale * 0.24 + cosA * scale * 0.04;
    const handFrontX = sx + (targetBx - sx) * 0.54;
    const handFrontY = sy + (targetBy - sy) * 0.54;

    ctx.strokeStyle = info.dark;
    ctx.lineWidth = Math.max(4.5, scale * 0.105);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shL_x, shL_y);
    ctx.lineTo(handBackX, handBackY);
    ctx.moveTo(shR_x, shR_y);
    ctx.lineTo(handFrontX, handFrontY);
    ctx.stroke();

    // Matte-carbon broom shaft
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(2.6, scale * 0.062);
    ctx.beginPath();
    ctx.moveTo(sx - cosA * scale * 0.06, sy - sinA * scale * 0.06);
    ctx.lineTo(targetBx, targetBy);
    ctx.stroke();

    // Brass ferrule near head
    ctx.strokeStyle = '#D4A13E';
    ctx.lineWidth = Math.max(2.8, scale * 0.068);
    ctx.beginPath();
    ctx.moveTo(targetBx - cosA * scale * 0.09, targetBy - sinA * scale * 0.09);
    ctx.lineTo(targetBx, targetBy);
    ctx.stroke();

    // Gloved hands
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(handBackX, handBackY, Math.max(2.8, scale * 0.064), 0, Math.PI * 2);
    ctx.arc(handFrontX, handFrontY, Math.max(2.8, scale * 0.064), 0, Math.PI * 2);
    ctx.fill();

    // 4. Contoured athletic shoulders, jersey collar & realistic head/hair silhouette
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(aimAngle);

    // Shaped athletic jacket torso (rounded shoulder caps, tapered back)
    const bodyGrad = ctx.createLinearGradient(-scale * 0.16, 0, scale * 0.16, 0);
    bodyGrad.addColorStop(0, info.dark);
    bodyGrad.addColorStop(0.55, info.primary);
    bodyGrad.addColorStop(1, info.highlight);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-scale * 0.145, -scale * 0.255, scale * 0.29, scale * 0.51, scale * 0.13);
    ctx.fill();
    ctx.stroke();

    // Dark athletic shoulder-yoke accent panels
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.roundRect(-scale * 0.09, -scale * 0.24, scale * 0.16, scale * 0.11, scale * 0.05);
    ctx.roundRect(-scale * 0.09, scale * 0.13, scale * 0.16, scale * 0.11, scale * 0.05);
    ctx.fill();

    // Crisp cream team chest/collar trim
    ctx.strokeStyle = 'rgba(248, 245, 236, 0.78)';
    ctx.lineWidth = Math.max(1.4, scale * 0.036);
    ctx.beginPath();
    ctx.moveTo(scale * 0.04, -scale * 0.14);
    ctx.lineTo(scale * 0.04, scale * 0.14);
    ctx.stroke();

    // Subtle warm skin-tone forehead/nose bridge peeking forward in direction of gaze
    const headR = Math.max(5.5, scale * 0.125);
    ctx.fillStyle = '#E6BCA0';
    ctx.beginPath();
    ctx.arc(scale * 0.065, 0, headR * 0.86, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.fill();

    // Natural hair or dark navy knit cap covering the crown (completely eliminates eyeball look!)
    const hs = headStyles[i % headStyles.length];
    const headGrad = ctx.createRadialGradient(scale * 0.01, -headR * 0.25, headR * 0.12, scale * 0.02, 0, headR);
    headGrad.addColorStop(0, hs.crown);
    headGrad.addColorStop(0.75, hs.rim);
    headGrad.addColorStop(1, '#0B1117');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(scale * 0.02, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0B1117';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    if (hs.cuff) {
      // Subtle woven cuff rim along front of beanie
      ctx.strokeStyle = hs.cuff;
      ctx.lineWidth = Math.max(1.5, scale * 0.034);
      ctx.beginPath();
      ctx.arc(scale * 0.02, 0, headR * 0.90, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
    } else {
      // Soft natural hair sheen highlight
      ctx.strokeStyle = 'rgba(255, 240, 220, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(scale * 0.01, -headR * 0.15, headR * 0.55, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Skip callout badge clamped dynamically to live viewport width
  if (!peeledOff && anySweeperDrawn && sweepController.callText) {
    const viewW = view.canvasWidth || 1280;
    ctx.font = '800 13.5px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(sweepController.callText).width + 22;
    const cx = clamp(toScreenX(stone.x + 0.35), tw * 0.5 + 16, viewW - tw * 0.5 - 16);
    const cy = Math.max(view.sheetTop + 26, toScreenY(stone.y) - Math.max(42, scale * 1.12));
    ctx.fillStyle = 'rgba(16, 33, 27, 0.95)';
    ctx.fillRect(cx - tw * 0.5, cy - 13, tw, 26);
    ctx.strokeStyle = '#D4A13E';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - tw * 0.5, cy - 13, tw, 26);
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sweepController.callText, cx, cy + 0.5);
  }

  ctx.restore();
}
