// Overhead curling rink renderer with heritage club character:
// - Cedar wood sideboards, stone hall perimeter, and overhead lamp pools
// - Layered translucent pebble ice with frost bands and glowing polished brush trails
// - Crisp official house rings (12-ft navy, 8-ft white, 4-ft crimson, button)
// - Hog lines, tee line, center line, hack footholds, 5-Rock FGZ shield zone, and end calipers

import { SHEET, TEAM_RED, TEAM_YELLOW, TEAM_INFO } from './rinkConfig.js';
import { PEBBLE_GRID_X, PEBBLE_GRID_Y } from './icePebbleMap.js';

export class RinkRenderer {
  constructor() {
    this.pebbleCanvas = null;
    this.pebblePattern = null;
  }

  ensurePebbleTexture() {
    if (this.pebbleCanvas) return;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 160, 160);

    // Deterministic frosted pebble droplets so the ice reads unmistakably as pebbled ice
    let seed = 13379;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 420; i++) {
      const x = next() * 160;
      const y = next() * 160;
      const r = 0.7 + next() * 1.4;
      g.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.38)' : 'rgba(130, 178, 206, 0.14)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    this.pebbleCanvas = c;
  }

  // Compute screen transform for the horizontal overhead sheet inside the viewport.
  // Keeps top 84px for the heritage scoreboard and bottom 88px for the tactical console.
  computeViewport(canvasWidth, canvasHeight, cameraMode = 'full', focusX = SHEET.teeX) {
    const topBar = 84;
    const bottomBar = 88;
    const padX = 28;
    const padY = 26;
    const availW = Math.max(320, canvasWidth - padX * 2);
    const availH = Math.max(200, canvasHeight - topBar - bottomBar - padY * 2);

    let viewMinX = 0.1;
    let viewMaxX = SHEET.length;

    if (cameraMode === 'house') {
      // Dramatic overhead house & FGZ camera: fills viewport height with huge crisp rings & stones
      viewMinX = 10.6;
      viewMaxX = 20.8;
    } else if (cameraMode === 'follow') {
      const span = 13.5;
      const half = span * 0.5;
      let cx = Math.max(half + 0.1, Math.min(SHEET.length - half + 0.1, focusX + 1.8));
      viewMinX = cx - half;
      viewMaxX = cx + half;
    }

    const spanX = viewMaxX - viewMinX;
    const scaleX = availW / spanX;
    const scaleY = availH / (SHEET.width + 0.45);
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

    // 1. Stone & timber hall floor surround with warm curling club character
    const hallGrad = ctx.createLinearGradient(0, topBar, 0, height - bottomBar);
    hallGrad.addColorStop(0, '#1B252B');
    hallGrad.addColorStop(0.22, '#24323A');
    hallGrad.addColorStop(0.5, '#1D2930');
    hallGrad.addColorStop(0.78, '#24323A');
    hallGrad.addColorStop(1, '#161F25');
    ctx.fillStyle = hallGrad;
    ctx.fillRect(0, topBar, width, height - topBar - bottomBar);

    // Timber walkway planks and spectator gallery along top & bottom of sheet
    this.drawHallArchitecture(ctx, view, width, height, venue);

    const sx0 = toScreenX(0);
    const sx1 = toScreenX(SHEET.length);
    const sheetW = sx1 - sx0;
    const sheetH = sheetBottom - sheetTop;

    // 2. Heritage cedar wooden sideboards & bumpers
    const borderThick = Math.max(12, scale * 0.30);
    ctx.save();
    ctx.fillStyle = venue ? venue.woodTone : '#6C472E';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18;
    ctx.fillRect(
      sx0 - borderThick,
      sheetTop - borderThick,
      sheetW + borderThick * 2,
      sheetH + borderThick * 2
    );
    ctx.restore();

    // Brass corner brackets & wood grain highlight on boards
    ctx.strokeStyle = '#A9784F';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      sx0 - borderThick + 2,
      sheetTop - borderThick + 2,
      sheetW + borderThick * 2 - 4,
      sheetH + borderThick * 2 - 4
    );

    // Inner dark foam bumper strip
    ctx.strokeStyle = '#1D252C';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx0 - 2, sheetTop - 2, sheetW + 4, sheetH + 4);

    // 3. Clip to ice surface and render deep translucent ice + painted markings
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sheetTop, sheetW, sheetH);
    ctx.clip();

    // Base cold ice gradient
    const iceGrad = ctx.createLinearGradient(0, sheetTop, 0, sheetBottom);
    const tint = venue ? venue.iceTint : '#E5F2F8';
    iceGrad.addColorStop(0, '#CFE4EF');
    iceGrad.addColorStop(0.14, tint);
    iceGrad.addColorStop(0.5, '#F2FAFD');
    iceGrad.addColorStop(0.86, tint);
    iceGrad.addColorStop(1, '#C9DFEB');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(sx0, sheetTop, sheetW, sheetH);

    // Subtle overhead arena lamp reflections (gives rink depth and polish)
    const lampPositions = [3.6, 8.8, 13.8, 18.2];
    for (let i = 0; i < lampPositions.length; i++) {
      const lx = toScreenX(lampPositions[i]);
      const ly = toScreenY(0);
      const rad = scale * 2.8;
      const lg = ctx.createRadialGradient(lx, ly, rad * 0.1, lx, ly, rad);
      lg.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - rad, sheetTop, rad * 2, sheetH);
    }

    // Painted sheet crest / club watermark beneath the ice (between hog lines)
    this.drawIceCrest(ctx, toScreenX(8.8), toScreenY(0), scale, venue);

    // 4. Official under-ice lines & giant house rings
    this.drawSheetLines(ctx, view, rulesContext);
    this.drawHouseRings(ctx, view);
    this.drawHack(ctx, view);

    // 5. Pebble grain overlay
    if (this.pebbleCanvas) {
      if (!this.pebblePattern) {
        this.pebblePattern = ctx.createPattern(this.pebbleCanvas, 'repeat');
      }
      ctx.fillStyle = this.pebblePattern;
      ctx.fillRect(sx0, sheetTop, sheetW, sheetH);
    }

    // 6. Living Pebble Ice: Frost patches & Polished Brush Trails
    if (pebbleMap) {
      this.drawFrostAndPolishLayer(ctx, view, pebbleMap);
    }

    // 7. Subtle ice edge bevel shadow
    const edgeTop = ctx.createLinearGradient(0, sheetTop, 0, sheetTop + 14);
    edgeTop.addColorStop(0, 'rgba(18, 40, 60, 0.28)');
    edgeTop.addColorStop(1, 'rgba(18, 40, 60, 0)');
    ctx.fillStyle = edgeTop;
    ctx.fillRect(sx0, sheetTop, sheetW, 14);

    const edgeBot = ctx.createLinearGradient(0, sheetBottom - 14, 0, sheetBottom);
    edgeBot.addColorStop(0, 'rgba(18, 40, 60, 0)');
    edgeBot.addColorStop(1, 'rgba(18, 40, 60, 0.28)');
    ctx.fillStyle = edgeBot;
    ctx.fillRect(sx0, sheetBottom - 14, sheetW, 14);

    ctx.restore();

    // Brass sheet plaque along the top cedar sideboard
    this.drawBoardPlaques(ctx, view, venue, rulesContext);
  }

  drawIceCrest(ctx, cx, cy, scale, venue) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.13;
    ctx.strokeStyle = '#1B4D89';
    ctx.fillStyle = '#1B4D89';
    ctx.lineWidth = Math.max(1.5, scale * 0.05);

    const r = scale * 1.12;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    // Crossed brooms emblem inside crest
    ctx.lineWidth = Math.max(2, scale * 0.065);
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.moveTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.stroke();

    ctx.font = `700 ${Math.max(11, Math.round(scale * 0.31))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const title = venue ? venue.name.toUpperCase() : 'PEBBLELINE CURLING CLUB';
    ctx.fillText(title, 0, -r * 1.24);
    ctx.font = `600 ${Math.max(9, Math.round(scale * 0.22))}px "Trebuchet MS", sans-serif`;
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
      ctx.fillStyle = 'rgba(217, 164, 65, 0.08)';
      ctx.fillRect(fgzLeft, sheetTop, fgzRight - fgzLeft, sheetBottom - sheetTop);
      ctx.font = `700 ${Math.max(10, Math.round(scale * 0.22))}px "Trebuchet MS", sans-serif`;
      ctx.fillStyle = 'rgba(138, 92, 12, 0.62)';
      ctx.textAlign = 'center';
      ctx.fillText('FREE GUARD ZONE (5-ROCK RULE ACTIVE)', (fgzLeft + toScreenX(SHEET.teeX - SHEET.houseRadii.twelve)) * 0.5 + scale * 0.8, sheetTop + Math.max(14, scale * 0.34));
      ctx.restore();
    }

    // Center line (crisp ice navy)
    ctx.strokeStyle = 'rgba(26, 68, 118, 0.48)';
    ctx.lineWidth = Math.max(1.5, scale * 0.032);
    ctx.beginPath();
    ctx.moveTo(toScreenX(SHEET.hackX - 0.8), toScreenY(0));
    ctx.lineTo(toScreenX(SHEET.backLineX + 0.8), toScreenY(0));
    ctx.stroke();

    // Near & Far Hog lines (thick crimson under-ice bands)
    const hogW = Math.max(4, scale * 0.12);
    ctx.fillStyle = 'rgba(196, 43, 38, 0.72)';
    const nearHogX = toScreenX(SHEET.nearHogX);
    const farHogX = toScreenX(SHEET.farHogX);
    ctx.fillRect(nearHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);
    ctx.fillRect(farHogX - hogW * 0.5, sheetTop, hogW, sheetBottom - sheetTop);

    // Subtle HOG labels inside ice
    ctx.save();
    ctx.font = `700 ${Math.max(9, Math.round(scale * 0.20))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(155, 34, 30, 0.65)';
    ctx.textAlign = 'center';
    ctx.fillText('HOG', nearHogX, sheetBottom - 8);
    ctx.fillText('HOG', farHogX, sheetBottom - 8);
    ctx.restore();

    // Tee line & Back line
    ctx.strokeStyle = 'rgba(24, 52, 86, 0.55)';
    ctx.lineWidth = Math.max(1.5, scale * 0.035);
    const teeX = toScreenX(SHEET.teeX);
    const backX = toScreenX(SHEET.backLineX);
    ctx.beginPath();
    ctx.moveTo(teeX, sheetTop);
    ctx.lineTo(teeX, sheetBottom);
    ctx.moveTo(backX, sheetTop);
    ctx.lineTo(backX, sheetBottom);
    ctx.stroke();

    // Back line label
    ctx.save();
    ctx.font = `700 ${Math.max(9, Math.round(scale * 0.18))}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = 'rgba(24, 52, 86, 0.52)';
    ctx.textAlign = 'center';
    ctx.fillText('BACK', backX + Math.max(14, scale * 0.34), sheetBottom - 8);
    ctx.restore();
  }

  drawHouseRings(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const cx = toScreenX(SHEET.teeX);
    const cy = toScreenY(0);

    // 12-foot outer ring (Deep Royal Navy)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.twelve * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#1B4D89';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, scale * 0.03);
    ctx.strokeStyle = 'rgba(14, 38, 68, 0.7)';
    ctx.stroke();

    // 8-foot ring (Crisp Ice White)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.eight * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#F2F9FD';
    ctx.fill();
    ctx.strokeStyle = 'rgba(27, 77, 137, 0.28)';
    ctx.stroke();

    // 4-foot ring (Highland Crimson)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.four * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#C8322B';
    ctx.fill();
    ctx.strokeStyle = 'rgba(128, 22, 18, 0.45)';
    ctx.stroke();

    // Button (Crisp White + Pin Hole)
    ctx.beginPath();
    ctx.arc(cx, cy, SHEET.houseRadii.button * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#FAFEFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(27, 77, 137, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crosshairs cleanly drawn over house rings (just like real painted curling houses)
    const outerR = SHEET.houseRadii.twelve * scale;
    ctx.strokeStyle = 'rgba(16, 36, 58, 0.42)';
    ctx.lineWidth = Math.max(1.2, scale * 0.025);
    ctx.beginPath();
    ctx.moveTo(cx - outerR - scale * 0.35, cy);
    ctx.lineTo(cx + outerR + scale * 0.35, cy);
    ctx.moveTo(cx, cy - outerR - scale * 0.35);
    ctx.lineTo(cx, cy + outerR + scale * 0.35);
    ctx.stroke();

    // Pin dot
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, scale * 0.045), 0, Math.PI * 2);
    ctx.fillStyle = '#1B4D89';
    ctx.fill();
  }

  drawHack(ctx, view) {
    const { scale, toScreenX, toScreenY } = view;
    const hx = toScreenX(SHEET.hackX - 0.55);
    const cy = toScreenY(0);
    const padW = Math.max(6, scale * 0.22);
    const padH = Math.max(5, scale * 0.16);
    const offset = Math.max(7, scale * 0.24);

    ctx.save();
    ctx.fillStyle = '#252C33';
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 1.2;
    ctx.fillRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy - offset - padH * 0.5, padW, padH);
    ctx.fillRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.strokeRect(hx - padW * 0.5, cy + offset - padH * 0.5, padW, padH);
    ctx.restore();
  }

  drawFrostAndPolishLayer(ctx, view, pebbleMap) {
    const { scale, toScreenX, toScreenY } = view;
    const cellW = (SHEET.length / PEBBLE_GRID_X) * scale;
    const cellH = (SHEET.width / PEBBLE_GRID_Y) * scale;

    // 1. Subtle crystalline frost seams (zones with stronger curl & drag)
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

        if (frost > 0.34) {
          const alpha = Math.min(0.24, (frost - 0.34) * 0.38);
          ctx.fillStyle = `rgba(176, 212, 232, ${alpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.8, cellH + 0.8);
        }
        if (polish > 0.08) {
          const pAlpha = Math.min(0.32, polish * 0.34);
          ctx.fillStyle = `rgba(125, 220, 255, ${pAlpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, cellW + 0.8, cellH + 0.8);
        }
      }
    }
    ctx.restore();

    // 2. Subtle frosted glide tracks carved by passing stones
    if (pebbleMap.glideTracks.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < pebbleMap.glideTracks.length; i++) {
        const tr = pebbleMap.glideTracks[i];
        ctx.strokeStyle =
          tr.swept > 0.2
            ? 'rgba(255, 255, 255, 0.36)'
            : 'rgba(130, 175, 204, 0.22)';
        ctx.lineWidth = Math.max(2, scale * 0.14);
        ctx.beginPath();
        ctx.moveTo(toScreenX(tr.x0), toScreenY(tr.y0));
        ctx.lineTo(toScreenX(tr.x1), toScreenY(tr.y1));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Prominent glossy brush trails from sweeping (smooth glazed ice lane + crisp cross-bristle sheen)
    if (pebbleMap.brushStrokes.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const currentShot = pebbleMap.shotAge;

      // Pass A: Soft cool-cyan glazed melt lane
      for (let i = 0; i < pebbleMap.brushStrokes.length; i++) {
        const b = pebbleMap.brushStrokes[i];
        const age = Math.max(0, currentShot - (b.shotId ?? 0));
        const ageFade = age === 0 ? 1.0 : Math.max(0.24, 0.56 - age * 0.10);
        const x0 = toScreenX(b.x0);
        const y0 = toScreenY(b.y0);
        const x1 = toScreenX(b.x1);
        const y1 = toScreenY(b.y1);
        const w = Math.max(8, b.width * scale * (age === 0 ? 1.25 : 0.92));

        ctx.strokeStyle = `rgba(56, 189, 248, ${((0.18 + b.intensity * 0.24) * ageFade).toFixed(3)})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Pass B: Luminous specular ice sheen + angled bristle scrub marks on fresh trail
      for (let i = 0; i < pebbleMap.brushStrokes.length; i++) {
        const b = pebbleMap.brushStrokes[i];
        const age = Math.max(0, currentShot - (b.shotId ?? 0));
        const ageFade = age === 0 ? 1.0 : Math.max(0.18, 0.45 - age * 0.08);
        const x0 = toScreenX(b.x0);
        const y0 = toScreenY(b.y0);
        const x1 = toScreenX(b.x1);
        const y1 = toScreenY(b.y1);
        const w = Math.max(4, b.width * scale * 0.52);

        ctx.strokeStyle = `rgba(255, 255, 255, ${((0.46 + b.intensity * 0.40) * ageFade).toFixed(3)})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Crisp diagonal broom-bristle strokes perpendicular to glide
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const px = (-dy / len) * (w * 0.95);
        const py = (dx / len) * (w * 0.95);
        const tilt = ((b.phase % 2 === 0 ? 1 : -1) * 0.18);
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;

        ctx.strokeStyle = `rgba(240, 251, 255, ${((0.42 + b.intensity * 0.44) * ageFade).toFixed(3)})`;
        ctx.lineWidth = age === 0 ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(mx - px + dx * tilt, my - py + dy * tilt);
        ctx.lineTo(mx + px - dx * tilt, my + py - dy * tilt);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawHallArchitecture(ctx, view, width, height, venue) {
    const { topBar, bottomBar, sheetTop, sheetBottom } = view;
    const topSpace = sheetTop - topBar;
    const botSpace = height - bottomBar - sheetBottom;

    ctx.save();
    // Subtle warm timber wall planks above & below rink
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.05)';
    ctx.lineWidth = 1;
    for (let y = topBar + 16; y < height - bottomBar; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Warm overhead club sconce glow pools along the walkways
    const lampXs = [150, 440, 760, 1080];
    for (let i = 0; i < lampXs.length; i++) {
      const lx = lampXs[i];
      if (topSpace > 36) {
        const gTop = ctx.createRadialGradient(lx, topBar + 12, 4, lx, topBar + 12, 130);
        gTop.addColorStop(0, 'rgba(251, 211, 141, 0.14)');
        gTop.addColorStop(1, 'rgba(251, 211, 141, 0)');
        ctx.fillStyle = gTop;
        ctx.fillRect(lx - 130, topBar, 260, topSpace);
      }
      if (botSpace > 36) {
        const gBot = ctx.createRadialGradient(lx, height - bottomBar - 12, 4, lx, height - bottomBar - 12, 130);
        gBot.addColorStop(0, 'rgba(251, 211, 141, 0.12)');
        gBot.addColorStop(1, 'rgba(251, 211, 141, 0)');
        ctx.fillStyle = gBot;
        ctx.fillRect(lx - 130, sheetBottom, 260, botSpace);
      }
    }

    // Heritage timber spectator benches & club pennants when full-sheet framing leaves walkway room
    if (topSpace > 56) {
      const benchY = topBar + 16;
      const benchColors = ['#6D4830', '#5C3C27'];
      for (let i = 0; i < 4; i++) {
        const bx = 64 + i * 295;
        ctx.fillStyle = benchColors[i % 2];
        ctx.fillRect(bx, benchY, 210, 18);
        ctx.strokeStyle = '#9C6D46';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, benchY, 210, 18);
        // Brass seat slat highlight
        ctx.fillStyle = 'rgba(255, 240, 210, 0.12)';
        ctx.fillRect(bx + 3, benchY + 3, 204, 4);
      }

      // Club championship pennant banners mounted neatly below the timber benches
      const pennants = [
        { x: 110, label: 'KILSYTH 1884', col: '#991B1B' },
        { x: 520, label: venue ? venue.location.split('•')[0].trim().toUpperCase() : 'STIRLINGSHIRE', col: '#1E3A5F' },
        { x: 930, label: 'GRAND BONSPIEL', col: '#1E4638' },
      ];
      const py = benchY + 24;
      for (let i = 0; i < pennants.length; i++) {
        const p = pennants[i];
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.moveTo(p.x, py);
        ctx.lineTo(p.x + 112, py);
        ctx.lineTo(p.x + 124, py + 8);
        ctx.lineTo(p.x + 112, py + 16);
        ctx.lineTo(p.x, py + 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#D9A441';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#F7F3E9';
        ctx.font = '700 9px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, p.x + 8, py + 8.5);
      }
    }

    // Bottom walkway: red & yellow spare stone racks & brooms resting beside the boards
    if (botSpace > 56) {
      const rackY = height - bottomBar - 28;
      // Left cedar broom rack
      ctx.fillStyle = '#4B3222';
      ctx.fillRect(46, rackY, 180, 14);
      ctx.strokeStyle = '#8C6240';
      ctx.strokeRect(46, rackY, 180, 14);
      ctx.fillStyle = '#B8C4CC';
      ctx.font = '700 9px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SHEET B • PEBBLELINE HERITAGE ICE', 246, rackY + 10);

      // Right walkway granite reserve stone cradle
      const cradleX = width - 260;
      ctx.fillStyle = '#29353D';
      ctx.fillRect(cradleX, rackY - 2, 214, 18);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.35)';
      ctx.strokeRect(cradleX, rackY - 2, 214, 18);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(cradleX + 18 + i * 22, rackY + 7, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#64748B';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cradleX + 18 + i * 22, rackY + 7, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i < 2 ? '#D92B2B' : '#EFA915';
        ctx.fill();
      }
      ctx.fillStyle = '#9FC0B5';
      ctx.fillText('AILSA GRANITE', cradleX + 114, rackY + 10);
    }

    ctx.restore();
  }

  drawBoardPlaques(ctx, view, venue, rulesContext) {
    const { toScreenX, sheetTop, sheetBottom } = view;
    const plaqueY = sheetTop - 10;

    ctx.save();
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawTag = (x, label, accent = '#D9A441') => {
      const w = ctx.measureText(label).width + 16;
      const clampedX = Math.max(w * 0.5 + 16, Math.min(1280 - w * 0.5 - 16, x));
      ctx.fillStyle = '#162420';
      ctx.fillRect(clampedX - w * 0.5, plaqueY - 8, w, 16);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(clampedX - w * 0.5, plaqueY - 8, w, 16);
      ctx.fillStyle = '#F2EFE6';
      ctx.fillText(label, clampedX, plaqueY + 0.5);
    };

    if (venue) {
      drawTag(toScreenX(5.2), `${venue.name.toUpperCase()} • ${venue.iceSpeedLabel}`);
    }
    drawTag(toScreenX(SHEET.teeX), 'HOUSE • 12FT / 8FT / 4FT / BUTTON', '#7DD3FC');

    if (rulesContext && rulesContext.fgzActive) {
      drawTag(toScreenX(14.1), `5-ROCK FGZ • SHOT ${rulesContext.shotInEnd}/5`, '#EFA915');
    }

    // Bottom rail legend for Living Pebble Ice
    const footY = sheetBottom + 13;
    ctx.fillStyle = 'rgba(226, 240, 248, 0.78)';
    ctx.font = '600 10.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      'LIVING PEBBLE ICE: Polished cyan brush trails stay faster & straighter all end • Frost seams increase curl',
      Math.max(40, toScreenX(0.5)),
      footY
    );
    ctx.restore();
  }

  // Precision brass caliper overlay drawn on the house when measuring end points
  drawMeasureCalipers(ctx, view, houseResult) {
    if (!houseResult || houseResult.rankedStones.length === 0) return;
    const { scale, toScreenX, toScreenY } = view;
    const cx = toScreenX(SHEET.teeX);
    const cy = toScreenY(0);

    ctx.save();
    const topCount = Math.min(3, houseResult.rankedStones.length);
    for (let i = 0; i < topCount; i++) {
      const st = houseResult.rankedStones[i];
      const sx = toScreenX(st.x);
      const sy = toScreenY(st.y);
      const rPx = st.centerDist * scale;
      const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;
      const color = isScoring ? '#FDE047' : 'rgba(226, 238, 248, 0.65)';

      // Concentric brass measuring arc
      ctx.strokeStyle = color;
      ctx.lineWidth = isScoring ? 2.2 : 1.3;
      ctx.setLineDash(isScoring ? [6, 4] : [3, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Radius arm from pin to stone
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // Distance tag positioned radially outside each stone so tags never collide
      const ang = Math.atan2(sy - cy, sx - cx);
      const offsetDist = rPx + 26;
      const lx = cx + Math.cos(ang) * offsetDist;
      const ly = cy + Math.sin(ang) * offsetDist + (i === 1 ? -14 : i === 2 ? 14 : 0);
      const tag = `#${i + 1} ${st.cmFromPin}cm`;
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(tag).width + 12;
      ctx.fillStyle = isScoring ? 'rgba(20, 38, 30, 0.94)' : 'rgba(18, 28, 38, 0.88)';
      ctx.fillRect(lx - tw * 0.5, ly - 9, tw, 18);
      ctx.strokeStyle = st.team === TEAM_RED ? TEAM_INFO[TEAM_RED].primary : TEAM_INFO[TEAM_YELLOW].primary;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lx - tw * 0.5, ly - 9, tw, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, lx, ly);
    }
    ctx.restore();
  }
}
