// Heritage curling club scoreboard, bold Hammer badge, stone racks,
// and context-aware bottom tactical console with live physics hog-to-hog split time.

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

  // Top traditional green-slate curling scoreboard sized for instant clarity at 768x480
  drawTopScoreboard(ctx, width, state) {
    const barH = 80;
    ctx.save();

    const grad = ctx.createLinearGradient(0, 0, 0, barH);
    grad.addColorStop(0, '#10201B');
    grad.addColorStop(1, '#193028');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, barH);

    ctx.fillStyle = '#D4A13E';
    ctx.fillRect(0, barH - 3, width, 3);

    // 1. Left: Brand crest + active mode & bold End indicator
    ctx.fillStyle = '#F7F3E9';
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PEBBLELINE', 14, 21);

    ctx.fillStyle = '#D4A13E';
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    const modeTag =
      state.mode === 'clinic'
        ? `SHOT CLINIC ${state.clinicIndex + 1}/${CLINIC_PUZZLES.length}`
        : state.mode === 'circuit'
        ? `CLUB CIRCUIT • ${state.venueIndex + 1}/${state.venueCount || 8}`
        : state.twoPlayer
        ? '2P PASS & PLAY'
        : 'QUICK MATCH';
    ctx.fillText(modeTag, 14, 42);

    ctx.fillStyle = '#E6F2ED';
    ctx.font = '800 13.5px "Trebuchet MS", sans-serif';
    const endLabel =
      state.mode === 'clinic'
        ? state.clinicPuzzle
          ? state.clinicPuzzle.title
          : 'Tactical Drill'
        : `END ${state.currentEnd} OF ${state.totalEnds}${state.currentEnd > state.totalEnds ? ' (EX)' : ''}`;
    ctx.fillText(endLabel, 14, 63);

    // 2. Center: Hanging-tile curling scoreboard with large Hammer badge & 19px Totals
    const endsShown = Math.max(state.totalEnds, state.endScores[TEAM_RED].length, 6);
    const teamColW = 206;
    const totColW = 50;
    const safeCellW = Math.max(26, Math.min(34, Math.floor((width - 745) / (endsShown + 1))));
    const tableW = teamColW + endsShown * safeCellW + totColW;
    const tableX = Math.max(174, Math.round((width - tableW) * 0.39));
    const headerY = 12;
    const rowH = 29;

    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9FC0B5';
    ctx.textAlign = 'left';
    ctx.fillText('CLUB & LAST-ROCK HAMMER', tableX + 8, headerY);

    ctx.textAlign = 'center';
    for (let e = 1; e <= endsShown; e++) {
      const cx = tableX + teamColW + (e - 0.5) * safeCellW;
      const isCur = e === state.currentEnd && state.mode !== 'clinic';
      if (isCur) {
        ctx.fillStyle = '#D4A13E';
        ctx.fillRect(cx - safeCellW * 0.44, headerY - 7, safeCellW * 0.88, 15);
        ctx.fillStyle = '#10201B';
      } else {
        ctx.fillStyle = '#9FC0B5';
      }
      ctx.fillText(String(e), cx, headerY + 0.5);
    }
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('TOT', tableX + teamColW + endsShown * safeCellW + totColW * 0.5, headerY + 0.5);

    const teams = [TEAM_RED, TEAM_YELLOW];
    for (let r = 0; r < 2; r++) {
      const team = teams[r];
      const ry = 21 + r * rowH;
      const isThrowing = state.currentTeam === team && state.phase !== 'endSummary' && state.phase !== 'matchOver';
      const hasHammer = state.hammer === team;

      ctx.fillStyle = isThrowing ? 'rgba(255, 255, 255, 0.13)' : 'rgba(9, 18, 15, 0.65)';
      ctx.fillRect(tableX, ry, tableW, rowH - 3);
      ctx.strokeStyle = isThrowing ? '#D4A13E' : 'rgba(212, 161, 62, 0.25)';
      ctx.lineWidth = isThrowing ? 1.6 : 1;
      ctx.strokeRect(tableX, ry, tableW, rowH - 3);

      // Granite team color pip
      ctx.beginPath();
      ctx.arc(tableX + 15, ry + (rowH - 3) * 0.5, 7.8, 0, Math.PI * 2);
      ctx.fillStyle = TEAM_INFO[team].primary;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Team name
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 13.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.teamNames[team], tableX + 28, ry + (rowH - 3) * 0.5 + 0.5);

      // High-contrast oversized Hammer badge (11px text + 15px icon, unmistakable at 768x480)
      if (hasHammer) {
        const pillW = 78;
        const pillX = tableX + teamColW - pillW - 5;
        const pillY = ry + 3;
        const pillH = rowH - 9;
        ctx.fillStyle = 'rgba(212, 161, 62, 0.26)';
        ctx.fillRect(pillX, pillY, pillW, pillH);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(pillX, pillY, pillW, pillH);
        drawBrassHammerIcon(ctx, pillX + 12, pillY + pillH * 0.5, 14, '#FACC15');
        ctx.fillStyle = '#FEF08A';
        ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('HAMMER', pillX + 22, pillY + pillH * 0.5 + 0.5);
      }

      // Per-end hanging score tiles
      ctx.textAlign = 'center';
      for (let e = 0; e < endsShown; e++) {
        const cx = tableX + teamColW + (e + 0.5) * safeCellW;
        const val = state.endScores[team][e];
        const hasVal = val !== undefined;

        ctx.fillStyle = hasVal ? '#F6F2E7' : 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(cx - safeCellW * 0.43, ry + 2, safeCellW * 0.86, rowH - 7);

        if (hasVal) {
          ctx.fillStyle = val > 0 ? '#0F172A' : '#64748B';
          ctx.font = '700 15.5px Georgia, serif';
          ctx.fillText(String(val), cx, ry + (rowH - 3) * 0.5 + 1);
        }
      }

      // Bold 19px Total score tile
      const totX = tableX + teamColW + endsShown * safeCellW;
      ctx.fillStyle = team === TEAM_RED ? '#8F1D1D' : '#965708';
      ctx.fillRect(totX + 2, ry + 1, totColW - 4, rowH - 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 19px Georgia, serif';
      ctx.fillText(String(state.totals[team]), totX + totColW * 0.5, ry + (rowH - 3) * 0.5 + 1);
    }

    // 3. Remaining stones rack
    const rackX = tableX + tableW + 14;
    ctx.fillStyle = '#B8D4CA';
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STONES LEFT', rackX, 12);

    const drawStoneRack = (team, y) => {
      const rem = state.stonesRemaining[team];
      ctx.fillStyle = '#D6E8E2';
      ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(team === TEAM_RED ? 'RED' : 'YEL', rackX, y);
      for (let i = 0; i < 8; i++) {
        const cx = rackX + 34 + i * 14;
        ctx.beginPath();
        ctx.arc(cx, y, 5.6, 0, Math.PI * 2);
        if (i < rem) {
          ctx.fillStyle = TEAM_INFO[team].primary;
          ctx.fill();
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
          ctx.fill();
        }
      }
    };
    drawStoneRack(TEAM_RED, 35);
    drawStoneRack(TEAM_YELLOW, 60);

    // 4. Right utility buttons + House Lie pill
    const btnY = 10;
    const btnH = 25;
    const drawUtilBtn = (id, label, x, w, active = false) => {
      ctx.fillStyle = active ? '#D4A13E' : 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(x, btnY, w, btnH);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(212, 161, 62, 0.48)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, btnY, w, btnH);
      ctx.fillStyle = active ? '#10201B' : '#F2EFE6';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, btnY + btnH * 0.5 + 0.5);
      this.registerButton(id, x, btnY, w, btnH);
    };

    const menuX = width - 68;
    const muteX = menuX - 60;
    const mapX = muteX - 64;
    const camX = mapX - 88;
    drawUtilBtn('toggleCamera', state.cameraMode === 'house' ? 'CAM: HOUSE' : 'CAM: SHEET', camX, 82, state.cameraMode === 'house');
    drawUtilBtn('toggleIceMap', 'ICE [I]', mapX, 58, Boolean(state.showIceMap));
    drawUtilBtn('toggleMute', state.muted ? 'SFX OFF' : 'SFX ON', muteX, 54, false);
    drawUtilBtn('openMenu', 'MODES', menuX, 56, false);

    const lieY = 44;
    const lieW = 272;
    const lieX = width - lieW - 12;
    ctx.fillStyle = 'rgba(9, 18, 15, 0.80)';
    ctx.fillRect(lieX, lieY, lieW, 25);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.40)';
    ctx.strokeRect(lieX, lieY, lieW, 25);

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
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lieText, lieX + lieW * 0.5, lieY + 13);

    ctx.restore();
  }

  // Context-aware bottom console (74px height, crisp 11.5–13px typography)
  drawBottomConsole(ctx, width, height, state) {
    const barH = 74;
    const y0 = height - barH;
    ctx.save();

    const grad = ctx.createLinearGradient(0, y0, 0, height);
    grad.addColorStop(0, '#182A24');
    grad.addColorStop(1, '#0F1B17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, width, barH);

    ctx.fillStyle = '#D4A13E';
    ctx.fillRect(0, y0, width, 2);

    if (state.phase === 'endSummary' || state.phase === 'matchOver') {
      const hr = state.houseResult;
      ctx.fillStyle = '#D4A13E';
      ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        state.phase === 'matchOver' ? 'FINAL HANDSHAKE' : `END ${state.currentEnd} OFFICIAL CALIPER MEASURE COMPLETE`,
        20,
        y0 + 22
      );

      ctx.fillStyle = '#F7F3E9';
      ctx.font = '700 17px Georgia, serif';
      ctx.fillText(state.statusMessage || 'End Complete', 20, y0 + 48);

      if (hr && hr.rankedStones.length > 0) {
        const s1 = hr.rankedStones[0];
        const s2 = hr.rankedStones[1];
        const summary = s2
          ? `#1 ${state.teamNames[s1.team]} (${s1.cmFromPin}cm)   •   #2 ${state.teamNames[s2.team]} (${s2.cmFromPin}cm)`
          : `#1 ${state.teamNames[s1.team]} (${s1.cmFromPin}cm to Pin)`;
        ctx.fillStyle = '#C8E0D8';
        ctx.font = '700 13px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(summary, width - 22, y0 + 38);
      }
      ctx.restore();
      return;
    }

    // 1. Left: Turn selector
    const isHumanTurn = state.phase === 'aim' && state.isHumanActive;
    const turnBoxX = 14;
    const turnBoxY = y0 + 10;

    ctx.fillStyle = '#B8D4CA';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CURL TURN [Q / E]', turnBoxX, turnBoxY + 5);

    const drawTurnBtn = (id, label, x, active) => {
      const bw = 98;
      const bh = 35;
      const by = turnBoxY + 17;
      ctx.fillStyle = active ? '#D4A13E' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, by, bw, bh);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(212, 161, 62, 0.35)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, by, bw, bh);
      ctx.fillStyle = active ? '#10201B' : '#E2E8F0';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + bw * 0.5, by + bh * 0.5 + 0.5);
      if (isHumanTurn) this.registerButton(id, x, by, bw, bh);
    };

    drawTurnBtn('turnOut', '↺ OUT-TURN', turnBoxX, state.aim.turnDir < 0);
    drawTurnBtn('turnIn', '↻ IN-TURN', turnBoxX + 104, state.aim.turnDir > 0);

    // 2. Center: Weight Calibration OR Live Sweep / Granite Impact readout
    const midX = 232;
    const midW = Math.min(548, width - 560);

    if (state.phase === 'sliding') {
      const sw = state.sweep;
      const collided = Boolean(state.activeStoneTouched);
      ctx.fillStyle = collided ? '#FDE047' : '#BAE6FD';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        collided
          ? 'GRANITE IMPACT — STONES RESOLVING IN PLAY'
          : state.isHumanActive
          ? 'SWEEPING ACTIVE — SCRUB MOUSE / HOLD SPACE TO POLISH & BEND LINE'
          : `${state.teamNames[state.currentTeam]} SKIP DELIVERING...`,
        midX,
        y0 + 16
      );

      const barY = y0 + 27;
      const barHeight = 17;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.50)';
      ctx.fillRect(midX, barY, midW, barHeight);

      const heatW = Math.round(midW * sw.heat);
      const heatGrad = ctx.createLinearGradient(midX, 0, midX + midW, 0);
      heatGrad.addColorStop(0, '#0284C7');
      heatGrad.addColorStop(0.6, '#38BDF8');
      heatGrad.addColorStop(1, '#FDE047');
      ctx.fillStyle = heatGrad;
      ctx.fillRect(midX, barY, heatW, barHeight);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.strokeRect(midX, barY, midW, barHeight);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`ICE GLAZE HEAT: ${Math.round(sw.heat * 100)}%`, midX + 8, barY + 9);

      const stamY = y0 + 49;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.50)';
      ctx.fillRect(midX, stamY, midW, 15);
      ctx.fillStyle = sw.stamina > 0.3 ? '#34D399' : '#F87171';
      ctx.fillRect(midX, stamY, Math.round(midW * sw.stamina), 15);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.strokeRect(midX, stamY, midW, 15);
      ctx.fillStyle = '#091410';
      ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`SWEEPER STAMINA: ${Math.round(sw.stamina * 100)}%`, midX + 8, stamY + 8);
    } else {
      ctx.fillStyle = '#B8D4CA';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SHOT WEIGHT — PRESETS [1-6] OR SCROLL • HOLD CLICK FOR RELEASE PULSE', midX, y0 + 14);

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
        const py = y0 + 23;
        const selected = i === closestIdx;
        ctx.fillStyle = selected ? '#234C3E' : 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(px, py, presetW, 22);
        ctx.strokeStyle = selected ? '#D4A13E' : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = selected ? 1.8 : 1;
        ctx.strokeRect(px, py, presetW, 22);

        ctx.fillStyle = selected ? '#FEF08A' : '#E2E8F0';
        ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, px + presetW * 0.5, py + 11.5);
        if (isHumanTurn) this.registerButton('preset', px, py, presetW, 22, p.speedFactor);
      }

      const meterY = y0 + 50;
      const meterH = 18;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(midX, meterY, midW, meterH);

      const activeWeight = state.aim.charging ? state.aim.chargeWeight : state.aim.weightFactor;
      const fillW = Math.round(midW * activeWeight);
      const wGrad = ctx.createLinearGradient(midX, 0, midX + midW, 0);
      wGrad.addColorStop(0, '#38BDF8');
      wGrad.addColorStop(0.5, '#34D399');
      wGrad.addColorStop(0.78, '#F59E0B');
      wGrad.addColorStop(1, '#EF4444');
      ctx.fillStyle = wGrad;
      ctx.fillRect(midX, meterY, fillW, meterH);

      // Sweet-spot target notch when holding for tactile delivery pulse
      if (state.aim.charging) {
        const tx = midX + Math.round(midW * state.aim.weightFactor);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.fillRect(tx - 14, meterY, 28, meterH);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(tx - 2, meterY - 2, 4, meterH + 4);
      }

      ctx.strokeStyle = 'rgba(212, 161, 62, 0.55)';
      ctx.strokeRect(midX, meterY, midW, meterH);

      if (isHumanTurn) {
        this.registerButton('weightBar', midX, meterY - 2, midW, meterH + 4, { x: midX, w: midW });
      }

      const activePreset = closestIdx >= 0 ? WEIGHT_PRESETS[closestIdx] : null;
      const splitStr = state.hogSplitSec ? `HOG ${state.hogSplitSec.toFixed(1)}s` : `${Math.round(activeWeight * 100)}%`;
      const readout = activePreset
        ? `${activePreset.label} • ${splitStr} (${Math.round(activeWeight * 100)}%)`
        : `${splitStr} • WEIGHT ${Math.round(activeWeight * 100)}%`;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(readout, midX + midW - 8, meterY + 9.5);
    }

    // 3. Right: Throw CTA + Skip tactical voice
    const rightX = midX + midW + 16;
    const rightW = width - rightX - 14;

    if (isHumanTurn) {
      const btnW = Math.min(156, rightW);
      const btnX = width - btnW - 14;
      const btnY = y0 + 9;
      const btnH = 35;
      ctx.fillStyle = state.aim.charging ? '#EF4444' : '#D4A13E';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(btnX, btnY, btnW, btnH);
      ctx.fillStyle = state.aim.charging ? '#FFFFFF' : '#10201B';
      ctx.font = '700 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.aim.charging ? 'RELEASE STONE' : 'DELIVER STONE', btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5);
      this.registerButton('deliverStone', btnX, btnY, btnW, btnH);
    }

    ctx.fillStyle = '#F2EDE2';
    ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let advice = state.statusMessage || 'Aim broom, pick In/Out-turn, and deliver.';
    const maxAdviceW = Math.max(120, rightW - 6);
    if (ctx.measureText(advice).width > maxAdviceW) {
      while (advice.length > 10 && ctx.measureText(advice + '...').width > maxAdviceW) {
        advice = advice.slice(0, -1);
      }
      advice += '...';
    }
    ctx.fillText(advice, rightX, y0 + 57);

    ctx.restore();
  }

  drawOverlay(ctx, width, height, state) {
    drawGameOverlay(ctx, width, height, state, (id, x, y, w, h, payload) =>
      this.registerButton(id, x, y, w, h, payload)
    );
  }
}
