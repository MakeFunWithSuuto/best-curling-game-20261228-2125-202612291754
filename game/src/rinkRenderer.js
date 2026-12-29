// Overhead curling ice-surface renderer:
// - Full-height (~67% viewport) sheet framing & zero-void full-width House camera
// - Smooth offscreen-interpolated frost seams & fine wet micro-pebble grain
// - Photographic tapered wet-ice brush sheen ribbons (no ribbed tube or polka-dot artifacts)
// - Official under-ice lines, crisp house rings, delivery hack footholds, and brass calipers

import { SHEET } from './rinkConfig.js';
import { PEBBLE_GRID_X, PEBBLE_GRID_Y } from './icePebbleMap.js';
import { drawHallSurround, drawCedarSideboards, drawBoardPlaques } from './hallArchitecture.js';
import { drawBrassCaliperMeasure } from './caliperMeasure.js';

export class RinkRenderer {
  constructor() {
    this.pebbleCanvas = null;
    this.pebblePattern = null;
    this.frostCanvas = null;
    this.frostCtx = null;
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

  ensureFrostCanvas() {
    if (this.frostCanvas) return;
    this.frostCanvas = document.createElement('canvas');
    this.frostCanvas.width = PEBBLE_GRID_X;
    this.frostCanvas.height = PEBBLE_GRID_Y;
    this.frostCtx = this.frostCanvas.getContext('2d');
  }

  // Compute screen transform:
  // - 'full': active sheet + cedar frame fills ~67% of viewport height (huge stones & rings)
  // - 'house': anchors far backboard cleanly to right margin so sheet fills 100% width with zero void
  computeViewport(canvasWidth, canvasHeight, cameraMode = 'full', focusX = SHEET.teeX) {
    const topBar = 76;
    const bottomBar = 68;
    const padX = 14;
    const padY = 6;
    const availW = Math.max(320, canvasWidth - padX * 2);
    const availH = Math.max(200, canvasHeight - topBar - bottomBar - padY * 2);
    const centerY = topBar + (canvasHeight - topBar - bottomBar) * 0.5;

    let scale;
    let originX;

    if (cameraMode === 'house') {
      scale = availH / (SHEET.width + 0.46);
      originX = canvasWidth - padX - 8 - SHEET.length * scale;
    } else if (cameraMode === 'follow') {
      const span = 10.4;
      const half = span * 0.5;
      const cx = Math.max(half, Math.min(SHEET.length - half, focusX + 1.3));
      scale = Math.min(availW / span, availH / (SHEET.width + 0.34));
      originX = canvasWidth * 0.5 - cx * scale;
    } else {
      const scaleX = availW / SHEET.length;
      const scaleY = availH / (SHEET.width + 0.32);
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
      canvasWidth,
      canvasHeight,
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

    // 1. Multi-sheet hall surround & wood-grain cedar sideboards with brass corner hardware
    drawHallSurround(ctx, view, width, height);
    drawCedarSideboards(ctx, view, venue);

    const sx0 = toScreenX(0);
    const sx1 = toScreenX(SHEET.length);
    const sheetW = sx1 - sx0;
    const sheetH = sheetBottom - sheetTop;

    // 2. Clip to main flooded ice surface
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sheetTop, sheetW, sheetH);
    ctx.clip();

    const iceGrad = ctx.createLinearGradient(0, sheetTop, 0, sheetBottom);
    const tint = venue ? venue.iceTint : '#E6F3F9';
    iceGrad.addColorStop(0, '#D1E4EE');
    iceGrad.addColorStop(0.09, tint);
    iceGrad.addColorStop(0.50, '#F5FBFE');
    iceGrad.addColorStop(0.91, tint);
    iceGrad.addColorStop(1, '#CCE0EC');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(sx0, sheetTop, sheetW, sheetH);

    // Overhead skylight reflection pools
    const lampPositions = [2.4, 6.2, 10.0, 13.4];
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

    // Club watermark crest
    this.drawIceCrest(ctx, toScreenX((SHEET.nearHogX + SHEET.farHogX) * 0.5), toScreenY(0), scale, venue);

    // 3. Official lines, house rings & hack
    this.drawSheetLines(ctx, view, rulesContext);
    this.drawHouseRings(ctx, view);
    this.drawHack(ctx, view, rulesContext ? rulesContext.hackY : 0);

    // 4. Fine wet micro-pebble grain
    if (this.pebbleCanvas) {
      if (!this.pebblePattern) {
        this.pebblePattern = ctx.createPattern(this.pebbleCanvas, 'repeat');
      }
      ctx.fillStyle = this.pebblePattern;
      ctx.fillRect(sx0, sheetTop, sheetW, sheetH);
    }

    // 5. Smooth offscreen frost seams + hairline stone runner arcs + tapered wet-ice brush sheen
    if (pebbleMap) {
      this.drawFrostAndPolishLayer(ctx, view, pebbleMap, Boolean(rulesContext && rulesContext.showIceMap));
    }

    // 6. Subtle sideboard bevel shadow
    const edgeTop = ctx.createLinearGradient(0, sheetTop, 0, sheetTop + 14);
    edgeTop.addColorStop(0, 'rgba(16, 36, 56, 0.24)');
    edgeTop.addColorStop(1, 'rgba(16, 36, 56, 0)');
    ctx.fillStyle = edgeTop;
    ctx.fillRect(sx0, sheetTop, sheetW, 14);

    const edgeBot = ctx.createLinearGradient(0, sheetBottom - 14, 0, sheetBottom);
    edgeBot.addColorStop(0, 'rgba(16, 36, 56, 0)');
    edgeBot.addColorStop(1, 'rgba(16, 36, 56, 0.24)');
    ctx.fillStyle = edgeBot;
    ctx.fillRect(sx0, sheetBottom - 14, sheetW, 14);

    ctx.restore();

    drawBoardPlaques(ctx, view, width, venue, rulesContext);
  }

  drawIceCrest(ctx, cx, cy, scale, venue) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.095;
    ctx.strokeStyle = '#184B8A';
    ctx.fillStyle = '#184B8A';
    ctx.lineWidth = Math.max(1.6, scale * 0.04);

    const r = scale * 1.15;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(2.2, scale * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.44);
    ctx.lineTo(r * 0.44, r * 0.44);
    ctx.moveTo(r * 0.44, -r * 0.44);
    ctx.lineTo(-r * 0.44, r * 0.44);
    ctx.stroke();

    ctx.font = `700 ${Math.max(12, Math.round(scale * 0.26))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const title = venue ? venue.name.toUpperCase() : 'PEBBLELINE CURLING CLUB';
    ctx.fillText(title, 0, -r * 1.24);
    ctx.font = `600 ${Math.max(10, Math.round(scale * 0.17))}px "Trebuchet MS", sans-serif`;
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
      ctx.font = `800 ${Math.max(11.5, Math.round(scale * 0.17))}px "Trebuchet MS", sans-serif`;
      ctx.fillStyle = 'rgba(138, 92, 12, 0.74)';
      ctx.textAlign = 'center';
      ctx.fillText(
        'FREE GUARD ZONE',
        (fgzLeft + toScreenX(SHEET.teeX - SHEET.houseRadii.twelve)) * 0.5,
        sheetTop + Math.max(17, scale * 0.27)
      );
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(24, 65, 114, 0.45)';
    ctx.lineWidth = Math.max(1.6, scale * 0.025);
    ctx.beginPath();
    ctx.moveTo(toScreenX(SHEET.hackX - 0.58), toScreenY(0));
    ctx.lineTo(toScreenX(SHEET.backLineX + 0.58), toScreenY(0));
    ctx.stroke();

    const hogW = Math.max(5.5, scale * 0.105);
    ctx.fillStyle = 'rgba(196, 40, 36, 0.76)';
    const nearHogX = toScreenX(SHEET.nearHogX);
    const farHogX = toScreenX(SHEET.farHogX);
    ctx.fillRect(nearHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);
    ctx.fillRect(farHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);

    ctx.save();
    ctx.font = `800 ${Math.max(11, Math.round(scale * 0.165))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(155, 30, 26, 0.75)';
    ctx.textAlign = 'center';
    ctx.fillText('HOG', nearHogX, sheetBottom - 10);
    ctx.fillText('HOG', farHogX, sheetBottom - 10);
    ctx.restore();

    ctx.strokeStyle = 'rgba(20, 48, 82, 0.54)';
    ctx.lineWidth = Math.max(1.6, scale * 0.027);
    const teeX = toScreenX(SHEET.teeX);
    const backX = toScreenX(SHEET.backLineX);
    ctx.beginPath();
    ctx.moveTo(teeX, sheetTop);
    ctx.lineTo(teeX, sheetBottom);
    ctx.moveTo(backX, sheetTop);
    ctx.lineTo(backX, sheetBottom);
    ctx.stroke();

    ctx.save();
    ctx.font = `800 ${Math.max(10.5, Math.round(scale * 0.155))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(20, 48, 82, 0.60)';
    ctx.textAlign = 'center';
    ctx.fillText('BACK', backX + Math.max(17, scale * 0.30), sheetBottom - 10);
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
    ctx.lineWidth = Math.max(1.5, scale * 0.023);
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
    ctx.arc(cx, cy, Math.max(2.6, scale * 0.04), 0, Math.PI * 2);
    ctx.fillStyle = '#184B8A';
    ctx.fill();
  }

  drawHack(ctx, view, activeHackY = 0) {
    const { scale, toScreenX, toScreenY } = view;
    const hx = toScreenX(SHEET.hackX - 0.40);
    const cy = toScreenY(0);
    const padW = Math.max(8, scale * 0.19);
    const padH = Math.max(6, scale * 0.14);
    const offset = Math.max(10, scale * 0.26);

    ctx.save();
    // Highlight left/right hack foothold when player shifts hack stance
    const topSelected = activeHackY < -0.05;
    const botSelected = activeHackY > 0.05;
    ctx.fillStyle = topSelected ? '#334155' : '#1E2730';
    ctx.strokeStyle = topSelected ? '#FEF08A' : '#D4A13E';
    ctx.lineWidth = topSelected ? 2 : 1.4;
    ctx.fillRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);

    ctx.fillStyle = botSelected ? '#334155' : '#1E2730';
    ctx.strokeStyle = botSelected ? '#FEF08A' : '#D4A13E';
    ctx.lineWidth = botSelected ? 2 : 1.4;
    ctx.fillRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.restore();
  }

  // Smooth bilinearly-upscaled frost/polish map + continuous stone runner arcs + photographic wet-ice brush sheen
  drawFrostAndPolishLayer(ctx, view, pebbleMap, showIceMap = false) {
    const { scale, toScreenX, toScreenY, sheetTop, sheetBottom } = view;
    const sx0 = toScreenX(0);
    const sheetW = toScreenX(SHEET.length) - sx0;
    const sheetH = sheetBottom - sheetTop;

    // 1. Smooth offscreen frost seam texture (zero blocky grid cells!)
    this.ensureFrostCanvas();
    const img = this.frostCtx.createImageData(PEBBLE_GRID_X, PEBBLE_GRID_Y);
    const data = img.data;
    for (let i = 0; i < pebbleMap.frost.length; i++) {
      const frost = pebbleMap.frost[i];
      const polish = pebbleMap.polish[i];
      const p4 = i * 4;
      if (showIceMap && polish > 0.10) {
        data[p4] = 156;
        data[p4 + 1] = 222;
        data[p4 + 2] = 250;
        data[p4 + 3] = Math.min(115, Math.round(polish * 125));
      } else if (frost > (showIceMap ? 0.24 : 0.40)) {
        const a = showIceMap
          ? Math.min(105, Math.round((frost - 0.20) * 140))
          : Math.min(34, Math.round((frost - 0.40) * 62));
        data[p4] = showIceMap ? 140 : 178;
        data[p4 + 1] = showIceMap ? 186 : 208;
        data[p4 + 2] = 228;
        data[p4 + 3] = a;
      } else {
        data[p4 + 3] = 0;
      }
    }
    this.frostCtx.putImageData(img, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.frostCanvas, sx0, sheetTop, sheetW, sheetH);
    ctx.restore();

    // 2. Smooth continuous hairline stone runner ribbons
    if (pebbleMap.glideRibbons.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const curShot = pebbleMap.shotAge;

      for (let r = 0; r < pebbleMap.glideRibbons.length; r++) {
        const rib = pebbleMap.glideRibbons[r];
        if (rib.points.length < 2) continue;
        const age = Math.max(0, curShot - rib.shotId);
        const fade = age === 0 ? 0.30 : Math.max(0.07, 0.20 - age * 0.04);

        ctx.beginPath();
        ctx.moveTo(toScreenX(rib.points[0].x), toScreenY(rib.points[0].y));
        for (let i = 1; i < rib.points.length; i++) {
          ctx.lineTo(toScreenX(rib.points[i].x), toScreenY(rib.points[i].y));
        }
        ctx.strokeStyle = `rgba(116, 160, 190, ${fade.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.1, scale * 0.032);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Photographic tapered wet-ice brush trail:
    // Tapered polygon wash (feathered entry & exit, NO blunt cyan tube, NO regular transverse ribs!)
    if (pebbleMap.brushRibbons.length > 0) {
      ctx.save();
      const currentShot = pebbleMap.shotAge;

      for (let r = 0; r < pebbleMap.brushRibbons.length; r++) {
        const rib = pebbleMap.brushRibbons[r];
        const pts = rib.points;
        if (pts.length < 3) continue;
        const age = Math.max(0, currentShot - rib.shotId);
        const ageFade = age === 0 ? 1.0 : Math.max(0.12, 0.28 - age * 0.05);

        const buildTaperedBand = (widthMult) => {
          const left = [];
          const right = [];
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const prev = pts[Math.max(0, i - 1)];
            const next = pts[Math.min(pts.length - 1, i + 1)];
            const sx = toScreenX(p.x);
            const sy = toScreenY(p.y);
            const dx = toScreenX(next.x) - toScreenX(prev.x);
            const dy = toScreenY(next.y) - toScreenY(prev.y);
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;

            // Taper smoothly at entry (first 25%) and softly near broom head (last 8%)
            const t = i / (pts.length - 1);
            const taperIn = Math.min(1, t / 0.24);
            const taperOut = Math.min(1, (1 - t) / 0.08 + 0.35);
            const halfW = p.width * scale * widthMult * (0.28 + 0.72 * taperIn) * taperOut;

            left.push({ x: sx + nx * halfW, y: sy + ny * halfW });
            right.push({ x: sx - nx * halfW, y: sy - ny * halfW });
          }

          ctx.beginPath();
          ctx.moveTo(left[0].x, left[0].y);
          for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
          for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
          ctx.closePath();
        };

        // Pass A: Soft cool glacier melt refraction wash (feathered outer halo)
        buildTaperedBand(0.76);
        ctx.fillStyle = `rgba(110, 178, 218, ${(0.14 * ageFade).toFixed(3)})`;
        ctx.fill();

        // Pass B: Inner clarified wet-ice sheen
        buildTaperedBand(0.48);
        ctx.fillStyle = `rgba(68, 148, 198, ${(0.14 * ageFade).toFixed(3)})`;
        ctx.fill();

        // Pass C: Luminous translucent specular reflection (catches arena skylight)
        buildTaperedBand(0.26);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.34 * ageFade).toFixed(3)})`;
        ctx.fill();

        // Pass D: Subtle longitudinal & shallow-diagonal wet-broom polish fibers (organic, ZERO cross-ladder!)
        ctx.lineCap = 'round';
        for (let i = 3; i < pts.length - 2; i += 2) {
          const p0 = pts[i - 2];
          const p1 = pts[i + 1];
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

          const h = Math.sin((r * 131 + i) * 19.371) * 43758.5453;
          const j = h - Math.floor(h);
          const h2 = Math.sin((r * 59 + i) * 73.119) * 19231.73;
          const j2 = h2 - Math.floor(h2);

          const lateralOff = (j - 0.5) * pts[i].width * scale * 0.72;
          const diagTilt = (j2 - 0.5) * pts[i].width * scale * 0.38;
          const mx = (x0 + x1) * 0.5 + px * lateralOff;
          const my = (y0 + y1) * 0.5 + py * lateralOff;
          const streakLen = Math.max(9, scale * (0.22 + j * 0.24));

          ctx.strokeStyle =
            j2 > 0.35
              ? `rgba(255, 255, 255, ${(0.28 * ageFade).toFixed(3)})`
              : `rgba(42, 118, 166, ${(0.12 * ageFade).toFixed(3)})`;
          ctx.lineWidth = age === 0 ? 1.5 + j * 0.9 : 1.0;
          ctx.beginPath();
          ctx.moveTo(mx - ux * streakLen * 0.5 - px * diagTilt * 0.5, my - uy * streakLen * 0.5 - py * diagTilt * 0.5);
          ctx.lineTo(mx + ux * streakLen * 0.5 + px * diagTilt * 0.5, my + uy * streakLen * 0.5 + py * diagTilt * 0.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawMeasureCalipers(ctx, view, houseResult, allStones = []) {
    drawBrassCaliperMeasure(ctx, view, houseResult, allStones);
  }
}
