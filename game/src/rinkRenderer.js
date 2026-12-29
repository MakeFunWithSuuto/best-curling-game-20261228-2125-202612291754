// Overhead curling rink renderer with Scottish heritage club architecture:
// - Full-height tactical sheet framing & zero-void full-width House camera
// - Fine micro-pebble ice surface with overhead skylight reflections & frost seams
// - Smooth continuous wet-ice brush sheen ribbons & hairline granite glide arcs
// - Official under-ice lines, crisp house rings, hack footholds, and brass calipers

import { SHEET } from './rinkConfig.js';
import { PEBBLE_GRID_X, PEBBLE_GRID_Y } from './icePebbleMap.js';
import { drawBrassCaliperMeasure } from './caliperMeasure.js';

export class RinkRenderer {
  constructor() {
    this.pebbleCanvas = null;
    this.pebblePattern = null;
  }

  ensurePebbleTexture() {
    if (this.pebbleCanvas) return;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);

    let seed = 13379;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 420; i++) {
      const x = next() * 128;
      const y = next() * 128;
      const r = 0.4 + next() * 0.5;
      g.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.13)' : 'rgba(130, 175, 205, 0.07)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    this.pebbleCanvas = c;
  }

  // Compute screen transform:
  // - 'full': fills ~62% of total viewport height (75% of rink arena) with huge readable stones
  // - 'house': anchors far backboard cleanly to right margin so the sheet spans 100% width with zero void
  computeViewport(canvasWidth, canvasHeight, cameraMode = 'full', focusX = SHEET.teeX) {
    const topBar = 80;
    const bottomBar = 74;
    const padX = 16;
    const padY = 10;
    const availW = Math.max(320, canvasWidth - padX * 2);
    const availH = Math.max(200, canvasHeight - topBar - bottomBar - padY * 2);
    const centerY = topBar + (canvasHeight - topBar - bottomBar) * 0.5;

    let scale;
    let originX;

    if (cameraMode === 'house') {
      // Scale to fill ~86% of rink arena height and anchor right edge cleanly at canvasWidth - padX
      scale = availH / (SHEET.width + 0.58);
      originX = canvasWidth - padX - 10 - SHEET.length * scale;
    } else if (cameraMode === 'follow') {
      const span = 10.8;
      const half = span * 0.5;
      const cx = Math.max(half, Math.min(SHEET.length - half, focusX + 1.4));
      scale = Math.min(availW / span, availH / (SHEET.width + 0.40));
      originX = canvasWidth * 0.5 - cx * scale;
    } else {
      const scaleX = availW / SHEET.length;
      const scaleY = availH / (SHEET.width + 0.36);
      scale = Math.min(scaleX, scaleY);
      const sheetPxW = SHEET.length * scale;
      originX = (canvasWidth - sheetPxW) * 0.5;
    }

    const sheetPxH = SHEET.width * scale;
    return {
      scale,
      originX,
      centerY,
      topBar,
      bottomBar,
      sheetTop: centerY - sheetPxH * 0.5,
      sheetBottom: centerY + sheetPxH * 0.5,
      sheetLeft: originX,
      sheetRight: originX + SHEET.length * scale,
      toScreenX: (wx) => originX + wx * scale,
      toScreenY: (wy) => centerY + wy * scale,
      toWorldX: (sx) => (sx - originX) / scale,
      toWorldY: (sy) => (sy - centerY) / scale,
    };
  }

  drawRink(ctx, view, width, height, venue, pebbleMap, rulesContext) {
    this.ensurePebbleTexture();
    const { scale, toScreenX, toScreenY, sheetTop, sheetBottom } = view;

    // 1. Multi-sheet Scottish curling hall surround
    this.drawHallArchitecture(ctx, view, width, height, venue);

    const sx0 = toScreenX(0);
    const sx1 = toScreenX(SHEET.length);
    const sheetW = sx1 - sx0;
    const sheetH = sheetBottom - sheetTop;

    // 2. Heritage cedar wooden sideboards & bumpers
    const borderThick = Math.max(12, scale * 0.21);
    ctx.save();
    ctx.fillStyle = venue ? venue.woodTone : '#6B442A';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.50)';
    ctx.shadowBlur = 16;
    ctx.fillRect(
      sx0 - borderThick,
      sheetTop - borderThick,
      sheetW + borderThick * 2,
      sheetH + borderThick * 2
    );
    ctx.restore();

    ctx.strokeStyle = '#B88952';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(
      sx0 - borderThick + 2,
      sheetTop - borderThick + 2,
      sheetW + borderThick * 2 - 4,
      sheetH + borderThick * 2 - 4
    );

    ctx.strokeStyle = '#182127';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(sx0 - 2, sheetTop - 2, sheetW + 4, sheetH + 4);

    // 3. Main ice sheet
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sheetTop, sheetW, sheetH);
    ctx.clip();

    const iceGrad = ctx.createLinearGradient(0, sheetTop, 0, sheetBottom);
    const tint = venue ? venue.iceTint : '#E6F3F9';
    iceGrad.addColorStop(0, '#D1E4EE');
    iceGrad.addColorStop(0.10, tint);
    iceGrad.addColorStop(0.50, '#F5FBFE');
    iceGrad.addColorStop(0.90, tint);
    iceGrad.addColorStop(1, '#CCE0EC');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(sx0, sheetTop, sheetW, sheetH);

    // Subtle overhead club skylight pools
    const lampPositions = [2.6, 6.6, 10.6, 14.2];
    for (let i = 0; i < lampPositions.length; i++) {
      const lx = toScreenX(lampPositions[i]);
      const ly = toScreenY(0);
      const rad = scale * 2.8;
      const lg = ctx.createRadialGradient(lx, ly, rad * 0.08, lx, ly, rad);
      lg.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      lg.addColorStop(0.65, 'rgba(255, 255, 255, 0.06)');
      lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - rad, sheetTop, rad * 2, sheetH);
    }

    // Under-ice heritage crest
    this.drawIceCrest(ctx, toScreenX((SHEET.nearHogX + SHEET.farHogX) * 0.5), toScreenY(0), scale, venue);

    // 4. Official lines, house rings & hack
    this.drawSheetLines(ctx, view, rulesContext);
    this.drawHouseRings(ctx, view);
    this.drawHack(ctx, view);

    // 5. Fine micro-pebble grain
    if (this.pebbleCanvas) {
      if (!this.pebblePattern) {
        this.pebblePattern = ctx.createPattern(this.pebbleCanvas, 'repeat');
      }
      ctx.fillStyle = this.pebblePattern;
      ctx.fillRect(sx0, sheetTop, sheetW, sheetH);
    }

    // 6. Living Pebble Ice: frost seams, continuous runner arcs & wet-ice brush sheen
    if (pebbleMap) {
      this.drawFrostAndPolishLayer(ctx, view, pebbleMap, Boolean(rulesContext && rulesContext.showIceMap));
    }

    // 7. Inner sideboard shadow bevel
    const edgeTop = ctx.createLinearGradient(0, sheetTop, 0, sheetTop + 14);
    edgeTop.addColorStop(0, 'rgba(16, 36, 56, 0.25)');
    edgeTop.addColorStop(1, 'rgba(16, 36, 56, 0)');
    ctx.fillStyle = edgeTop;
    ctx.fillRect(sx0, sheetTop, sheetW, 14);

    const edgeBot = ctx.createLinearGradient(0, sheetBottom - 14, 0, sheetBottom);
    edgeBot.addColorStop(0, 'rgba(16, 36, 56, 0)');
    edgeBot.addColorStop(1, 'rgba(16, 36, 56, 0.25)');
    ctx.fillStyle = edgeBot;
    ctx.fillRect(sx0, sheetBottom - 14, sheetW, 14);

    ctx.restore();

    this.drawBoardPlaques(ctx, view, venue, rulesContext);
  }

  drawHallArchitecture(ctx, view, width, height) {
    const { topBar, bottomBar, sheetTop, sheetBottom, scale, toScreenX } = view;
    const playH = height - topBar - bottomBar;

    ctx.save();
    const hallGrad = ctx.createLinearGradient(0, topBar, 0, height - bottomBar);
    hallGrad.addColorStop(0, '#18242B');
    hallGrad.addColorStop(0.5, '#1D2B33');
    hallGrad.addColorStop(1, '#141E24');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, topBar, width, playH);

    // Subtle timber roof-truss shadows
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let x = 90; x < width; x += 260) {
      ctx.fillRect(x, topBar, 38, playH);
    }

    const topSpace = sheetTop - topBar;
    const botSpace = height - bottomBar - sheetBottom;
    const boardSpanLeft = Math.max(0, toScreenX(0) - 18);
    const boardSpanRight = Math.min(width, toScreenX(SHEET.length) + 18);
    const spanW = Math.max(0, boardSpanRight - boardSpanLeft);

    if (topSpace > 20) {
      const adjH = Math.max(10, topSpace - 20);
      const adjGrad = ctx.createLinearGradient(0, topBar, 0, topBar + adjH);
      adjGrad.addColorStop(0, '#2B4250');
      adjGrad.addColorStop(1, '#395566');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(boardSpanLeft, topBar, spanW, adjH);

      const adjHouseX = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.beginPath();
      ctx.rect(boardSpanLeft, topBar, spanW, adjH);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(adjHouseX, topBar - scale * 1.15, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(27, 77, 137, 0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(adjHouseX, topBar - scale * 1.15, SHEET.houseRadii.eight * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(240, 248, 255, 0.14)';
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 43, 38, 0.22)';
      ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, topBar, 6, adjH);
      ctx.fillRect(toScreenX(SHEET.farHogX) - 3, topBar, 6, adjH);
      ctx.restore();

      ctx.fillStyle = '#4B3221';
      ctx.fillRect(boardSpanLeft, topBar + adjH, spanW, 5);
      ctx.fillStyle = '#8F633C';
      ctx.fillRect(boardSpanLeft, topBar + adjH + 1, spanW, 1.4);

      if (adjH >= 16) {
        ctx.fillStyle = 'rgba(226, 238, 248, 0.44)';
        ctx.font = '700 10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('SHEET A', Math.max(20, boardSpanLeft + 10), topBar + adjH * 0.5);
      }
    }

    if (botSpace > 20) {
      const startY = sheetBottom + 17;
      const adjH = Math.max(10, height - bottomBar - startY);
      const adjGrad = ctx.createLinearGradient(0, startY, 0, height - bottomBar);
      adjGrad.addColorStop(0, '#365060');
      adjGrad.addColorStop(1, '#263B47');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(boardSpanLeft, startY, spanW, adjH);

      const adjHouseX = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.beginPath();
      ctx.rect(boardSpanLeft, startY, spanW, adjH);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(adjHouseX, height - bottomBar + scale * 1.15, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(27, 77, 137, 0.24)';
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 43, 38, 0.22)';
      ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, startY, 6, adjH);
      ctx.fillRect(toScreenX(SHEET.farHogX) - 3, startY, 6, adjH);
      ctx.restore();

      ctx.fillStyle = '#4B3221';
      ctx.fillRect(boardSpanLeft, startY - 3, spanW, 5);
      ctx.fillStyle = '#8F633C';
      ctx.fillRect(boardSpanLeft, startY - 2, spanW, 1.4);

      if (adjH >= 16) {
        ctx.fillStyle = 'rgba(226, 238, 248, 0.44)';
        ctx.font = '700 10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('SHEET C', Math.max(20, boardSpanLeft + 10), startY + adjH * 0.5);
      }

      const cradleW = 148;
      const cradleX = boardSpanRight - cradleW - 10;
      const cradleY = startY + Math.max(3, (adjH - 20) * 0.5);
      if (adjH >= 22) {
        ctx.fillStyle = 'rgba(16, 28, 24, 0.85)';
        ctx.fillRect(cradleX, cradleY, cradleW, 20);
        ctx.strokeStyle = 'rgba(212, 161, 62, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cradleX, cradleY, cradleW, 20);
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(cradleX + 16 + i * 18, cradleY + 10, 6.2, 0, Math.PI * 2);
          ctx.fillStyle = '#64748B';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cradleX + 16 + i * 18, cradleY + 10, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = i < 2 ? '#D82A2A' : '#EAA614';
          ctx.fill();
        }
        ctx.fillStyle = '#B8D0C7';
        ctx.font = '700 9px "Trebuchet MS", sans-serif';
        ctx.fillText('GRANITE', cradleX + 88, cradleY + 10.5);
      }
    }

    ctx.restore();
  }

  drawIceCrest(ctx, cx, cy, scale, venue) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.10;
    ctx.strokeStyle = '#184B8A';
    ctx.fillStyle = '#184B8A';
    ctx.lineWidth = Math.max(1.6, scale * 0.042);

    const r = scale * 1.15;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(2.2, scale * 0.056);
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.44);
    ctx.lineTo(r * 0.44, r * 0.44);
    ctx.moveTo(r * 0.44, -r * 0.44);
    ctx.lineTo(-r * 0.44, r * 0.44);
    ctx.stroke();

    ctx.font = `700 ${Math.max(12, Math.round(scale * 0.27))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const title = venue ? venue.name.toUpperCase() : 'PEBBLELINE CURLING CLUB';
    ctx.fillText(title, 0, -r * 1.24);
    ctx.font = `600 ${Math.max(9.5, Math.round(scale * 0.18))}px "Trebuchet MS", sans-serif`;
    ctx.fillText('PEBBLELINE • EST. 1884', 0, r * 1.22);
    ctx.restore();
  }

  drawSheetLines(ctx, view, rulesContext) {
    const { scale, toScreenX, toScreenY, sheetTop, sheetBottom } = view;

    if (rulesContext && rulesContext.fgzActive) {
      const fgzLeft = toScreenX(SHEET.farHogX);
      const fgzRight = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.fillStyle = 'rgba(212, 161, 62, 0.075)';
      ctx.fillRect(fgzLeft, sheetTop, fgzRight - fgzLeft, sheetBottom - sheetTop);
      ctx.font = `700 ${Math.max(11, Math.round(scale * 0.18))}px "Trebuchet MS", sans-serif`;
      ctx.fillStyle = 'rgba(138, 92, 12, 0.72)';
      ctx.textAlign = 'center';
      ctx.fillText(
        'FREE GUARD ZONE',
        (fgzLeft + toScreenX(SHEET.teeX - SHEET.houseRadii.twelve)) * 0.5,
        sheetTop + Math.max(16, scale * 0.28)
      );
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(24, 65, 114, 0.45)';
    ctx.lineWidth = Math.max(1.6, scale * 0.026);
    ctx.beginPath();
    ctx.moveTo(toScreenX(SHEET.hackX - 0.60), toScreenY(0));
    ctx.lineTo(toScreenX(SHEET.backLineX + 0.60), toScreenY(0));
    ctx.stroke();

    const hogW = Math.max(5, scale * 0.105);
    ctx.fillStyle = 'rgba(196, 40, 36, 0.76)';
    const nearHogX = toScreenX(SHEET.nearHogX);
    const farHogX = toScreenX(SHEET.farHogX);
    ctx.fillRect(nearHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);
    ctx.fillRect(farHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);

    ctx.save();
    ctx.font = `700 ${Math.max(10.5, Math.round(scale * 0.17))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(155, 30, 26, 0.72)';
    ctx.textAlign = 'center';
    ctx.fillText('HOG', nearHogX, sheetBottom - 10);
    ctx.fillText('HOG', farHogX, sheetBottom - 10);
    ctx.restore();

    ctx.strokeStyle = 'rgba(20, 48, 82, 0.54)';
    ctx.lineWidth = Math.max(1.6, scale * 0.028);
    const teeX = toScreenX(SHEET.teeX);
    const backX = toScreenX(SHEET.backLineX);
    ctx.beginPath();
    ctx.moveTo(teeX, sheetTop);
    ctx.lineTo(teeX, sheetBottom);
    ctx.moveTo(backX, sheetTop);
    ctx.lineTo(backX, sheetBottom);
    ctx.stroke();

    ctx.save();
    ctx.font = `700 ${Math.max(10, Math.round(scale * 0.16))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(20, 48, 82, 0.58)';
    ctx.textAlign = 'center';
    ctx.fillText('BACK', backX + Math.max(16, scale * 0.30), sheetBottom - 10);
    ctx.restore();
  }

  drawHouseRings(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const cx = toScreenX(SHEET.teeX);
    const cy = toScreenY(0);

    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#184B8A';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, scale * 0.024);
    ctx.strokeStyle = 'rgba(12, 34, 64, 0.72)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.eight * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#F3FAFE';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 75, 138, 0.25)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.four * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#C92E28';
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 20, 16, 0.45)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.button * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#FCFEFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 75, 138, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle glossy overhead reflection over house paint
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.clip();
    const gloss = ctx.createLinearGradient(
      cx - SHEET.houseRadii.twelve * scale,
      cy - SHEET.houseRadii.twelve * scale,
      cx + SHEET.houseRadii.twelve * scale * 0.6,
      cy + SHEET.houseRadii.twelve * scale * 0.8
    );
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    gloss.addColorStop(1, 'rgba(12, 32, 54, 0.06)');
    ctx.fillStyle = gloss;
    ctx.fillRect(
      cx - SHEET.houseRadii.twelve * scale,
      cy - SHEET.houseRadii.twelve * scale,
      SHEET.houseRadii.twelve * scale * 2,
      SHEET.houseRadii.twelve * scale * 2
    );
    ctx.restore();

    const outerR = SHEET.houseRadii.twelve * scale;
    ctx.strokeStyle = 'rgba(14, 34, 56, 0.42)';
    ctx.lineWidth = Math.max(1.3, scale * 0.02);
    ctx.beginPath();
    ctx.moveTo(cx - outerR - scale * 0.28, cy);
    ctx.lineTo(cx + outerR + scale * 0.28, cy);
    ctx.moveTo(cx, cy - outerR - scale * 0.28);
    ctx.lineTo(cx, cy + outerR + scale * 0.28);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.5, scale * 0.04), 0, Math.PI * 2);
    ctx.fillStyle = '#184B8A';
    ctx.fill();
  }

  drawHack(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const hx = toScreenX(SHEET.hackX - 0.42);
    const cy = toScreenY(0);
    const padW = Math.max(8, scale * 0.19);
    const padH = Math.max(6, scale * 0.14);
    const offset = Math.max(9, scale * 0.24);

    ctx.save();
    ctx.fillStyle = '#1E2730';
    ctx.strokeStyle = '#D4A13E';
    ctx.lineWidth = 1.4;
    ctx.fillRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);
    ctx.fillRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.restore();
  }

  drawFrostAndPolishLayer(ctx, view, pebbleMap, showIceMap = false) {
    const { scale, toScreenX, toScreenY } = view;
    const cellW = (SHEET.length / PEBBLE_GRID_X) * scale;
    const cellH = (SHEET.width / PEBBLE_GRID_Y) * scale;

    // 1. Subtle natural crystalline frost seams (amplified when Ice Map [I] is active)
    ctx.save();
    for (let gy = 0; gy < PEBBLE_GRID_Y; gy++) {
      const wy = ((gy + 0.5) / PEBBLE_GRID_Y - 0.5) * SHEET.width;
      const sy = toScreenY(wy) - cellH * 0.5;
      for (let gx = 0; gx < PEBBLE_GRID_X; gx++) {
        const idx = gy * PEBBLE_GRID_X + gx;
        const frost = pebbleMap.frost[idx];
        const polish = pebbleMap.polish[idx];
        const wx = ((gx + 0.5) / PEBBLE_GRID_X) * SHEET.length;
        const sx = toScreenX(wx) - cellW * 0.5;

        if (frost > (showIceMap ? 0.24 : 0.40)) {
          const alpha = showIceMap
            ? Math.min(0.42, (frost - 0.20) * 0.58)
            : Math.min(0.14, (frost - 0.40) * 0.26);
          ctx.fillStyle = showIceMap
            ? `rgba(148, 190, 224, ${alpha.toFixed(3)})`
            : `rgba(184, 212, 232, ${alpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.9, cellH + 0.9);
        }
        if (showIceMap && polish > 0.10) {
          ctx.fillStyle = `rgba(170, 228, 252, ${Math.min(0.38, polish * 0.44).toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.9, cellH + 0.9);
        }
      }
    }
    ctx.restore();

    // 2. Smooth continuous hairline stone runner ribbons (one path per shot — zero beads!)
    if (pebbleMap.glideRibbons.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const curShot = pebbleMap.shotAge;

      for (let r = 0; r < pebbleMap.glideRibbons.length; r++) {
        const rib = pebbleMap.glideRibbons[r];
        if (rib.points.length < 2) continue;
        const age = Math.max(0, curShot - rib.shotId);
        const fade = age === 0 ? 0.34 : Math.max(0.08, 0.22 - age * 0.04);

        ctx.beginPath();
        ctx.moveTo(toScreenX(rib.points[0].x), toScreenY(rib.points[0].y));
        for (let i = 1; i < rib.points.length; i++) {
          ctx.lineTo(toScreenX(rib.points[i].x), toScreenY(rib.points[i].y));
        }
        ctx.strokeStyle = `rgba(116, 160, 190, ${fade.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, scale * 0.036);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Natural continuous wet-ice brush sheen ribbons (ONE smooth path per sweep — ZERO zipper/centipede ribs!)
    if (pebbleMap.brushRibbons.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const currentShot = pebbleMap.shotAge;

      for (let r = 0; r < pebbleMap.brushRibbons.length; r++) {
        const rib = pebbleMap.brushRibbons[r];
        if (rib.points.length < 2) continue;
        const age = Math.max(0, currentShot - rib.shotId);
        // Active shot gleams freshly; prior shots stay as subtle glazed ice lanes
        const ageFade = age === 0 ? 1.0 : Math.max(0.14, 0.34 - age * 0.06);
        const avgWidth = rib.points[Math.floor(rib.points.length * 0.5)].width * scale;

        const traceRibbon = () => {
          ctx.beginPath();
          ctx.moveTo(toScreenX(rib.points[0].x), toScreenY(rib.points[0].y));
          for (let i = 1; i < rib.points.length; i++) {
            ctx.lineTo(toScreenX(rib.points[i].x), toScreenY(rib.points[i].y));
          }
        };

        // Layer A: Wide feathered glacial melt clarity tint (reveals deeper ice refraction)
        traceRibbon();
        ctx.strokeStyle = `rgba(104, 174, 216, ${(0.18 * ageFade).toFixed(3)})`;
        ctx.lineWidth = Math.max(18, avgWidth * 1.38);
        ctx.stroke();

        // Layer B: Mid wet-ice polish corridor
        traceRibbon();
        ctx.strokeStyle = `rgba(72, 152, 204, ${(0.14 * ageFade).toFixed(3)})`;
        ctx.lineWidth = Math.max(12, avgWidth * 0.92);
        ctx.stroke();

        // Layer C: Soft translucent overhead-light specular sheen (NOT opaque white!)
        traceRibbon();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.34 * ageFade).toFixed(3)})`;
        ctx.lineWidth = Math.max(7, avgWidth * 0.48);
        ctx.stroke();

        // Layer D: Subtle, wide-spaced organic broom-buff scuff arcs (gives unmistakable tactile brush read)
        const stepStride = age === 0 ? 3 : 5;
        for (let i = 2; i < rib.points.length - 1; i += stepStride) {
          const p0 = rib.points[i - 1];
          const p1 = rib.points[i];
          const x0 = toScreenX(p0.x);
          const y0 = toScreenY(p0.y);
          const x1 = toScreenX(p1.x);
          const y1 = toScreenY(p1.y);
          const dx = x1 - x0;
          const dy = y1 - y0;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;

          const seed = Math.sin((r * 97 + i) * 12.9898) * 43758.5453;
          const j = seed - Math.floor(seed);
          const halfSpan = avgWidth * (0.34 + j * 0.16);
          const slant = (j - 0.5) * 10;

          // Delicate translucent angled sheen wisp
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.30 * ageFade).toFixed(3)})`;
          ctx.lineWidth = age === 0 ? 2.2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(x1 - px * halfSpan - ux * slant, y1 - py * halfSpan - uy * slant);
          ctx.quadraticCurveTo(
            x1 + ux * (j > 0.5 ? 4 : -4),
            y1 + uy * (j > 0.5 ? 4 : -4),
            x1 + px * halfSpan + ux * slant,
            y1 + py * halfSpan + uy * slant
          );
          ctx.stroke();

          // Companion soft cool-ice scuff whisper
          ctx.strokeStyle = `rgba(48, 126, 176, ${(0.11 * ageFade).toFixed(3)})`;
          ctx.lineWidth = age === 0 ? 1.3 : 0.8;
          ctx.beginPath();
          ctx.moveTo(x1 - px * halfSpan * 0.78 - ux * (slant + 2), y1 - py * halfSpan * 0.78 - uy * (slant + 2));
          ctx.lineTo(x1 + px * halfSpan * 0.78 + ux * (slant - 2), y1 + py * halfSpan * 0.78 + uy * (slant - 2));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawBoardPlaques(ctx, view, venue, rulesContext) {
    const { toScreenX, sheetTop } = view;
    const plaqueY = sheetTop - 9;

    ctx.save();
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawTag = (x, label, accent = '#D4A13E') => {
      const w = ctx.measureText(label).width + 18;
      const clampedX = Math.max(w * 0.5 + 16, Math.min(1264 - w * 0.5, x));
      ctx.fillStyle = '#14241E';
      ctx.fillRect(clampedX - w * 0.5, plaqueY - 9, w, 18);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(clampedX - w * 0.5, plaqueY - 9, w, 18);
      ctx.fillStyle = '#F7F3E9';
      ctx.fillText(label, clampedX, plaqueY + 0.5);
    };

    if (venue) {
      drawTag(toScreenX(4.1), `${venue.name.toUpperCase()} • ${venue.iceSpeedLabel}`);
    }

    if (rulesContext && rulesContext.fgzActive) {
      drawTag(toScreenX(SHEET.farHogX + 1.3), `5-ROCK FGZ • SHOT ${rulesContext.shotInEnd}/5`, '#EFA915');
    }

    if (rulesContext && rulesContext.showIceMap) {
      drawTag(toScreenX(SHEET.teeX), 'ICE MAP: POLISHED LANES & FROST SEAMS', '#7DD3FC');
    }

    ctx.restore();
  }

  drawMeasureCalipers(ctx, view, houseResult) {
    drawBrassCaliperMeasure(ctx, view, houseResult);
  }
}
