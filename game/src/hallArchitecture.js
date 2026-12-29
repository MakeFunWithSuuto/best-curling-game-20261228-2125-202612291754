// Scottish heritage curling club architecture surrounding the active ice sheet:
// - Adjacent Sheet A & Sheet C glimpses with slate walkways & timber dividers
// - Cedar wood-grain sideboards with burnished brass corner L-brackets
// - Clean brass venue & Free Guard Zone plaques clamped dynamically to viewport width

import { SHEET } from './rinkConfig.js';

export function drawHallSurround(ctx, view, width, height) {
  const { topBar, bottomBar, sheetTop, sheetBottom, scale, toScreenX } = view;
  const playH = height - topBar - bottomBar;

  ctx.save();
  const hallGrad = ctx.createLinearGradient(0, topBar, 0, height - bottomBar);
  hallGrad.addColorStop(0, '#162229');
  hallGrad.addColorStop(0.5, '#1C2A32');
  hallGrad.addColorStop(1, '#121C22');
  ctx.fillStyle = hallGrad;
  ctx.fillRect(0, topBar, width, playH);

  // Overhead timber roof-beam shadows
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let x = 80; x < width; x += 260) {
    ctx.fillRect(x, topBar, 34, playH);
  }

  const topSpace = sheetTop - topBar;
  const botSpace = height - bottomBar - sheetBottom;
  const spanLeft = Math.max(0, toScreenX(0) - 16);
  const spanRight = Math.min(width, toScreenX(SHEET.length) + 16);
  const spanW = Math.max(0, spanRight - spanLeft);

  if (topSpace > 16) {
    const adjH = Math.max(8, topSpace - 16);
    const adjGrad = ctx.createLinearGradient(0, topBar, 0, topBar + adjH);
    adjGrad.addColorStop(0, '#283F4D');
    adjGrad.addColorStop(1, '#365263');
    ctx.fillStyle = adjGrad;
    ctx.fillRect(spanLeft, topBar, spanW, adjH);

    // Subtle adjacent Sheet A house arc & hog lines
    const adjHouseX = toScreenX(SHEET.teeX);
    ctx.save();
    ctx.beginPath();
    ctx.rect(spanLeft, topBar, spanW, adjH);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(adjHouseX, topBar - scale * 1.35, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(24, 75, 138, 0.22)';
    ctx.fill();
    ctx.fillStyle = 'rgba(196, 40, 36, 0.20)';
    ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, topBar, 6, adjH);
    ctx.fillRect(toScreenX(SHEET.farHogX) - 3, topBar, 6, adjH);
    ctx.restore();

    ctx.fillStyle = '#4A301F';
    ctx.fillRect(spanLeft, topBar + adjH, spanW, 4);
    ctx.fillStyle = '#8F633C';
    ctx.fillRect(spanLeft, topBar + adjH + 1, spanW, 1.2);

    if (adjH >= 14) {
      ctx.fillStyle = 'rgba(226, 238, 248, 0.45)';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHEET A', Math.max(16, spanLeft + 10), topBar + adjH * 0.5);
    }
  }

  if (botSpace > 16) {
    const startY = sheetBottom + 14;
    const adjH = Math.max(8, height - bottomBar - startY);
    const adjGrad = ctx.createLinearGradient(0, startY, 0, height - bottomBar);
    adjGrad.addColorStop(0, '#344F5F');
    adjGrad.addColorStop(1, '#243945');
    ctx.fillStyle = adjGrad;
    ctx.fillRect(spanLeft, startY, spanW, adjH);

    const adjHouseX = toScreenX(SHEET.teeX);
    ctx.save();
    ctx.beginPath();
    ctx.rect(spanLeft, startY, spanW, adjH);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(adjHouseX, height - bottomBar + scale * 1.35, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(24, 75, 138, 0.22)';
    ctx.fill();
    ctx.fillStyle = 'rgba(196, 40, 36, 0.20)';
    ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, startY, 6, adjH);
    ctx.fillRect(toScreenX(SHEET.farHogX) - 3, startY, 6, adjH);
    ctx.restore();

    ctx.fillStyle = '#4A301F';
    ctx.fillRect(spanLeft, startY - 2, spanW, 4);
    ctx.fillStyle = '#8F633C';
    ctx.fillRect(spanLeft, startY - 1, spanW, 1.2);

    if (adjH >= 14) {
      ctx.fillStyle = 'rgba(226, 238, 248, 0.45)';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHEET C', Math.max(16, spanLeft + 10), startY + adjH * 0.5);
    }

    // Compact Ailsa granite spare stone cradle on bottom walkway
    if (adjH >= 20) {
      const cradleW = 148;
      const cradleX = spanRight - cradleW - 10;
      const cradleY = startY + Math.max(2, (adjH - 18) * 0.5);
      ctx.fillStyle = 'rgba(16, 28, 24, 0.88)';
      ctx.fillRect(cradleX, cradleY, cradleW, 18);
      ctx.strokeStyle = 'rgba(212, 161, 62, 0.48)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cradleX, cradleY, cradleW, 18);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(cradleX + 15 + i * 18, cradleY + 9, 5.6, 0, Math.PI * 2);
        ctx.fillStyle = '#64748B';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cradleX + 15 + i * 18, cradleY + 9, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = i < 2 ? '#D82A2A' : '#EAA614';
        ctx.fill();
      }
      ctx.fillStyle = '#C8DDD5';
      ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
      ctx.fillText('GRANITE', cradleX + 88, cradleY + 9.5);
    }
  }

  ctx.restore();
}

export function drawCedarSideboards(ctx, view, venue) {
  const { scale, toScreenX, sheetTop, sheetBottom } = view;
  const sx0 = toScreenX(0);
  const sx1 = toScreenX(SHEET.length);
  const sheetW = sx1 - sx0;
  const sheetH = sheetBottom - sheetTop;
  const borderThick = Math.max(12, scale * 0.18);

  const bx = sx0 - borderThick;
  const by = sheetTop - borderThick;
  const bw = sheetW + borderThick * 2;
  const bh = sheetH + borderThick * 2;

  ctx.save();
  ctx.fillStyle = venue ? venue.woodTone : '#6B442A';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.50)';
  ctx.shadowBlur = 16;
  ctx.fillRect(bx, by, bw, bh);
  ctx.restore();

  // Horizontal cedar wood-grain highlight lines on top & bottom rails
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const frac = i / 4;
    ctx.beginPath();
    ctx.moveTo(bx + 4, by + borderThick * frac);
    ctx.lineTo(bx + bw - 4, by + borderThick * frac);
    ctx.moveTo(bx + 4, sheetBottom + borderThick * frac);
    ctx.lineTo(bx + bw - 4, sheetBottom + borderThick * frac);
    ctx.stroke();
  }

  // Plank seam ticks along top and bottom cedar rails
  ctx.strokeStyle = 'rgba(22, 12, 6, 0.34)';
  for (let px = bx + 140; px < bx + bw - 60; px += 190) {
    ctx.beginPath();
    ctx.moveTo(px, by + 1);
    ctx.lineTo(px, sheetTop - 2);
    ctx.moveTo(px + 65, sheetBottom + 2);
    ctx.lineTo(px + 65, by + bh - 1);
    ctx.stroke();
  }

  // Brass rail trim & dark foam gutter
  ctx.strokeStyle = '#C49456';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);

  // Burnished brass L-brackets on all 4 corners
  const arm = Math.max(16, borderThick * 1.4);
  const corners = [
    [bx, by, 1, 1],
    [bx + bw, by, -1, 1],
    [bx, by + bh, 1, -1],
    [bx + bw, by + bh, -1, -1],
  ];
  ctx.strokeStyle = '#E0B45A';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'square';
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy, dx, dy] = corners[i];
    ctx.beginPath();
    ctx.moveTo(cx + dx * arm, cy + dy * 2);
    ctx.lineTo(cx + dx * 2, cy + dy * 2);
    ctx.lineTo(cx + dx * 2, cy + dy * arm);
    ctx.stroke();
  }

  ctx.strokeStyle = '#182127';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(sx0 - 2, sheetTop - 2, sheetW + 4, sheetH + 4);
  ctx.restore();
}

export function drawBoardPlaques(ctx, view, width, venue, rulesContext) {
  const { toScreenX, sheetTop } = view;
  const plaqueY = sheetTop - 8;

  ctx.save();
  ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawTag = (x, label, accent = '#D4A13E') => {
    const w = ctx.measureText(label).width + 20;
    const clampedX = Math.max(w * 0.5 + 14, Math.min(width - w * 0.5 - 14, x));
    ctx.fillStyle = '#13241E';
    ctx.fillRect(clampedX - w * 0.5, plaqueY - 9.5, w, 19);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(clampedX - w * 0.5, plaqueY - 9.5, w, 19);
    ctx.fillStyle = '#F7F3E9';
    ctx.fillText(label, clampedX, plaqueY + 0.5);
  };

  if (venue) {
    drawTag(toScreenX(3.9), `${venue.name.toUpperCase()} • ${venue.iceSpeedLabel}`);
  }

  if (rulesContext && rulesContext.fgzActive) {
    drawTag(toScreenX(SHEET.farHogX + 1.15), `5-ROCK FGZ • SHOT ${rulesContext.shotInEnd}/5`, '#EFA915');
  }

  if (rulesContext && rulesContext.showIceMap) {
    drawTag(toScreenX(SHEET.teeX), 'ICE MAP: POLISHED LANES & FROST SEAMS', '#7DD3FC');
  }

  ctx.restore();
}
