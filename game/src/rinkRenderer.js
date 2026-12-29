// Overhead curling rink renderer with Scottish heritage club architecture:
// - Full-height tactical sheet framing with adjacent club sheets, cedar dividers & stone racks
// - Fine micro-pebble ice surface with overhead lamp reflections and frost-seam visibility
// - Multi-layered organic ice-sheen brush trails (melt gloss, specular sheen, criss-cross bristles)
// - Official under-ice painted lines, crisp house rings, hack footholds, and 5-Rock FGZ indicator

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

    // Fine high-frequency frozen water droplets (subtle specular sheen, never dusty on rings)
    let seed = 13379;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 460; i++) {
      const x = next() * 128;
      const y = next() * 128;
      const r = 0.45 + next() * 0.55;
      g.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(130, 175, 205, 0.08)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    this.pebbleCanvas = c;
  }

  // Compute screen transform so the horizontal overhead sheet fills ~70% of the arena height.
  computeViewport(canvasWidth, canvasHeight, cameraMode = 'full', focusX = SHEET.teeX) {
    const topBar = 88;
    const bottomBar = 84;
    const padX = 20;
    const padY = 18;
    const availW = Math.max(320, canvasWidth - padX * 2);
    const availH = Math.max(200, canvasHeight - topBar - bottomBar - padY * 2);

    let viewMinX = 0.0;
    let viewMaxX = SHEET.length;

    if (cameraMode === 'house') {
      // Dramatic overhead house & FGZ framing: huge crisp rings, stones, and calipers
      viewMinX = SHEET.farHogX - 1.35;
      viewMaxX = SHEET.backLineX + 1.05;
    } else if (cameraMode === 'follow') {
      const span = 11.2;
      const half = span * 0.5;
      const cx = Math.max(half, Math.min(SHEET.length - half, focusX + 1.5));
      viewMinX = cx - half;
      viewMaxX = cx + half;
    }

    const spanX = viewMaxX - viewMinX;
    const scaleX = availW / spanX;
    const scaleY = availH / (SHEET.width + 0.35);
    const scale = Math.min(scaleX, scaleY);

    const sheetPxW = spanX * scale;
    const sheetPxH = SHEET.width * scale;
    const originX = (canvasWidth - sheetPxW) * 0.5 - viewMinX * scale;
    const centerY = topBar + (canvasHeight - topBar - bottomBar) * 0.5;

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
    const { scale, toScreenX, toScreenY, sheetTop, sheetBottom, topBar, bottomBar } = view;

    // 1. Multi-sheet Scottish curling hall surround (adjacent sheets, slate walkways, cedar dividers)
    this.drawHallArchitecture(ctx, view, width, height, venue);

    const sx0 = toScreenX(0);
    const sx1 = toScreenX(SHEET.length);
    const sheetW = sx1 - sx0;
    const sheetH = sheetBottom - sheetTop;

    // 2. Heritage cedar wooden sideboards with warm wood grain & brass corner caps
    const borderThick = Math.max(13, scale * 0.24);
    ctx.save();
    ctx.fillStyle = venue ? venue.woodTone : '#6B442A';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 16;
    ctx.fillRect(
      sx0 - borderThick,
      sheetTop - borderThick,
      sheetW + borderThick * 2,
      sheetH + borderThick * 2
    );
    ctx.restore();

    // Subtle timber bevel & brass rail inlay
    ctx.strokeStyle = '#B88952';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(
      sx0 - borderThick + 2,
      sheetTop - borderThick + 2,
      sheetW + borderThick * 2 - 4,
      sheetH + borderThick * 2 - 4
    );

    // Dark rubber bumper gutter directly bordering ice
    ctx.strokeStyle = '#182127';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx0 - 2, sheetTop - 2, sheetW + 4, sheetH + 4);

    // 3. Clip to main ice sheet surface
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sheetTop, sheetW, sheetH);
    ctx.clip();

    // Deep flooded glacier-ice base gradient
    const iceGrad = ctx.createLinearGradient(0, sheetTop, 0, sheetBottom);
    const tint = venue ? venue.iceTint : '#E6F3F9';
    iceGrad.addColorStop(0, '#D1E4EE');
    iceGrad.addColorStop(0.10, tint);
    iceGrad.addColorStop(0.50, '#F5FBFE');
    iceGrad.addColorStop(0.90, tint);
    iceGrad.addColorStop(1, '#CCE0EC');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(sx0, sheetTop, sheetW, sheetH);

    // Overhead warm-white club skylight reflection pools
    const lampPositions = [2.8, 7.1, 11.4, 15.2];
    for (let i = 0; i < lampPositions.length; i++) {
      const lx = toScreenX(lampPositions[i]);
      const ly = toScreenY(0);
      const rad = scale * 2.9;
      const lg = ctx.createRadialGradient(lx, ly, rad * 0.08, lx, ly, rad);
      lg.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      lg.addColorStop(0.65, 'rgba(255, 255, 255, 0.07)');
      lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - rad, sheetTop, rad * 2, sheetH);
    }

    // Subtle under-ice club crest watermark between near & far hog lines
    this.drawIceCrest(ctx, toScreenX((SHEET.nearHogX + SHEET.farHogX) * 0.5), toScreenY(0), scale, venue);

    // 4. Official under-ice lines, giant house rings & delivery hack
    this.drawSheetLines(ctx, view, rulesContext);
    this.drawHouseRings(ctx, view);
    this.drawHack(ctx, view);

    // 5. Fine wet-ice micro-pebble grain overlay
    if (this.pebbleCanvas) {
      if (!this.pebblePattern) {
        this.pebblePattern = ctx.createPattern(this.pebbleCanvas, 'repeat');
      }
      ctx.fillStyle = this.pebblePattern;
      ctx.fillRect(sx0, sheetTop, sheetW, sheetH);
    }

    // 6. Living Pebble Ice: Frost seams, continuous glide tracks, organic specular brush trails
    if (pebbleMap) {
      this.drawFrostAndPolishLayer(ctx, view, pebbleMap, Boolean(rulesContext && rulesContext.showIceMap));
    }

    // 7. Crisp inner-board shadow bevel for physical ice depth
    const edgeTop = ctx.createLinearGradient(0, sheetTop, 0, sheetTop + 14);
    edgeTop.addColorStop(0, 'rgba(16, 36, 56, 0.26)');
    edgeTop.addColorStop(1, 'rgba(16, 36, 56, 0)');
    ctx.fillStyle = edgeTop;
    ctx.fillRect(sx0, sheetTop, sheetW, 14);

    const edgeBot = ctx.createLinearGradient(0, sheetBottom - 14, 0, sheetBottom);
    edgeBot.addColorStop(0, 'rgba(16, 36, 56, 0)');
    edgeBot.addColorStop(1, 'rgba(16, 36, 56, 0.26)');
    ctx.fillStyle = edgeBot;
    ctx.fillRect(sx0, sheetBottom - 14, sheetW, 14);

    ctx.restore();

    // Brass club plaque mounted cleanly on top cedar sideboard
    this.drawBoardPlaques(ctx, view, venue, rulesContext);
  }

  drawHallArchitecture(ctx, view, width, height, venue) {
    const { topBar, bottomBar, sheetTop, sheetBottom, scale, toScreenX } = view;
    const playH = height - topBar - bottomBar;

    ctx.save();
    // Base cold curling-arena slate surround
    const hallGrad = ctx.createLinearGradient(0, topBar, 0, height - bottomBar);
    hallGrad.addColorStop(0, '#18242B');
    hallGrad.addColorStop(0.5, '#1D2B33');
    hallGrad.addColorStop(1, '#141E24');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, topBar, width, playH);

    // Subtle timber roof-truss shadow bands spanning the hall
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let x = 90; x < width; x += 260) {
      ctx.fillRect(x, topBar, 38, playH);
    }

    const topSpace = sheetTop - topBar;
    const botSpace = height - bottomBar - sheetBottom;

    // Top gallery: glimpse of adjacent Sheet A ice surface + stone walkway divider + club plaque
    if (topSpace > 24) {
      const adjH = Math.max(12, topSpace - 24);
      const adjGrad = ctx.createLinearGradient(0, topBar, 0, topBar + adjH);
      adjGrad.addColorStop(0, '#2B4250');
      adjGrad.addColorStop(1, '#395566');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(0, topBar, width, adjH);

      // Faint adjacent house arc peeking into Sheet A for real multi-sheet club scale
      const adjHouseX = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topBar, width, adjH);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(adjHouseX, topBar - scale * 1.15, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(27, 77, 137, 0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(adjHouseX, topBar - scale * 1.15, SHEET.houseRadii.eight * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(240, 248, 255, 0.14)';
      ctx.fill();
      // Adjacent hog lines
      ctx.fillStyle = 'rgba(196, 43, 38, 0.22)';
      ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, topBar, 6, adjH);
      ctx.fillRect(toScreenX(SHEET.farHogX) - 3, topBar, 6, adjH);
      ctx.restore();

      // Cedar board dividing Sheet A from the Sheet B rubber walkway
      ctx.fillStyle = '#4B3221';
      ctx.fillRect(0, topBar + adjH, width, 6);
      ctx.fillStyle = '#8F633C';
      ctx.fillRect(0, topBar + adjH + 1, width, 1.5);

      // Sheet A brass number marker
      ctx.fillStyle = 'rgba(226, 238, 248, 0.42)';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHEET A', 24, topBar + Math.min(18, adjH * 0.55));
    }

    // Bottom gallery: adjacent Sheet C ice + recessed Ailsa granite stone racks near the hack
    if (botSpace > 24) {
      const startY = sheetBottom + 20;
      const adjH = Math.max(10, height - bottomBar - startY);
      const adjGrad = ctx.createLinearGradient(0, startY, 0, height - bottomBar);
      adjGrad.addColorStop(0, '#365060');
      adjGrad.addColorStop(1, '#263B47');
      ctx.fillStyle = adjGrad;
      ctx.fillRect(0, startY, width, adjH);

      // Faint Sheet C house & hog lines
      const adjHouseX = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, startY, width, adjH);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(adjHouseX, height - bottomBar + scale * 1.15, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(27, 77, 137, 0.24)';
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 43, 38, 0.22)';
      ctx.fillRect(toScreenX(SHEET.nearHogX) - 3, startY, 6, adjH);
      ctx.fillRect(toScreenX(SHEET.farHogX) - 3, startY, 6, adjH);
      ctx.restore();

      // Cedar board dividing walkway from Sheet C
      ctx.fillStyle = '#4B3221';
      ctx.fillRect(0, startY - 4, width, 6);
      ctx.fillStyle = '#8F633C';
      ctx.fillRect(0, startY - 3, width, 1.5);

      // Compact brass sheet label & spare stone tray on bottom walkway
      ctx.fillStyle = 'rgba(226, 238, 248, 0.44)';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHEET C', 24, startY + Math.min(18, adjH * 0.55));

      // Granite spare stone cradle on right walkway
      const cradleW = 148;
      const cradleX = width - cradleW - 24;
      const cradleY = startY + Math.max(4, (adjH - 22) * 0.5);
      if (adjH >= 24) {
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
          ctx.fillStyle = i < 2 ? '#D92B2B' : '#EFA915';
          ctx.fill();
        }
        ctx.fillStyle = '#B8D0C7';
        ctx.font = '700 9px "Trebuchet MS", sans-serif';
        ctx.fillText('GRANITE', cradleX + 88, cradleY + 10.5);
      }
    }

    // Warm golden overhead hall sconce glow pools
    const lampXs = [190, 520, 840, 1140];
    for (let i = 0; i < lampXs.length; i++) {
      const lx = lampXs[i];
      const gTop = ctx.createRadialGradient(lx, topBar + 6, 4, lx, topBar + 6, 120);
      gTop.addColorStop(0, 'rgba(251, 211, 141, 0.14)');
      gTop.addColorStop(1, 'rgba(251, 211, 141, 0)');
      ctx.fillStyle = gTop;
      ctx.fillRect(lx - 120, topBar, 240, Math.max(10, topSpace));
    }

    ctx.restore();
  }

  drawIceCrest(ctx, cx, cy, scale, venue) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.11;
    ctx.strokeStyle = '#184B8A';
    ctx.fillStyle = '#184B8A';
    ctx.lineWidth = Math.max(1.6, scale * 0.045);

    const r = scale * 1.18;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    // Crossed curling brooms emblem
    ctx.lineWidth = Math.max(2.2, scale * 0.06);
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.44);
    ctx.lineTo(r * 0.44, r * 0.44);
    ctx.moveTo(r * 0.44, -r * 0.44);
    ctx.lineTo(-r * 0.44, r * 0.44);
    ctx.stroke();

    ctx.font = `700 ${Math.max(12, Math.round(scale * 0.28))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const title = venue ? venue.name.toUpperCase() : 'PEBBLELINE CURLING CLUB';
    ctx.fillText(title, 0, -r * 1.24);
    ctx.font = `600 ${Math.max(9, Math.round(scale * 0.19))}px "Trebuchet MS", sans-serif`;
    ctx.fillText('PEBBLELINE • EST. 1884', 0, r * 1.22);
    ctx.restore();
  }

  drawSheetLines(ctx, view, rulesContext) {
    const { scale, toScreenX, toScreenY, sheetTop, sheetBottom } = view;

    // 5-Rock Free Guard Zone subtle shaded cue when active (shots 1..5 of an end)
    if (rulesContext && rulesContext.fgzActive) {
      const fgzLeft = toScreenX(SHEET.farHogX);
      const fgzRight = toScreenX(SHEET.teeX);
      ctx.save();
      ctx.fillStyle = 'rgba(212, 161, 62, 0.075)';
      ctx.fillRect(fgzLeft, sheetTop, fgzRight - fgzLeft, sheetBottom - sheetTop);
      ctx.font = `700 ${Math.max(10.5, Math.round(scale * 0.19))}px "Trebuchet MS", sans-serif`;
      ctx.fillStyle = 'rgba(138, 92, 12, 0.68)';
      ctx.textAlign = 'center';
      ctx.fillText(
        'FREE GUARD ZONE',
        (fgzLeft + toScreenX(SHEET.teeX - SHEET.houseRadii.twelve)) * 0.5,
        sheetTop + Math.max(16, scale * 0.30)
      );
      ctx.restore();
    }

    // Center line (crisp ice navy)
    ctx.strokeStyle = 'rgba(24, 65, 114, 0.46)';
    ctx.lineWidth = Math.max(1.6, scale * 0.028);
    ctx.beginPath();
    ctx.moveTo(toScreenX(SHEET.hackX - 0.65), toScreenY(0));
    ctx.lineTo(toScreenX(SHEET.backLineX + 0.65), toScreenY(0));
    ctx.stroke();

    // Near & Far Hog lines (bold official under-ice crimson bands)
    const hogW = Math.max(5, scale * 0.11);
    ctx.fillStyle = 'rgba(196, 40, 36, 0.76)';
    const nearHogX = toScreenX(SHEET.nearHogX);
    const farHogX = toScreenX(SHEET.farHogX);
    ctx.fillRect(nearHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);
    ctx.fillRect(farHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);

    ctx.save();
    ctx.font = `700 ${Math.max(10, Math.round(scale * 0.18))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(155, 30, 26, 0.70)';
    ctx.textAlign = 'center';
    ctx.fillText('HOG', nearHogX, sheetBottom - 10);
    ctx.fillText('HOG', farHogX, sheetBottom - 10);
    ctx.restore();

    // Tee line & Back line
    ctx.strokeStyle = 'rgba(20, 48, 82, 0.54)';
    ctx.lineWidth = Math.max(1.6, scale * 0.03);
    const teeX = toScreenX(SHEET.teeX);
    const backX = toScreenX(SHEET.backLineX);
    ctx.beginPath();
    ctx.moveTo(teeX, sheetTop);
    ctx.lineTo(teeX, sheetBottom);
    ctx.moveTo(backX, sheetTop);
    ctx.lineTo(backX, sheetBottom);
    ctx.stroke();

    ctx.save();
    ctx.font = `700 ${Math.max(9.5, Math.round(scale * 0.165))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(20, 48, 82, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('BACK', backX + Math.max(16, scale * 0.32), sheetBottom - 10);
    ctx.restore();
  }

  drawHouseRings(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const cx = toScreenX(SHEET.teeX);
    const cy = toScreenY(0);

    // 12-foot outer ring (Rich Royal Navy under clear flooded ice)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#184B8A';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, scale * 0.025);
    ctx.strokeStyle = 'rgba(12, 34, 64, 0.72)';
    ctx.stroke();

    // 8-foot ring (Crisp Flooded Ice White)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.eight * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#F3FAFE';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 75, 138, 0.25)';
    ctx.stroke();

    // 4-foot ring (Highland Crimson)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.four * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#C92E28';
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 20, 16, 0.45)';
    ctx.stroke();

    // Button (Crisp White + Pin Hole)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.button * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#FCFEFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 75, 138, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Soft glossy overhead reflection sweeping diagonally across the house rings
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

    // Clean black-navy crosshairs over the rings
    const outerR = SHEET.houseRadii.twelve * scale;
    ctx.strokeStyle = 'rgba(14, 34, 56, 0.42)';
    ctx.lineWidth = Math.max(1.3, scale * 0.022);
    ctx.beginPath();
    ctx.moveTo(cx - outerR - scale * 0.30, cy);
    ctx.lineTo(cx + outerR + scale * 0.30, cy);
    ctx.moveTo(cx, cy - outerR - scale * 0.30);
    ctx.lineTo(cx, cy + outerR + scale * 0.30);
    ctx.stroke();

    // Center pin dot
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.5, scale * 0.042), 0, Math.PI * 2);
    ctx.fillStyle = '#184B8A';
    ctx.fill();
  }

  drawHack(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const hx = toScreenX(SHEET.hackX - 0.45);
    const cy = toScreenY(0);
    const padW = Math.max(8, scale * 0.20);
    const padH = Math.max(6, scale * 0.15);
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

    // 1. Subtle natural crystalline frost seams (higher visibility when Ice Map toggle [I] is active)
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

        if (frost > (showIceMap ? 0.24 : 0.38)) {
          const alpha = showIceMap
            ? Math.min(0.42, (frost - 0.20) * 0.58)
            : Math.min(0.18, (frost - 0.38) * 0.30);
          ctx.fillStyle = showIceMap
            ? `rgba(148, 190, 224, ${alpha.toFixed(3)})`
            : `rgba(184, 212, 232, ${alpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.9, cellH + 0.9);
        }
        if (polish > 0.12) {
          const pAlpha = showIceMap
            ? Math.min(0.36, polish * 0.42)
            : Math.min(0.14, polish * 0.16);
          ctx.fillStyle = `rgba(195, 235, 252, ${pAlpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.9, cellH + 0.9);
        }
      }
    }
    ctx.restore();

    // 2. Continuous hairline granite runner arcs carved by passing stones (zero broken dots)
    if (pebbleMap.glideTracks.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      const curShot = pebbleMap.shotAge;
      for (let i = 0; i < pebbleMap.glideTracks.length; i++) {
        const tr = pebbleMap.glideTracks[i];
        const age = Math.max(0, curShot - (tr.shotId ?? 0));
        const fade = age === 0 ? 0.52 : Math.max(0.12, 0.32 - age * 0.05);
        ctx.strokeStyle =
          tr.swept > 0.2
            ? `rgba(255, 255, 255, ${fade.toFixed(3)})`
            : `rgba(136, 174, 200, ${(fade * 0.65).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, scale * 0.042);
        ctx.beginPath();
        ctx.moveTo(toScreenX(tr.x0), toScreenY(tr.y0));
        ctx.lineTo(toScreenX(tr.x1), toScreenY(tr.y1));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Organic multi-layered ice-sheen brush trails:
    // Soft feathered melt lane + translucent glossy ice-sheen sweeps + delicate irregular bristle wisps
    if (pebbleMap.brushStrokes.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const currentShot = pebbleMap.shotAge;

      // Pass A: Wide feathered glacial melt wash (no hard tube edges)
      for (let i = 0; i < pebbleMap.brushStrokes.length; i++) {
        const b = pebbleMap.brushStrokes[i];
        const age = Math.max(0, currentShot - (b.shotId ?? 0));
        const ageFade = age === 0 ? 1.0 : Math.max(0.18, 0.48 - age * 0.09);
        const x0 = toScreenX(b.x0);
        const y0 = toScreenY(b.y0);
        const x1 = toScreenX(b.x1);
        const y1 = toScreenY(b.y1);
        const outerW = Math.max(18, b.width * scale * (age === 0 ? 1.50 : 1.15));

        ctx.strokeStyle = `rgba(116, 182, 222, ${((0.08 + b.intensity * 0.09) * ageFade).toFixed(3)})`;
        ctx.lineWidth = outerW;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Inner melted-ice clarity band
        ctx.strokeStyle = `rgba(74, 152, 204, ${((0.11 + b.intensity * 0.13) * ageFade).toFixed(3)})`;
        ctx.lineWidth = outerW * 0.56;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Pass B: Soft glossy wet-ice specular reflection ribbon
      for (let i = 0; i < pebbleMap.brushStrokes.length; i++) {
        const b = pebbleMap.brushStrokes[i];
        const age = Math.max(0, currentShot - (b.shotId ?? 0));
        const ageFade = age === 0 ? 1.0 : Math.max(0.15, 0.38 - age * 0.08);
        const x0 = toScreenX(b.x0);
        const y0 = toScreenY(b.y0);
        const x1 = toScreenX(b.x1);
        const y1 = toScreenY(b.y1);
        const sheenW = Math.max(7, b.width * scale * 0.52);

        ctx.strokeStyle = `rgba(255, 255, 255, ${((0.38 + b.intensity * 0.36) * ageFade).toFixed(3)})`;
        ctx.lineWidth = sheenW;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Pass C: Soft feathery broom-pad sweep arcs & brushed edge frost flecks (natural, non-mechanical)
      for (let i = 0; i < pebbleMap.brushStrokes.length; i++) {
        const b = pebbleMap.brushStrokes[i];
        const age = Math.max(0, currentShot - (b.shotId ?? 0));
        const ageFade = age === 0 ? 1.0 : Math.max(0.12, 0.30 - age * 0.06);
        const x0 = toScreenX(b.x0);
        const y0 = toScreenY(b.y0);
        const x1 = toScreenX(b.x1);
        const y1 = toScreenY(b.y1);
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const px = -uy;
        const py = ux;

        const h1 = Math.sin(b.phase * 12.9898) * 43758.5453;
        const j1 = h1 - Math.floor(h1);
        const h2 = Math.sin(b.phase * 78.233 + 1.7) * 19341.123;
        const j2 = h2 - Math.floor(h2);

        const halfSpan = Math.max(6, b.width * scale * (0.36 + j1 * 0.24));
        const mx = (x0 + x1) * 0.5 + px * (j1 - 0.5) * 6;
        const my = (y0 + y1) * 0.5 + py * (j1 - 0.5) * 6;
        const curveSign = j2 > 0.5 ? 1 : -1;

        // Soft curved pad-sweep feather across the wet ice
        ctx.strokeStyle = `rgba(255, 255, 255, ${((0.26 + b.intensity * 0.28) * ageFade).toFixed(3)})`;
        ctx.lineWidth = age === 0 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(mx - px * halfSpan, my - py * halfSpan);
        ctx.quadraticCurveTo(
          mx + ux * curveSign * (4 + j1 * 4),
          my + uy * curveSign * (4 + j1 * 4),
          mx + px * halfSpan,
          my + py * halfSpan
        );
        ctx.stroke();

        // Subtle cool-ice pressure edge shadow on every second stroke
        if (i % 2 === 0) {
          ctx.strokeStyle = `rgba(46, 126, 174, ${((0.10 + b.intensity * 0.12) * ageFade).toFixed(3)})`;
          ctx.lineWidth = age === 0 ? 1.4 : 0.9;
          ctx.beginPath();
          ctx.moveTo(mx - px * halfSpan * 0.85 - ux * 2, my - py * halfSpan * 0.85 - uy * 2);
          ctx.lineTo(mx + px * halfSpan * 0.85 - ux * 2, my + py * halfSpan * 0.85 - uy * 2);
          ctx.stroke();
        }

        // Delicate brushed snow-frost crystal flecks pushed to outer trail rims
        if (age === 0 && (i % 2 === 0 || j1 > 0.65)) {
          const rimSide = j2 > 0.5 ? 1 : -1;
          const fx = mx + px * rimSide * (halfSpan + 3 + j1 * 5);
          const fy = my + py * rimSide * (halfSpan + 3 + j1 * 5);
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.52 + b.intensity * 0.32).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.2 + j2 * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  drawBoardPlaques(ctx, view, venue, rulesContext) {
    const { toScreenX, sheetTop } = view;
    const plaqueY = sheetTop - 10;

    ctx.save();
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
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
      drawTag(toScreenX(4.4), `${venue.name.toUpperCase()} • ${venue.iceSpeedLabel}`);
    }

    if (rulesContext && rulesContext.fgzActive) {
      drawTag(toScreenX(SHEET.farHogX + 1.5), `5-ROCK FGZ • SHOT ${rulesContext.shotInEnd}/5`, '#EFA915');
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
