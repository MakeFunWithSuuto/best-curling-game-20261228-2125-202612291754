// Precision heritage brass curling measure instrument:
// Pivots from the center button pin with concentric dashed measuring arcs,
// a machined brass micrometer arm touching the #1 stone rim (edge distance),
// and smart non-overlapping distance badges that avoid ALL stones & prior tags.

import { SHEET, TEAM_RED, TEAM_YELLOW, TEAM_INFO } from './rinkConfig.js';

export function drawBrassCaliperMeasure(ctx, view, houseResult, allStones = []) {
  if (!houseResult || houseResult.rankedStones.length === 0) return;
  const { scale, toScreenX, toScreenY } = view;
  const cx = toScreenX(SHEET.teeX);
  const cy = toScreenY(0);

  ctx.save();
  const topCount = Math.min(3, houseResult.rankedStones.length);

  // 1. Concentric brass sweep arcs from button pin to each contested stone's closest rim
  for (let i = topCount - 1; i >= 0; i--) {
    const st = houseResult.rankedStones[i];
    const rPx = Math.max(8, st.edgeDist * scale);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;

    ctx.strokeStyle = isScoring ? 'rgba(250, 204, 21, 0.90)' : 'rgba(226, 238, 248, 0.68)';
    ctx.lineWidth = isScoring ? 2.4 : 1.5;
    ctx.setLineDash(isScoring ? [7, 4] : [3, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 2. Articulated brushed-brass measuring bar from center pin to #1 Shot Rock rim
  const closest = houseResult.rankedStones[0];
  const sx0 = toScreenX(closest.x);
  const sy0 = toScreenY(closest.y);
  const ang0 = Math.atan2(sy0 - cy, sx0 - cx);
  const barLen = Math.max(18, closest.edgeDist * scale);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang0);

  ctx.fillStyle = 'rgba(10, 20, 30, 0.36)';
  ctx.fillRect(0, -2, barLen, 7.5);

  const brassGrad = ctx.createLinearGradient(0, -4, 0, 4);
  brassGrad.addColorStop(0, '#FEF08A');
  brassGrad.addColorStop(0.5, '#D4A13E');
  brassGrad.addColorStop(1, '#855C16');
  ctx.fillStyle = brassGrad;
  ctx.fillRect(0, -3.6, barLen, 7.2);
  ctx.strokeStyle = '#291D0A';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, -3.6, barLen, 7.2);

  // Sliding pointer tip touching the granite striking band
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(barLen, 0);
  ctx.lineTo(barLen - 10, -6);
  ctx.lineTo(barLen - 10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Thin brass sightlines to #2 and #3
  for (let i = 1; i < topCount; i++) {
    const st = houseResult.rankedStones[i];
    const sx = toScreenX(st.x);
    const sy = toScreenY(st.y);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;
    ctx.strokeStyle = isScoring ? 'rgba(253, 224, 71, 0.80)' : 'rgba(226, 238, 248, 0.60)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }

  // Center pin brass pivot dial
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(7.5, scale * 0.105), 0, Math.PI * 2);
  ctx.fillStyle = '#D4A13E';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1E293B';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(3.2, scale * 0.044), 0, Math.PI * 2);
  ctx.fillStyle = '#FEF9C3';
  ctx.fill();

  // Collect screen-space bounding boxes of all active stones so badges NEVER obscure any rock!
  const stoneBoxes = [];
  const stoneR = SHEET.stoneRadius * scale + 6;
  const stonesToAvoid = allStones.length > 0 ? allStones : houseResult.rankedStones;
  for (let i = 0; i < stonesToAvoid.length; i++) {
    const s = stonesToAvoid[i];
    if (s.active === false) continue;
    stoneBoxes.push({ x: toScreenX(s.x), y: toScreenY(s.y), r: stoneR });
  }

  // 3. Smart non-overlapping callout badges (reporting edge cm matching brass caliper rim)
  const placedBoxes = [];
  for (let i = 0; i < topCount; i++) {
    const st = houseResult.rankedStones[i];
    const sx = toScreenX(st.x);
    const sy = toScreenY(st.y);
    const baseAng = Math.atan2(sy - cy, sx - cx);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;

    const tag = `#${i + 1} • ${st.cmFromPin}cm`;
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(tag).width + 18;
    const th = 22;

    const angleOffsets = [0, 0.55, -0.55, 1.05, -1.05, 1.65, -1.65, Math.PI];
    const dists = [stoneR + 28, stoneR + 48];
    let bestX = sx + Math.cos(baseAng) * (stoneR + 30);
    let bestY = sy + Math.sin(baseAng) * (stoneR + 30);
    let bestPenalty = Infinity;

    for (let d = 0; d < dists.length; d++) {
      for (let a = 0; a < angleOffsets.length; a++) {
        const ang = baseAng + angleOffsets[a];
        const candX = sx + Math.cos(ang) * dists[d];
        const candY = sy + Math.sin(ang) * dists[d];
        let penalty = d * 10 + Math.abs(angleOffsets[a]) * 5;

        // Avoid screen edges & HUD bars
        if (candY < view.sheetTop + 20 || candY > view.sheetBottom - 20) penalty += 500;
        if (candX < 410 || candX > (view.canvasWidth || 1280) - tw * 0.5 - 12) penalty += 300;

        // Avoid overlapping ANY active stone
        for (let k = 0; k < stoneBoxes.length; k++) {
          const sb = stoneBoxes[k];
          const dx = Math.max(0, Math.abs(candX - sb.x) - tw * 0.5);
          const dy = Math.max(0, Math.abs(candY - sb.y) - th * 0.5);
          if (Math.hypot(dx, dy) < sb.r) penalty += 1000;
        }

        // Avoid overlapping prior badges
        for (let p = 0; p < placedBoxes.length; p++) {
          const b = placedBoxes[p];
          if (Math.abs(candX - b.x) < (tw + b.w) * 0.5 + 6 && Math.abs(candY - b.y) < (th + b.h) * 0.5 + 6) {
            penalty += 800;
          }
        }

        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestX = candX;
          bestY = candY;
        }
      }
    }

    placedBoxes.push({ x: bestX, y: bestY, w: tw, h: th });

    // Crisp leader line from stone edge to callout tag
    const leadAng = Math.atan2(bestY - sy, bestX - sx);
    ctx.strokeStyle = isScoring ? '#FDE047' : '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(leadAng) * (SHEET.stoneRadius * scale), sy + Math.sin(leadAng) * (SHEET.stoneRadius * scale));
    ctx.lineTo(bestX, bestY);
    ctx.stroke();

    ctx.fillStyle = isScoring ? 'rgba(18, 38, 30, 0.96)' : 'rgba(18, 28, 38, 0.92)';
    ctx.fillRect(bestX - tw * 0.5, bestY - th * 0.5, tw, th);
    ctx.strokeStyle = st.team === TEAM_RED ? TEAM_INFO[TEAM_RED].primary : TEAM_INFO[TEAM_YELLOW].primary;
    ctx.lineWidth = 1.9;
    ctx.strokeRect(bestX - tw * 0.5, bestY - th * 0.5, tw, th);

    ctx.fillStyle = isScoring ? '#FEF08A' : '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, bestX, bestY + 0.5);
  }

  ctx.restore();
}
