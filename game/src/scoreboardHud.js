// Heritage curling club scoreboard, house lie indicator, bottom tactical console,
// and crisp modal overlays (Title, Club Circuit, 12-Shot Clinic, End Summary, Final).
// Keeps every hit-box interactive via canvas click regions and keyboard shortcuts.

import {
  TEAM_RED,
  TEAM_YELLOW,
  TEAM_INFO,
  WEIGHT_PRESETS,
  CLUB_VENUES,
} from './rinkConfig.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';

function drawHammerIcon(ctx, x, y, size, color = '#EAB308') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.55);
  // Wooden shaft
  ctx.strokeStyle = '#C9964B';
  ctx.lineWidth = Math.max(2, size * 0.19);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.55);
  ctx.lineTo(0, -size * 0.35);
  ctx.stroke();
  // Brass hammer head
  ctx.fillStyle = color;
  ctx.strokeStyle = '#182420';
  ctx.lineWidth = 1;
  ctx.fillRect(-size * 0.48, -size * 0.58, size * 0.96, size * 0.34);
  ctx.strokeRect(-size * 0.48, -size * 0.58, size * 0.96, size * 0.34);
  ctx.restore();
}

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

  // Top traditional green-slate curling scoreboard with brass trim, end tiles, hammer & remaining stones
  drawTopScoreboard(ctx, width, state) {
    const barH = 84;
    ctx.save();

    // Deep heritage slate panel
    const grad = ctx.createLinearGradient(0, 0, 0, barH);
    grad.addColorStop(0, '#12221D');
    grad.addColorStop(1, '#1A3029');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, barH);

    // Brass bottom trim
    ctx.fillStyle = '#C9963B';
    ctx.fillRect(0, barH - 3, width, 3);

    // Left: Brand crest + active end / venue status
    ctx.fillStyle = '#F6F2E7';
    ctx.font = '700 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PEBBLELINE', 18, 25);

    ctx.fillStyle = '#D9A441';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    const modeTag =
      state.mode === 'clinic'
        ? `SHOT CLINIC ${state.clinicIndex + 1}/12`
        : state.mode === 'circuit'
        ? `CLUB CIRCUIT • MATCH ${state.venueIndex + 1}/6`
        : state.twoPlayer
        ? '2P PASS & PLAY'
        : 'QUICK MATCH';
    ctx.fillText(modeTag, 18, 45);

    ctx.fillStyle = '#9FC0B5';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    const endLabel =
      state.mode === 'clinic'
        ? state.clinicPuzzle
          ? state.clinicPuzzle.title
          : 'Tactical Drill'
        : `END ${state.currentEnd} OF ${state.totalEnds}${state.currentEnd > state.totalEnds ? ' (EXTRA)' : ''}`;
    ctx.fillText(endLabel, 18, 65);

    // Center: Authentic curling club scoreboard table (Team | Hammer | Ends 1..N | TOT)
    const endsShown = Math.max(state.totalEnds, state.endScores[TEAM_RED].length, 6);
    const cellW = Math.min(34, Math.floor((width - 660) / (endsShown + 2)));
    const safeCellW = Math.max(24, cellW);
    const teamColW = 148;
    const totColW = 46;
    const tableW = teamColW + endsShown * safeCellW + totColW;
    const tableX = Math.max(206, Math.round((width - tableW) * 0.44));
    const headerY = 16;
    const rowH = 27;

    // Column header row (1..N, TOT)
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9FC0B5';
    ctx.textAlign = 'left';
    ctx.fillText('TEAM / HAMMER', tableX + 8, headerY);

    ctx.textAlign = 'center';
    for (let e = 1; e <= endsShown; e++) {
      const cx = tableX + teamColW + (e - 0.5) * safeCellW;
      const isCur = e === state.currentEnd && state.mode !== 'clinic';
      if (isCur) {
        ctx.fillStyle = '#D9A441';
        ctx.fillRect(cx - safeCellW * 0.44, headerY - 8, safeCellW * 0.88, 15);
        ctx.fillStyle = '#12221D';
      } else {
        ctx.fillStyle = '#9FC0B5';
      }
      ctx.fillText(String(e), cx, headerY);
    }
    ctx.fillStyle = '#FDE68A';
    ctx.fillText('TOT', tableX + teamColW + endsShown * safeCellW + totColW * 0.5, headerY);

    // Draw Red and Yellow rows
    const teams = [TEAM_RED, TEAM_YELLOW];
    for (let r = 0; r < 2; r++) {
      const team = teams[r];
      const ry = 26 + r * rowH;
      const isThrowing = state.currentTeam === team && state.phase !== 'endSummary' && state.phase !== 'matchOver';
      const hasHammer = state.hammer === team;

      // Row card background
      ctx.fillStyle = isThrowing ? 'rgba(255, 255, 255, 0.11)' : 'rgba(10, 20, 17, 0.58)';
      ctx.fillRect(tableX, ry, tableW, rowH - 3);
      ctx.strokeStyle = isThrowing ? '#D9A441' : 'rgba(201, 150, 59, 0.25)';
      ctx.lineWidth = isThrowing ? 1.5 : 1;
      ctx.strokeRect(tableX, ry, tableW, rowH - 3);

      // Stone color badge
      ctx.beginPath();
      ctx.arc(tableX + 14, ry + (rowH - 3) * 0.5, 7, 0, Math.PI * 2);
      ctx.fillStyle = TEAM_INFO[team].primary;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Team name
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 12px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.teamNames[team], tableX + 27, ry + (rowH - 3) * 0.5 + 0.5);

      // Hammer brass badge
      if (hasHammer) {
        drawHammerIcon(ctx, tableX + teamColW - 18, ry + (rowH - 3) * 0.5, 13, '#FACC15');
      }

      // Per-end hanging score tiles
      ctx.textAlign = 'center';
      for (let e = 0; e < endsShown; e++) {
        const cx = tableX + teamColW + (e + 0.5) * safeCellW;
        const val = state.endScores[team][e];
        const hasVal = val !== undefined;

        ctx.fillStyle = hasVal ? '#F5F1E6' : 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(cx - safeCellW * 0.42, ry + 2, safeCellW * 0.84, rowH - 7);

        if (hasVal) {
          ctx.fillStyle = val > 0 ? '#111827' : '#64748B';
          ctx.font = '700 13px Georgia, serif';
          ctx.fillText(String(val), cx, ry + (rowH - 3) * 0.5 + 1);
        }
      }

      // Total score tile
      const totX = tableX + teamColW + endsShown * safeCellW;
      ctx.fillStyle = team === TEAM_RED ? '#7F1D1D' : '#854D0E';
      ctx.fillRect(totX + 2, ry + 1, totColW - 4, rowH - 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(String(state.totals[team]), totX + totColW * 0.5, ry + (rowH - 3) * 0.5 + 1);
    }

    // Right section: Remaining stones rack + Utility buttons
    const rackX = tableX + tableW + 18;
    const drawStoneRack = (team, y) => {
      const rem = state.stonesRemaining[team];
      ctx.fillStyle = '#9FC0B5';
      ctx.font = '700 9px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(team === TEAM_RED ? 'RED' : 'YEL', rackX, y);
      for (let i = 0; i < 8; i++) {
        const cx = rackX + 34 + i * 14;
        ctx.beginPath();
        ctx.arc(cx, y, 5, 0, Math.PI * 2);
        if (i < rem) {
          ctx.fillStyle = TEAM_INFO[team].primary;
          ctx.fill();
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fill();
        }
      }
    };
    drawStoneRack(TEAM_RED, 38);
    drawStoneRack(TEAM_YELLOW, 62);

    ctx.fillStyle = '#9FC0B5';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STONES LEFT', rackX, 16);

    // Compact top-right utility buttons (View, Sound, Menu)
    const btnY = 18;
    const btnH = 24;
    const drawUtilBtn = (id, label, x, w, active = false) => {
      ctx.fillStyle = active ? '#D9A441' : 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(x, btnY, w, btnH);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(217, 164, 65, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, btnY, w, btnH);
      ctx.fillStyle = active ? '#12221D' : '#F2EFE6';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, btnY + btnH * 0.5 + 0.5);
      this.registerButton(id, x, btnY, w, btnH);
    };

    const menuX = width - 76;
    const muteX = menuX - 66;
    const camX = muteX - 88;
    drawUtilBtn('toggleCamera', state.cameraMode === 'house' ? 'CAM: HOUSE' : 'CAM: SHEET', camX, 82, state.cameraMode === 'house');
    drawUtilBtn('toggleMute', state.muted ? 'SFX OFF' : 'SFX ON', muteX, 60, false);
    drawUtilBtn('openMenu', 'MODES', menuX, 64, false);

    // House Lie indicator pill beneath utility buttons
    const lieY = 54;
    const lieW = 224;
    const lieX = width - lieW - 12;
    ctx.fillStyle = 'rgba(10, 20, 17, 0.72)';
    ctx.fillRect(lieX, lieY, lieW, 21);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.strokeRect(lieX, lieY, lieW, 21);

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
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lieText, lieX + lieW * 0.5, lieY + 11);

    ctx.restore();
  }

  // Bottom tactical delivery & sweeping console
  drawBottomConsole(ctx, width, height, state) {
    const barH = 88;
    const y0 = height - barH;
    ctx.save();

    const grad = ctx.createLinearGradient(0, y0, 0, height);
    grad.addColorStop(0, '#182A24');
    grad.addColorStop(1, '#101C18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, width, barH);

    ctx.fillStyle = '#C9963B';
    ctx.fillRect(0, y0, width, 2);

    // 1. Left: Turn selector (IN-TURN / OUT-TURN) + Thrower indicator
    const isHumanTurn = state.phase === 'aim' && state.isHumanActive;
    const turnBoxX = 16;
    const turnBoxY = y0 + 14;

    ctx.fillStyle = '#9FC0B5';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CURL TURN [Q / E]', turnBoxX, turnBoxY + 4);

    const drawTurnBtn = (id, label, x, active) => {
      const bw = 96;
      const bh = 36;
      const by = turnBoxY + 16;
      ctx.fillStyle = active ? '#D9A441' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, by, bw, bh);
      ctx.strokeStyle = active ? '#FEF08A' : 'rgba(217, 164, 65, 0.35)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, by, bw, bh);
      ctx.fillStyle = active ? '#12221D' : '#E2E8F0';
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + bw * 0.5, by + bh * 0.5);
      if (isHumanTurn) this.registerButton(id, x, by, bw, bh);
    };

    drawTurnBtn('turnOut', '↺ OUT-TURN', turnBoxX, state.aim.turnDir < 0);
    drawTurnBtn('turnIn', '↻ IN-TURN', turnBoxX + 104, state.aim.turnDir > 0);

    // 2. Center: Weight Calibration Gauge (Aiming) OR Live Sweep Heat & Stamina (Sliding)
    const midX = 238;
    const midW = Math.min(540, width - 560);

    if (state.phase === 'sliding') {
      const sw = state.sweep;
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        state.isHumanActive
          ? 'SWEEPING ACTIVE — MOVE MOUSE / HOLD SPACE TO POLISH ICE & HOLD LINE (A/D STEER)'
          : `${state.teamNames[state.currentTeam]} SKIP DELIVERING...`,
        midX,
        y0 + 20
      );

      // Ice Heat / Polish meter
      const barY = y0 + 34;
      const barHeight = 16;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(midX, barY, midW, barHeight);

      const heatW = Math.round(midW * sw.heat);
      const heatGrad = ctx.createLinearGradient(midX, 0, midX + midW, 0);
      heatGrad.addColorStop(0, '#0284C7');
      heatGrad.addColorStop(0.55, '#38BDF8');
      heatGrad.addColorStop(1, '#FDE047');
      ctx.fillStyle = heatGrad;
      ctx.fillRect(midX, barY, heatW, barHeight);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.strokeRect(midX, barY, midW, barHeight);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`ICE GLAZE HEAT: ${Math.round(sw.heat * 100)}%`, midX + 8, barY + 9);

      // Sweeper stamina bar
      const stamY = y0 + 57;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(midX, stamY, midW, 13);
      ctx.fillStyle = sw.stamina > 0.3 ? '#34D399' : '#F87171';
      ctx.fillRect(midX, stamY, Math.round(midW * sw.stamina), 13);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.strokeRect(midX, stamY, midW, 13);
      ctx.fillStyle = '#0B1613';
      ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`SWEEPER STAMINA: ${Math.round(sw.stamina * 100)}%`, midX + 8, stamY + 7);
    } else {
      // Weight presets & live charge bar
      ctx.fillStyle = '#9FC0B5';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SHOT WEIGHT — CLICK PRESET OR SCROLL / [1-6], THEN CLICK SHEET OR [SPACE] TO DELIVER', midX, y0 + 18);

      const presetW = Math.floor((midW - 25) / WEIGHT_PRESETS.length);
      for (let i = 0; i < WEIGHT_PRESETS.length; i++) {
        const p = WEIGHT_PRESETS[i];
        const px = midX + i * (presetW + 5);
        const py = y0 + 27;
        const selected = Math.abs(state.aim.weightFactor - p.speedFactor) < 0.065;
        ctx.fillStyle = selected ? '#234C3E' : 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(px, py, presetW, 24);
        ctx.strokeStyle = selected ? '#D9A441' : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = selected ? 1.6 : 1;
        ctx.strokeRect(px, py, presetW, 24);

        ctx.fillStyle = selected ? '#FEF08A' : '#E2E8F0';
        ctx.font = '700 10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, px + presetW * 0.5, py + 12);
        if (isHumanTurn) this.registerButton('preset', px, py, presetW, 24, p.speedFactor);
      }

      // Continuous weight bar with active charge highlight
      const meterY = y0 + 57;
      const meterH = 18;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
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

      // Target marker notch when charging
      if (state.aim.charging) {
        const tx = midX + Math.round(midW * state.aim.weightFactor);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(tx - 2, meterY - 3, 4, meterH + 6);
      }

      ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
      ctx.strokeRect(midX, meterY, midW, meterH);

      // Clickable weight slider region
      if (isHumanTurn) {
        this.registerButton('weightBar', midX, meterY - 2, midW, meterH + 4, { x: midX, w: midW });
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`WEIGHT ${Math.round(activeWeight * 100)}%`, midX + midW - 8, meterY + 9);
    }

    // 3. Right: Throw CTA button + Skip's tactical voice
    const rightX = midX + midW + 18;
    const rightW = width - rightX - 16;

    if (isHumanTurn) {
      const btnW = Math.min(148, rightW);
      const btnX = width - btnW - 16;
      const btnY = y0 + 16;
      const btnH = 38;
      ctx.fillStyle = state.aim.charging ? '#EF4444' : '#D9A441';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(btnX, btnY, btnW, btnH);
      ctx.fillStyle = state.aim.charging ? '#FFFFFF' : '#12221D';
      ctx.font = '700 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.aim.charging ? 'RELEASE STONE' : 'DELIVER STONE', btnX + btnW * 0.5, btnY + btnH * 0.5);
      this.registerButton('deliverStone', btnX, btnY, btnW, btnH);
    }

    // Skip advice / live status caption (fit cleanly inside right column width)
    ctx.fillStyle = '#E5DFD2';
    ctx.font = '600 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let advice = state.statusMessage || 'Aim broom on the sheet, choose In/Out-turn, and deliver.';
    const maxAdviceW = Math.max(120, rightW - 8);
    if (ctx.measureText(advice).width > maxAdviceW) {
      while (advice.length > 10 && ctx.measureText(advice + '...').width > maxAdviceW) {
        advice = advice.slice(0, -1);
      }
      advice += '...';
    }
    ctx.fillText(advice, rightX, y0 + 70);

    ctx.restore();
  }

  // Crisp modal overlays for Title/Modes, End Score Summary, Clinic Complete, Match Over
  drawOverlay(ctx, width, height, state) {
    if (!state.overlay) return;

    ctx.save();
    // Keep the measured house crisp and brightly lit during endSummary & clinicResult
    const sideCard = state.overlay === 'endSummary' || state.overlay === 'clinicResult';
    ctx.fillStyle = sideCard ? 'rgba(11, 20, 18, 0.16)' : 'rgba(11, 20, 18, 0.72)';
    ctx.fillRect(0, 84, width, height - 172);

    if (state.overlay === 'title') {
      this.drawTitleModal(ctx, width, height, state);
    } else if (state.overlay === 'endSummary') {
      this.drawEndSummaryModal(ctx, width, height, state);
    } else if (state.overlay === 'matchOver') {
      this.drawMatchOverModal(ctx, width, height, state);
    } else if (state.overlay === 'clinicResult') {
      this.drawClinicResultModal(ctx, width, height, state);
    }
    ctx.restore();
  }

  drawTitleModal(ctx, width, height, state) {
    const mw = Math.min(820, width - 80);
    const mh = Math.min(460, height - 220);
    const mx = Math.round((width - mw) * 0.5);
    const my = Math.round(84 + (height - 172 - mh) * 0.5);

    ctx.fillStyle = '#142620';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(mx, my, mw, mh);

    // Header
    ctx.fillStyle = '#F7F3E9';
    ctx.font = '700 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PEBBLELINE', mx + mw * 0.5, my + 44);

    ctx.fillStyle = '#D9A441';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillText('HERITAGE GRANITE CURLING • LIVING PEBBLE ICE • 6 CLUBS • 12 TACTICAL SHOTS', mx + mw * 0.5, my + 70);

    // Tab strip
    const tabs = [
      { id: 'tabQuick', key: 'quick', label: 'QUICK MATCH' },
      { id: 'tabCircuit', key: 'circuit', label: 'CLUB CIRCUIT (6 RINKS)' },
      { id: 'tabClinic', key: 'clinic', label: 'SHOT CLINIC (12 PUZZLES)' },
    ];
    const tabW = Math.floor((mw - 64) / 3);
    for (let i = 0; i < tabs.length; i++) {
      const tx = mx + 24 + i * (tabW + 8);
      const ty = my + 92;
      const active = state.menuTab === tabs[i].key;
      ctx.fillStyle = active ? '#D9A441' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(tx, ty, tabW, 30);
      ctx.fillStyle = active ? '#12221D' : '#E2E8F0';
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tabs[i].label, tx + tabW * 0.5, ty + 15);
      this.registerButton(tabs[i].id, tx, ty, tabW, 30, tabs[i].key);
    }

    const contentY = my + 138;
    if (state.menuTab === 'quick') {
      ctx.fillStyle = '#E6E2D6';
      ctx.font = '600 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sweep glossy trails into real pebble ice. Every polished lane stays fast & straight for the entire end.', mx + mw * 0.5, contentY + 14);
      ctx.fillStyle = '#9FC0B5';
      ctx.font = '600 12px "Trebuchet MS", sans-serif';
      ctx.fillText('Full 5-Rock Free Guard Zone • Hammer Advantage • Hit & Roll • Freeze • Mouse + Keyboard Controls', mx + mw * 0.5, contentY + 38);

      const cards = [
        { id: 'startQuick4', label: '4-END CLUB GAME', sub: '1P vs AI Skip • Kilsyth Hall', ends: 4, twoP: false },
        { id: 'startQuick6', label: '6-END BONSPIEL', sub: '1P vs Championship Skip', ends: 6, twoP: false },
        { id: 'startQuick2P', label: '2-PLAYER DUEL', sub: '4 Ends • Local Pass & Play', ends: 4, twoP: true },
      ];
      const cw = Math.floor((mw - 80) / 3);
      for (let i = 0; i < cards.length; i++) {
        const cx = mx + 24 + i * (cw + 16);
        const cy = contentY + 66;
        ctx.fillStyle = i === 0 ? '#214537' : 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(cx, cy, cw, 112);
        ctx.strokeStyle = i === 0 ? '#D9A441' : 'rgba(217, 164, 65, 0.35)';
        ctx.lineWidth = i === 0 ? 2 : 1;
        ctx.strokeRect(cx, cy, cw, 112);

        ctx.fillStyle = '#F8F5EE';
        ctx.font = '700 15px Georgia, serif';
        ctx.fillText(cards[i].label, cx + cw * 0.5, cy + 40);
        ctx.fillStyle = '#A7C7BC';
        ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
        ctx.fillText(cards[i].sub, cx + cw * 0.5, cy + 68);
        ctx.fillStyle = '#FACC15';
        ctx.font = '700 11px "Trebuchet MS", sans-serif';
        ctx.fillText('PLAY NOW', cx + cw * 0.5, cy + 94);
        this.registerButton('startQuick', cx, cy, cw, 112, cards[i]);
      }

      // Controls quick strip
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
      ctx.fillText('AIM: Move Mouse / ↑↓  |  CURL: Q/E or Right-Click  |  WEIGHT: 1-6 or Scroll  |  DELIVER: Click / Space  |  SWEEP: Scrub Mouse / Space', mx + mw * 0.5, my + mh - 36);
    } else if (state.menuTab === 'circuit') {
      const cols = 3;
      const cw = Math.floor((mw - 80) / cols);
      const ch = 122;
      for (let i = 0; i < CLUB_VENUES.length; i++) {
        const v = CLUB_VENUES[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = mx + 24 + col * (cw + 16);
        const cy = contentY + 8 + row * (ch + 14);
        const won = state.circuitWins && state.circuitWins.has(v.id);

        ctx.fillStyle = won ? 'rgba(34, 92, 62, 0.55)' : 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeStyle = won ? '#34D399' : 'rgba(217, 164, 65, 0.4)';
        ctx.strokeRect(cx, cy, cw, ch);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#F8F5EE';
        ctx.font = '700 13px Georgia, serif';
        ctx.fillText(`${i + 1}. ${v.name}`, cx + 10, cy + 22);
        ctx.fillStyle = '#D9A441';
        ctx.font = '700 10px "Trebuchet MS", sans-serif';
        ctx.fillText(`${v.iceSpeedLabel} • ${v.ends} Ends`, cx + 10, cy + 42);
        ctx.fillStyle = '#A7C7BC';
        ctx.font = '600 10.5px "Trebuchet MS", sans-serif';
        ctx.fillText(`vs ${v.opponentSkip}`, cx + 10, cy + 62);
        ctx.fillStyle = won ? '#6EE7B7' : '#CBD5E1';
        ctx.fillText(won ? '✓ TROPHY WON' : 'CLICK TO ENTER', cx + 10, cy + 100);

        this.registerButton('startCircuit', cx, cy, cw, ch, i);
      }
    } else if (state.menuTab === 'clinic') {
      const cols = 4;
      const cw = Math.floor((mw - 72) / cols);
      const ch = 78;
      for (let i = 0; i < CLINIC_PUZZLES.length; i++) {
        const p = CLINIC_PUZZLES[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = mx + 24 + col * (cw + 8);
        const cy = contentY + 6 + row * (ch + 10);
        const cleared = state.clinicCleared && state.clinicCleared.has(p.id);

        ctx.fillStyle = cleared ? 'rgba(34, 92, 62, 0.55)' : 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeStyle = cleared ? '#34D399' : 'rgba(217, 164, 65, 0.35)';
        ctx.strokeRect(cx, cy, cw, ch);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#D9A441';
        ctx.font = '700 10px "Trebuchet MS", sans-serif';
        ctx.fillText(`SHOT ${i + 1}${cleared ? ' ✓' : ''}`, cx + 8, cy + 17);
        ctx.fillStyle = '#F8F5EE';
        ctx.font = '700 11.5px Georgia, serif';
        ctx.fillText(p.title.slice(0, 21), cx + 8, cy + 38);
        ctx.fillStyle = '#9FC0B5';
        ctx.font = '600 10px "Trebuchet MS", sans-serif';
        ctx.fillText(p.tag, cx + 8, cy + 58);

        this.registerButton('startClinic', cx, cy, cw, ch, i);
      }
    }

    // Resume button if a match is already underway
    if (state.canResume) {
      const rx = mx + mw - 122;
      const ry = my + 16;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(rx, ry, 104, 28);
      ctx.strokeStyle = '#D9A441';
      ctx.strokeRect(rx, ry, 104, 28);
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RESUME PLAY', rx + 52, ry + 14);
      this.registerButton('resumeGame', rx, ry, 104, 28);
    }
  }

  drawEndSummaryModal(ctx, width, height, state) {
    // Positioned cleanly on the left half so the measured house & brass calipers stay completely visible!
    const mw = 390;
    const mh = 250;
    const mx = 42;
    const my = Math.round(84 + (height - 172 - mh) * 0.5);
    const res = state.lastEndOutcome;

    ctx.fillStyle = 'rgba(16, 33, 27, 0.95)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(mx, my, mw, mh);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#D9A441';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(`END ${state.currentEnd} OFFICIAL MEASURE`, mx + 22, my + 28);

    ctx.fillStyle = '#F8F5EE';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(res ? res.summary : 'End Complete', mx + 22, my + 60);

    // Points & Hammer transition
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 13px "Trebuchet MS", sans-serif';
    ctx.fillText(
      `Score: ${state.teamNames.red} ${state.totals.red}  —  ${state.teamNames.yellow} ${state.totals.yellow}`,
      mx + 22,
      my + 96
    );

    const nextHammerName = state.hammer === TEAM_RED ? state.teamNames.red : state.teamNames.yellow;
    drawHammerIcon(ctx, mx + 30, my + 128, 14, '#FACC15');
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText(`Next End Hammer: ${nextHammerName}`, mx + 48, my + 132);

    // Top 2 stone distances from pin
    const hr = state.houseResult;
    if (hr && hr.rankedStones.length > 0) {
      const s1 = hr.rankedStones[0];
      ctx.fillStyle = '#9FC0B5';
      ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
      ctx.fillText(
        `Shot Rock: ${state.teamNames[s1.team]} at ${s1.cmFromPin} cm from Button`,
        mx + 22,
        my + 162
      );
    }

    const bx = mx + 22;
    const by = my + mh - 56;
    const bw = mw - 44;
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(bx, by, bw, 38);
    ctx.fillStyle = '#12221D';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BEGIN NEXT END [SPACE]', bx + bw * 0.5, by + 19);
    this.registerButton('nextEnd', bx, by, bw, 38);
  }

  drawMatchOverModal(ctx, width, height, state) {
    const mw = 440;
    const mh = 250;
    const mx = Math.round((width - mw) * 0.5);
    const my = Math.round(84 + (height - 172 - mh) * 0.5);

    const redWon = state.totals.red > state.totals.yellow;
    ctx.fillStyle = 'rgba(16, 33, 27, 0.96)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#D9A441';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(mx, my, mw, mh);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#D9A441';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillText('FINAL SCORE • HANDSHAKE', mx + mw * 0.5, my + 34);

    ctx.fillStyle = '#F8F5EE';
    ctx.font = '700 28px Georgia, serif';
    ctx.fillText(
      redWon ? `${state.teamNames.red} WINS!` : `${state.teamNames.yellow} WINS!`,
      mx + mw * 0.5,
      my + 76
    );

    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(`${state.totals.red}  —  ${state.totals.yellow}`, mx + mw * 0.5, my + 120);

    const bw = 176;
    const by = my + mh - 60;
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(mx + 28, by, bw, 38);
    ctx.fillStyle = '#12221D';
    ctx.font = '700 13px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('REMATCH', mx + 28 + bw * 0.5, by + 19);
    this.registerButton('rematch', mx + 28, by, bw, 38);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(mx + mw - 28 - bw, by, bw, 38);
    ctx.strokeStyle = '#D9A441';
    ctx.strokeRect(mx + mw - 28 - bw, by, bw, 38);
    ctx.fillStyle = '#F8F5EE';
    ctx.fillText('CLUB MODES', mx + mw - 28 - bw * 0.5, by + 19);
    this.registerButton('openMenu', mx + mw - 28 - bw, by, bw, 38);
  }

  drawClinicResultModal(ctx, width, height, state) {
    const mw = 400;
    const mh = 220;
    const mx = 42;
    const my = Math.round(84 + (height - 172 - mh) * 0.5);
    const passed = state.clinicPassed;

    ctx.fillStyle = 'rgba(16, 33, 27, 0.96)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = passed ? '#34D399' : '#F87171';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(mx, my, mw, mh);

    ctx.textAlign = 'left';
    ctx.fillStyle = passed ? '#6EE7B7' : '#FCA5A5';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillText(passed ? 'CLINIC SHOT MASTERED' : 'TRY AGAIN — READ THE ICE', mx + 22, my + 30);

    ctx.fillStyle = '#F8F5EE';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(state.clinicPuzzle ? state.clinicPuzzle.title : 'Shot Clinic', mx + 22, my + 62);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 12.5px "Trebuchet MS", sans-serif';
    ctx.fillText(state.clinicFeedback || '', mx + 22, my + 102);

    const by = my + mh - 56;
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(mx + 22, by, 165, 36);
    ctx.fillStyle = '#12221D';
    ctx.font = '700 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(passed ? 'NEXT DRILL' : 'RETRY SHOT', mx + 22 + 82.5, by + 18);
    this.registerButton(passed ? 'nextClinic' : 'retryClinic', mx + 22, by, 165, 36);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(mx + 202, by, 174, 36);
    ctx.strokeStyle = '#D9A441';
    ctx.strokeRect(mx + 202, by, 174, 36);
    ctx.fillStyle = '#F8F5EE';
    ctx.fillText('ALL 12 SHOTS', mx + 202 + 87, by + 18);
    this.registerButton('openClinicMenu', mx + 202, by, 174, 36);
  }
}
