// Precision heritage brass curling measure instrument:
// Pivots from the center button pin with concentric dashed measuring arcs,
// a machined brass micrometer arm pointing to the closest contested stones,
// and non-overlapping distance badges in centimeters.

import { SHEET, TEAM_RED, TEAM_YELLOW, TEAM_INFO } from './rinkConfig.js';

export function drawBrassCaliperMeasure(ctx, view, houseResult) {
  if (!houseResult || houseResult.rankedStones.length === 0) return;
  const { scale, toScreenX, toScreenY } = view;
  const cx = toScreenX(SHEET.teeX);
  const cy = toScreenY(0);

  ctx.save();
  const topCount = Math.min(3, houseResult.rankedStones.length);

  // 1. Concentric brass sweep rings from button pin to each top contested stone
  for (let i = topCount - 1; i >= 0; i--) {
    const st = houseResult.rankedStones[i];
    const rPx = Math.max(6, st.edgeDist * scale);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;

    ctx.strokeStyle = isScoring ? 'rgba(250, 204, 21, 0.88)' : 'rgba(226, 238, 248, 0.65)';
    ctx.lineWidth = isScoring ? 2.2 : 1.4;
    ctx.setLineDash(isScoring ? [7, 4] : [3, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 2. Articulated brass measuring bar from the center pin to #1 Shot Rock
  const closest = houseResult.rankedStones[0];
  const sx0 = toScreenX(closest.x);
  const sy0 = toScreenY(closest.y);
  const ang0 = Math.atan2(sy0 - cy, sx0 - cx);
  const barLen = Math.max(18, closest.edgeDist * scale);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang0);

  // Brass arm shadow
  ctx.fillStyle = 'rgba(10, 20, 30, 0.35)';
  ctx.fillRect(0, -2, barLen, 7);

  // Brushed brass bar
  const brassGrad = ctx.createLinearGradient(0, -4, 0, 4);
  brassGrad.addColorStop(0, '#FEF08A');
  brassGrad.addColorStop(0.5, '#D4A13E');
  brassGrad.addColorStop(1, '#855C16');
  ctx.fillStyle = brassGrad;
  ctx.fillRect(0, -3.5, barLen, 7);
  ctx.strokeStyle = '#291D0A';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, -3.5, barLen, 7);

  // Sliding caliper tip touching stone rim
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(barLen, 0);
  ctx.lineTo(barLen - 9, -6);
  ctx.lineTo(barLen - 9, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Secondary thin brass sightlines to #2 and #3
  for (let i = 1; i < topCount; i++) {
    const st = houseResult.rankedStones[i];
    const sx = toScreenX(st.x);
    const sy = toScreenY(st.y);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;
    ctx.strokeStyle = isScoring ? 'rgba(253, 224, 71, 0.78)' : 'rgba(226, 238, 248, 0.58)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }

  // Center pin brass pivot dial housing
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(7, scale * 0.11), 0, Math.PI * 2);
  ctx.fillStyle = '#D4A13E';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1E293B';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(3, scale * 0.045), 0, Math.PI * 2);
  ctx.fillStyle = '#FEF9C3';
  ctx.fill();

  // 3. Crisp non-overlapping distance callout tags radially outward from each measured stone
  const placedBoxes = [];
  for (let i = 0; i < topCount; i++) {
    const st = houseResult.rankedStones[i];
    const sx = toScreenX(st.x);
    const sy = toScreenY(st.y);
    const ang = Math.atan2(sy - cy, sx - cx);
    const isScoring = st.team === houseResult.scoringTeam && i < houseResult.points;

    const tag = `#${i + 1} • ${st.cmFromPin}cm`;
    ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(tag).width + 16;
    const th = 20;

    // Place radially outside the stone rim and nudge if overlapping a previous tag
    const push = Math.max(30, SHEET.stoneRadius * scale + 24);
    let lx = sx + Math.cos(ang) * push;
    let ly = sy + Math.sin(ang) * push;

    for (let p = 0; p < placedBoxes.length; p++) {
      const b = placedBoxes[p];
      if (Math.abs(lx - b.x) < (tw + b.w) * 0.5 + 4 && Math.abs(ly - b.y) < th + 4) {
        ly += ly >= b.y ? th + 6 : -(th + 6);
      }
    }
    placedBoxes.push({ x: lx, y: ly, w: tw, h: th });

    // Connector tick from stone edge to badge
    ctx.strokeStyle = isScoring ? '#FDE047' : '#CBD5E1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(ang) * SHEET.stoneRadius * scale, sy + Math.sin(ang) * SHEET.stoneRadius * scale);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.fillStyle = isScoring ? 'rgba(18, 38, 30, 0.95)' : 'rgba(18, 28, 38, 0.90)';
    ctx.fillRect(lx - tw * 0.5, ly - th * 0.5, tw, th);
    ctx.strokeStyle = st.team === TEAM_RED ? TEAM_INFO[TEAM_RED].primary : TEAM_INFO[TEAM_YELLOW].primary;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(lx - tw * 0.5, ly - th * 0.5, tw, th);

    ctx.fillStyle = isScoring ? '#FEF08A' : '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, lx, ly + 0.5);
  }

  ctx.restore();
}
