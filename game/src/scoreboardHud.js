// Heritage curling club scoreboard with thumbnail-proof typography,
// burnished brass Hammer badge, stone rack, and cohesive slate-and-brass bottom console.

import {
  TEAM_RED,
  TEAM_YELLOW,
  TEAM_INFO,
  WEIGHT_PRESETS,
} from './rinkConfig.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';
import { drawBrassHammerIcon, drawGameOverlay } from './menuOverlays.js';

export class ScoreboardHud {
  constructor() {
    this.buttons = [];
  }

  clearButtons() {
    this.buttons.length = 0;
  }

  registerButton(id, x, y, w, h, payload = null) {
    this.buttons.push({ id, x, y, w, h, payload });
  }

  hitTest(mx, my) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  // Top heritage slate-and-brass curling scoreboard (76px height, bold high-contrast typography)
  drawTopScoreboard(ctx, width, state) {
    const barH = 76;
    ctx.save();

    const grad = ctx.createLinearGradient(0, 0, 0, barH);
    grad.addColorStop(0, '#0F1F1A');
    grad.addColorStop(1, '#182E26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, barH);

    ctx.fillStyle = '#D4A13E';
    ctx.fillRect(0, barH - 3, width, 3);

    // 1. Left: Brand crest + active mode & bold End indicator
    ctx.fillStyle = '#F7F3E9';
    ctx.font = '700 21px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PEBBLELINE', 14, 20);

    ctx.fillStyle = '#E0B454';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    const modeTag =
      state.mode === 'clinic'
        ? `SHOT CLINIC ${state.clinicIndex + 1}/${CLINIC_PUZZLES.length}`
        : state.mode === 'circuit'
        ? `CLUB CIRCUIT • ${state.venueIndex + 1}/${state.venueCount || 8}`
        : state.twoPlayer
        ? '2P PASS & PLAY'
        : 'QUICK MATCH';
    ctx.fillText(modeTag, 14, 40);

    ctx.fillStyle = '#ECF6F2';
    ctx.font = '800 14.5px "Trebuchet MS", sans-serif';
    const endLabel =
      state.mode === 'clinic'
        ? state.clinicPuzzle
          ? state.clinicPuzzle.title
          : 'Tactical Drill'
        : `END ${state.currentEnd} OF ${state.totalEnds}${state.currentEnd > state.totalEnds ? ' (EX)' : ''}`;
    ctx.fillText(endLabel, 14, 60);

    // 2. Center: Hanging-tile curling scoreboard with oversized Hammer badge & 20px Totals
    const endsShown = Math.max(state.totalEnds, state.endScores[TEAM_RED].length, 6);
    const teamColW = 218;
    const totColW = 52;
    const safeCellW = Math.max(26, Math.min(34, Math.floor((width - 760) / (endsShown + 1))));
    const tableW = teamColW + endsShown * safeCellW + totColW;
    const tableX = Math.max(170, Math.round((width - tableW) * 0.39));
    const headerY = 11;
    const rowH = 28;

    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#A8C9BE';
    ctx.textAlign = 'left';
    ctx.fillText('TEAM & HAMMER', tableX + 8, headerY);

    ctx.textAlign = 'center';
    for (let e = 1; e <= endsShown; e++) {
      const cx = tableX + teamColW + (e - 0.5) * safeCellW;
      const isCur = e === state.currentEnd && state.mode !== 'clinic';
      if (isCur) {
        ctx.fillStyle = '#D4A13E';
        ctx.fillRect(cx - safeCellW * 0.45, headerY - 7, safeCellW * 0.90, 14);
        ctx.fillStyle = '#0F1F1A';
      } else {
        ctx.fillStyle = '#A8C9BE';
      }
      ctx.fillText(String(e), cx, headerY + 0.5);
    }
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('TOT', tableX + teamColW + endsShown * safeCellW + totColW * 0.5, headerY + 0.5);

    const teams = [TEAM_RED, TEAM_YELLOW];
    for (let r = 0; r < 2; r++) {
      const team = teams[r];
      const ry = 19 + r * rowH;
      const isThrowing = state.currentTeam === team && state.phase !== 'endSummary' && state.phase !== 'matchOver';
      const hasHammer = state.hammer === team;

      ctx.fillStyle = isThrowing ? 'rgba(255, 255, 255, 0.14)' : 'rgba(9, 18, 15, 0.68)';
      ctx.fillRect(tableX, ry, tableW, rowH - 2);
      ctx.strokeStyle = isThrowing ? '#E0B454' : 'rgba(212, 161, 62, 0.28)';
      ctx.lineWidth = isThrowing ? 1.6 : 1;
      ctx.strokeRect(tableX, ry, tableW, rowH - 2);

      // Granite team pip
      ctx.beginPath();
      ctx.arc(tableX + 15, ry + (rowH - 2) * 0.5, 8.2, 0, Math.PI * 2);
      ctx.fillStyle = TEAM_INFO[team].primary;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bold Club Name
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 14.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.teamNames[team], tableX + 29, ry + (rowH - 2) * 0.5 + 0.5);

      // Oversized high-contrast Hammer badge (12px bold + 15px brass hammer)
      if (hasHammer) {
        const pillW = 86;
        const pillX = tableX + teamColW - pillW - 5;
        const pillY = ry + 2.5;
        const pillH = rowH - 7;
        ctx.fillStyle = 'rgba(212, 161, 62, 0.28)';
        ctx.fillRect(pillX, pillY, pillW, pillH);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pillX, pillY, pillW, pillH);
        drawBrassHammerIcon(ctx, pillX + 12, pillY + pillH * 0.5, 15, '#FACC15');
        ctx.fillStyle = '#FEF08A';
        ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('HAMMER', pillX + 23, pillY + pillH * 0.5 + 0.5);
      }

      // Per-end hanging score tiles
      ctx.textAlign = 'center';
      for (let e = 0; e < endsShown; e++) {
        const cx = tableX + teamColW + (e + 0.5) * safeCellW;
        const val = state.endScores[team][e];
        const hasVal = val !== undefined;

        ctx.fillStyle = hasVal ? '#F6F2E7' : 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(cx - safeCellW * 0.43, ry + 2, safeCellW * 0.86, rowH - 6);

        if (hasVal) {
          ctx.fillStyle = val > 0 ? '#0F172A' : '#64748B';
          ctx.font = '700 16.5px Georgia, serif';
          ctx.fillText(String(val), cx, ry + (rowH - 2) * 0.5 + 1);
        }
      }

      // Bold 20px Total score tile
      const totX = tableX + teamColW + endsShown * safeCellW;
      ctx.fillStyle = team === TEAM_RED ? '#961C1C' : '#9B5A06';
      ctx.fillRect(totX + 2, ry + 1, totColW - 4, rowH - 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(String(state.totals[team]), totX + totColW * 0.5, ry + (rowH - 2) * 0.5 + 1);
    }

    // 3. Remaining stones rack (bold 11.5px label + 6.2px pips)
    const rackX = tableX + tableW + 12;
    ctx.fillStyle = '#C8E0D8';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STONES LEFT', rackX, 11);

    const drawStoneRack = (team, y) => {
      const rem = state.stonesRemaining[team];
      ctx.fillStyle = '#E2F0EB';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(team === TEAM_RED ? 'RED' : 'YEL', rackX, y);
      for (let i = 0; i < 8; i++) {
        const cx = rackX + 35 + i * 14.5;
        ctx.beginPath();
        ctx.arc(cx, y, 6.0, 0, Math.PI * 2);
        if (i < rem) {
          ctx.fillStyle = TEAM_INFO[team].primary;
          ctx.fill();
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
          ctx.fill();
        }
      }
    };
    drawStoneRack(TEAM_RED, 33);
    drawStoneRack(TEAM_YELLOW, 57);

    // 4. Right utility buttons + bold House Lie pill
    const btnY = 8;
    const btnH = 24;
    const drawUtilBtn = (id, label, x, w, active = false) => {
      ctx.fillStyle = active ? '#D4A13E' : 'rgba(255, 255, 255, 0.10)';
      ctx.fillRect(x, btnY, w, btnH);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(212, 161, 62, 0.52)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(x, btnY, w, btnH);
      ctx.fillStyle = active ? '#0F1F1A' : '#F6F2E7';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, btnY + btnH * 0.5 + 0.5);
      this.registerButton(id, x, btnY, w, btnH);
    };

    const menuX = width - 66;
    const muteX = menuX - 58;
    const mapX = muteX - 62;
    const camX = mapX - 88;
    drawUtilBtn('toggleCamera', state.cameraMode === 'house' ? 'CAM: HOUSE' : 'CAM: SHEET', camX, 82, state.cameraMode === 'house');
    drawUtilBtn('toggleIceMap', 'ICE [I]', mapX, 56, Boolean(state.showIceMap));
    drawUtilBtn('toggleMute', state.muted ? 'SFX OFF' : 'SFX ON', muteX, 52, false);
    drawUtilBtn('openMenu', 'MODES', menuX, 56, false);

    const lieY = 40;
    const lieW = 272;
    const lieX = width - lieW - 10;
    ctx.fillStyle = 'rgba(9, 18, 15, 0.84)';
    ctx.fillRect(lieX, lieY, lieW, 26);
    ctx.strokeStyle = 'rgba(212, 161, 62, 0.50)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(lieX, lieY, lieW, 26);

    const hr = state.houseResult;
    let lieText = 'HOUSE EMPTY — OPEN DRAW';
    let lieColor = '#CBD5E1';
    if (hr && hr.scoringTeam) {
      const tName = state.teamNames[hr.scoringTeam];
      const bestCm = hr.rankedStones[0].cmFromPin;
      lieText = `LYING ${hr.points} ${tName} (${bestCm}cm to Pin)`;
      lieColor = hr.scoringTeam === TEAM_RED ? '#FCA5A5' : '#FDE047';
    }
    ctx.fillStyle = lieColor;
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lieText, lieX + lieW * 0.5, lieY + 13.5);

    ctx.restore();
  }

  // Heritage slate-and-brass bottom console (68px height, crisp 12–13px typography)
  drawBottomConsole(ctx, width, height, state) {
    const barH = 68;
    const y0 = height - barH;
    ctx.save();

    const grad = ctx.createLinearGradient(0, y0, 0, height);
    grad.addColorStop(0, '#182C25');
    grad.addColorStop(1, '#0E1A16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, width, barH);

    ctx.fillStyle = '#D4A13E';
    ctx.fillRect(0, y0, width, 2);

    // End Summary / Match Over: show distinct end telemetry (no duplicate summary headline!)
    if (state.phase === 'endSummary' || state.phase === 'matchOver') {
      const hr = state.houseResult;
      const inHouseCount = hr ? hr.rankedStones.length : 0;
      const sweptCount = state.sweptLaneCount || 0;
      const nextHammerName = state.hammer === TEAM_RED ? state.teamNames.red : state.teamNames.yellow;

      ctx.fillStyle = '#D4A13E';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        state.phase === 'matchOver' ? 'MATCH TELEMETRY' : `END ${state.currentEnd} TELEMETRY • BRASS CALIPER EDGE MEASURE`,
        20,
        y0 + 21
      );

      ctx.fillStyle = '#E8F2EE';
      ctx.font = '700 14px "Trebuchet MS", sans-serif';
      ctx.fillText(
        `Stones in House: ${inHouseCount}   •   Polished Ice Lanes: ${sweptCount}   •   Next Hammer: ${nextHammerName}`,
        20,
        y0 + 46
      );

      if (hr && hr.rankedStones.length > 0) {
        const s1 = hr.rankedStones[0];
        const s2 = hr.rankedStones[1];
        const summary = s2
          ? `SHOT #1 ${state.teamNames[s1.team]} ${s1.cmFromPin}cm   |   #2 ${state.teamNames[s2.team]} ${s2.cmFromPin}cm`
          : `SHOT #1 ${state.teamNames[s1.team]} ${s1.cmFromPin}cm from Pin`;
        ctx.fillStyle = '#FEF08A';
        ctx.font = '800 13px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(summary, width - 22, y0 + 36);
      }
      ctx.restore();
      return;
    }

    // 1. Left: Turn selector (OUT-TURN / IN-TURN) + Hack Angle toggle
    const isHumanTurn = state.phase === 'aim' && state.isHumanActive;
    const turnBoxX = 12;

    const drawTurnBtn = (id, label, x, w, active) => {
      const bh = 36;
      const by = y0 + 24;
      ctx.fillStyle = active ? '#D4A13E' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, by, w, bh);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(212, 161, 62, 0.38)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, by, w, bh);
      ctx.fillStyle = active ? '#0F1F1A' : '#E6EEF2';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, by + bh * 0.5 + 0.5);
      if (isHumanTurn) this.registerButton(id, x, by, w, bh);
    };

    ctx.fillStyle = '#C0DAD0';
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TURN [Q/E] & HACK [H]', turnBoxX, y0 + 13);

    drawTurnBtn('turnOut', '↺ OUT', turnBoxX, 66, state.aim.turnDir < 0);
    drawTurnBtn('turnIn', '↻ IN', turnBoxX + 70, 66, state.aim.turnDir > 0);
    const hackTag = state.aim.hackY < -0.05 ? 'HACK L' : state.aim.hackY > 0.05 ? 'HACK R' : 'HACK C';
    drawTurnBtn('cycleHack', hackTag, turnBoxX + 140, 66, Math.abs(state.aim.hackY) > 0.05);

    // 2. Center: Heritage brass-framed Weight Gauge OR Live Sweep / Impact Readout
    const midX = 228;
    const midW = Math.min(540, width - 564);

    if (state.phase === 'sliding') {
      const sw = state.sweep;
      const collided = Boolean(state.activeStoneTouched);
      ctx.fillStyle = collided ? '#FEF08A' : '#E0F2FE';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        collided
          ? 'GRANITE IMPACT — STONES RESOLVING IN PLAY'
          : state.isHumanActive
          ? 'SWEEPING — SCRUB MOUSE / HOLD SPACE • A/D STEER'
          : `${state.teamNames[state.currentTeam]} SKIP DELIVERING...`,
        midX,
        y0 + 14
      );

      // Heritage brass-framed Ice Glaze Heat bar
      const barY = y0 + 25;
      const barHeight = 16;
      ctx.fillStyle = '#0A1512';
      ctx.fillRect(midX, barY, midW, barHeight);
      const heatW = Math.round(midW * sw.heat);
      const heatGrad = ctx.createLinearGradient(midX, 0, midX + midW, 0);
      heatGrad.addColorStop(0, '#1D5E8A');
      heatGrad.addColorStop(0.65, '#4AA8D8');
      heatGrad.addColorStop(1, '#E0B454');
      ctx.fillStyle = heatGrad;
      ctx.fillRect(midX, barY, heatW, barHeight);
      ctx.strokeStyle = '#C49448';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(midX, barY, midW, barHeight);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`ICE GLAZE HEAT: ${Math.round(sw.heat * 100)}%`, midX + 8, barY + 8.5);

      // Heritage brass-framed Stamina bar
      const stamY = y0 + 46;
      ctx.fillStyle = '#0A1512';
      ctx.fillRect(midX, stamY, midW, 15);
      ctx.fillStyle = sw.stamina > 0.3 ? '#2B8A68' : '#B93B3B';
      ctx.fillRect(midX, stamY, Math.round(midW * sw.stamina), 15);
      ctx.strokeStyle = 'rgba(212, 161, 62, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(midX, stamY, midW, 15);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.fillText(`SWEEPER STAMINA: ${Math.round(sw.stamina * 100)}%`, midX + 8, stamY + 8);
    } else {
      let closestIdx = -1;
      let closestDiff = 0.032;
      for (let i = 0; i < WEIGHT_PRESETS.length; i++) {
        const diff = Math.abs(state.aim.weightFactor - WEIGHT_PRESETS[i].speedFactor);
        if (diff < closestDiff) {
          closestDiff = diff;
          closestIdx = i;
        }
      }

      const presetW = Math.floor((midW - 25) / WEIGHT_PRESETS.length);
      for (let i = 0; i < WEIGHT_PRESETS.length; i++) {
        const p = WEIGHT_PRESETS[i];
        const px = midX + i * (presetW + 5);
        const py = y0 + 10;
        const selected = i === closestIdx;
        ctx.fillStyle = selected ? '#234C3E' : 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(px, py, presetW, 24);
        ctx.strokeStyle = selected ? '#E0B454' : 'rgba(212, 161, 62, 0.28)';
        ctx.lineWidth = selected ? 2 : 1;
        ctx.strokeRect(px, py, presetW, 24);

        ctx.fillStyle = selected ? '#FEF08A' : '#E8F0ED';
        ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, px + presetW * 0.5, py + 12.5);
        if (isHumanTurn) this.registerButton('preset', px, py, presetW, 24, p.speedFactor);
      }

      // Heritage brass-beveled calibrated weight gauge
      const meterY = y0 + 40;
      const meterH = 20;
      ctx.fillStyle = '#0A1512';
      ctx.fillRect(midX, meterY, midW, meterH);

      const activeWeight = state.aim.weightFactor;
      const fillW = Math.round(midW * activeWeight);
      const wGrad = ctx.createLinearGradient(midX, 0, midX + midW, 0);
      wGrad.addColorStop(0, '#2B7DA8');
      wGrad.addColorStop(0.5, '#2E8E6E');
      wGrad.addColorStop(0.8, '#D49A30');
      wGrad.addColorStop(1, '#B83232');
      ctx.fillStyle = wGrad;
      ctx.fillRect(midX, meterY, fillW, meterH);

      // Calibrated brass notch at exact delivery speed
      const notchX = midX + fillW;
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(notchX - 2, meterY - 2, 4, meterH + 4);

      ctx.strokeStyle = '#C49448';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(midX, meterY, midW, meterH);

      if (isHumanTurn) {
        this.registerButton('weightBar', midX, meterY - 2, midW, meterH + 4, { x: midX, w: midW });
      }

      const activePreset = closestIdx >= 0 ? WEIGHT_PRESETS[closestIdx] : null;
      const splitStr = state.hogSplitSec ? `HOG ${state.hogSplitSec.toFixed(1)}s` : `${Math.round(activeWeight * 100)}%`;
      const readout = activePreset
        ? `${activePreset.label} • ${splitStr} (${Math.round(activeWeight * 100)}%)`
        : `${splitStr} • WEIGHT ${Math.round(activeWeight * 100)}%`;
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(readout, midX + midW - 10, meterY + 10.5);
    }

    // 3. Right: Deliver CTA + Skip tactical voice
    const rightX = midX + midW + 14;
    const rightW = width - rightX - 12;

    if (isHumanTurn) {
      const btnW = Math.min(156, rightW);
      const btnX = width - btnW - 12;
      const btnY = y0 + 8;
      const btnH = 32;
      ctx.fillStyle = '#D4A13E';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(btnX, btnY, btnW, btnH);
      ctx.fillStyle = '#0F1F1A';
      ctx.font = '700 13.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DELIVER STONE', btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5);
      this.registerButton('deliverStone', btnX, btnY, btnW, btnH);
    }

    ctx.fillStyle = '#F2EDE2';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let advice = state.statusMessage || 'Aim broom, pick turn, and deliver.';
    const maxAdviceW = Math.max(120, rightW - 4);
    if (ctx.measureText(advice).width > maxAdviceW) {
      while (advice.length > 10 && ctx.measureText(advice + '...').width > maxAdviceW) {
        advice = advice.slice(0, -1);
      }
      advice += '...';
    }
    ctx.fillText(advice, rightX, y0 + 53);

    ctx.restore();
  }

  drawOverlay(ctx, width, height, state) {
    drawGameOverlay(ctx, width, height, state, (id, x, y, w, h, payload) =>
      this.registerButton(id, x, y, w, h, payload)
    );
  }
}
