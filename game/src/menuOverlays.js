// Modal overlays for PEBBLELINE: Title & Mode Hub (Quick Match, Club Circuit, Shot Clinic),
// Official End Measure Card, Shot Clinic Result Card, and Match Handshake Finale.

import { TEAM_RED, CLUB_VENUES } from './rinkConfig.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';

export function drawBrassHammerIcon(ctx, x, y, size, color = '#FACC15') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.55);
  ctx.strokeStyle = '#C9964B';
  ctx.lineWidth = Math.max(2.4, size * 0.21);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.56);
  ctx.lineTo(0, -size * 0.34);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#14221D';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-size * 0.50, -size * 0.60, size, size * 0.36);
  ctx.strokeRect(-size * 0.50, -size * 0.60, size, size * 0.36);
  ctx.restore();
}

export function drawGameOverlay(ctx, width, height, state, registerButton) {
  if (!state.overlay) return;

  ctx.save();
  const isSideCard = state.overlay === 'endSummary' || state.overlay === 'clinicResult';
  ctx.fillStyle = isSideCard ? 'rgba(11, 20, 18, 0.08)' : 'rgba(10, 19, 16, 0.76)';
  ctx.fillRect(0, 76, width, height - 144);

  if (state.overlay === 'title') {
    drawTitleModal(ctx, width, height, state, registerButton);
  } else if (state.overlay === 'endSummary') {
    drawEndSummaryCard(ctx, width, height, state, registerButton);
  } else if (state.overlay === 'matchOver') {
    drawMatchOverModal(ctx, width, height, state, registerButton);
  } else if (state.overlay === 'clinicResult') {
    drawClinicResultCard(ctx, width, height, state, registerButton);
  }
  ctx.restore();
}

function drawTitleModal(ctx, width, height, state, registerButton) {
  const mw = Math.min(880, width - 64);
  const mh = Math.min(488, height - 180);
  const mx = Math.round((width - mw) * 0.5);
  const my = Math.round(76 + (height - 144 - mh) * 0.5);

  ctx.fillStyle = '#13241E';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#D4A13E';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.fillStyle = '#F7F3E9';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PEBBLELINE', mx + mw * 0.5, my + 38);

  ctx.fillStyle = '#D4A13E';
  ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `HERITAGE GRANITE CURLING • LIVING PEBBLE ICE • ${CLUB_VENUES.length} CLUBS • ${CLINIC_PUZZLES.length} TACTICAL SHOTS`,
    mx + mw * 0.5,
    my + 66
  );

  const tabs = [
    { id: 'tabQuick', key: 'quick', label: 'QUICK MATCH' },
    { id: 'tabCircuit', key: 'circuit', label: `CLUB CIRCUIT (${CLUB_VENUES.length} RINKS)` },
    { id: 'tabClinic', key: 'clinic', label: `SHOT CLINIC (${CLINIC_PUZZLES.length} DRILLS)` },
  ];
  const tabW = Math.floor((mw - 64) / 3);
  for (let i = 0; i < tabs.length; i++) {
    const tx = mx + 24 + i * (tabW + 8);
    const ty = my + 86;
    const active = state.menuTab === tabs[i].key;
    ctx.fillStyle = active ? '#D4A13E' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(tx, ty, tabW, 30);
    ctx.fillStyle = active ? '#12221D' : '#E2E8F0';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tabs[i].label, tx + tabW * 0.5, ty + 15);
    registerButton(tabs[i].id, tx, ty, tabW, 30, tabs[i].key);
  }

  const contentY = my + 130;
  if (state.menuTab === 'quick') {
    ctx.fillStyle = '#EAE5D9';
    ctx.font = '600 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Sweep glossy lanes into real pebbled ice. Every polished track stays faster & straighter all end.',
      mx + mw * 0.5,
      contentY + 14
    );
    ctx.fillStyle = '#9FC0B5';
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    ctx.fillText(
      '5-Rock Free Guard Zone • Hammer Advantage • Dual Sweep-Curve Preview • Brass Caliper Measures',
      mx + mw * 0.5,
      contentY + 38
    );

    const cards = [
      { id: 'startQuick4', label: '4-END CLUB GAME', sub: '1P vs AI Skip • Kilsyth Hall', ends: 4, twoP: false },
      { id: 'startQuick6', label: '6-END BONSPIEL', sub: '1P vs Championship Skip', ends: 6, twoP: false },
      { id: 'startQuick2P', label: '2-PLAYER DUEL', sub: '4 Ends • Local Pass & Play', ends: 4, twoP: true },
    ];
    const cw = Math.floor((mw - 80) / 3);
    for (let i = 0; i < cards.length; i++) {
      const cx = mx + 24 + i * (cw + 16);
      const cy = contentY + 66;
      ctx.fillStyle = i === 0 ? '#204536' : 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(cx, cy, cw, 118);
      ctx.strokeStyle = i === 0 ? '#D4A13E' : 'rgba(212, 161, 62, 0.35)';
      ctx.lineWidth = i === 0 ? 2 : 1;
      ctx.strokeRect(cx, cy, cw, 118);

      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(cards[i].label, cx + cw * 0.5, cy + 38);
      ctx.fillStyle = '#A7C7BC';
      ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
      ctx.fillText(cards[i].sub, cx + cw * 0.5, cy + 66);
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
      ctx.fillText('PLAY NOW', cx + cw * 0.5, cy + 96);
      registerButton('startQuick', cx, cy, cw, 118, cards[i]);
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
    ctx.fillText(
      'AIM: Mouse / ↑↓  |  CURL: Q/E or Right-Click  |  WEIGHT: 1-6 / Scroll  |  DELIVER: Click / Space  |  SWEEP: Scrub Mouse / Space  |  ICE MAP: I',
      mx + mw * 0.5,
      my + mh - 34
    );
  } else if (state.menuTab === 'circuit') {
    const cols = CLUB_VENUES.length > 6 ? 4 : 3;
    const cw = Math.floor((mw - 48 - (cols - 1) * 12) / cols);
    const ch = 132;
    for (let i = 0; i < CLUB_VENUES.length; i++) {
      const v = CLUB_VENUES[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = mx + 24 + col * (cw + 12);
      const cy = contentY + 6 + row * (ch + 12);
      const won = state.circuitWins && state.circuitWins.has(v.id);

      ctx.fillStyle = won ? 'rgba(34, 92, 62, 0.55)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = won ? '#34D399' : 'rgba(212, 161, 62, 0.42)';
      ctx.strokeRect(cx, cy, cw, ch);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 12.5px Georgia, serif';
      ctx.fillText(`${i + 1}. ${v.name}`, cx + 10, cy + 22);
      ctx.fillStyle = '#D4A13E';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.fillText(`${v.iceSpeedLabel} • ${v.ends} Ends`, cx + 10, cy + 44);
      ctx.fillStyle = '#A7C7BC';
      ctx.font = '600 10.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`vs ${v.opponentSkip}`, cx + 10, cy + 66);
      ctx.fillStyle = won ? '#6EE7B7' : '#CBD5E1';
      ctx.fillText(won ? '✓ TROPHY WON' : 'ENTER CLUB', cx + 10, cy + 108);

      registerButton('startCircuit', cx, cy, cw, ch, i);
    }
  } else if (state.menuTab === 'clinic') {
    const cols = CLINIC_PUZZLES.length > 12 ? 6 : 4;
    const cw = Math.floor((mw - 48 - (cols - 1) * 8) / cols);
    const ch = 88;
    for (let i = 0; i < CLINIC_PUZZLES.length; i++) {
      const p = CLINIC_PUZZLES[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = mx + 24 + col * (cw + 8);
      const cy = contentY + 4 + row * (ch + 10);
      const cleared = state.clinicCleared && state.clinicCleared.has(p.id);

      ctx.fillStyle = cleared ? 'rgba(34, 92, 62, 0.55)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = cleared ? '#34D399' : 'rgba(212, 161, 62, 0.35)';
      ctx.strokeRect(cx, cy, cw, ch);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#D4A13E';
      ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`SHOT ${i + 1}${cleared ? ' ✓' : ''}`, cx + 7, cy + 16);
      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 11px Georgia, serif';
      ctx.fillText(p.title.slice(0, 18), cx + 7, cy + 38);
      ctx.fillStyle = '#9FC0B5';
      ctx.font = '600 9.5px "Trebuchet MS", sans-serif';
      ctx.fillText(p.tag, cx + 7, cy + 62);

      registerButton('startClinic', cx, cy, cw, ch, i);
    }
  }

  if (state.canResume) {
    const rx = mx + mw - 122;
    const ry = my + 16;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(rx, ry, 104, 28);
    ctx.strokeStyle = '#D4A13E';
    ctx.strokeRect(rx, ry, 104, 28);
    ctx.fillStyle = '#F8F5EE';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESUME PLAY', rx + 52, ry + 14);
    registerButton('resumeGame', rx, ry, 104, 28);
  }
}

function drawEndSummaryCard(ctx, width, height, state, registerButton) {
  // Compact heritage card pinned cleanly to the far left so the entire house & caliper remain unobstructed
  const mw = 356;
  const mh = 236;
  const mx = 24;
  const my = Math.round(88 + (height - 172 - mh) * 0.5);
  const res = state.lastEndOutcome;

  ctx.fillStyle = 'rgba(16, 33, 27, 0.94)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#D4A13E';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#D4A13E';
  ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
  ctx.fillText(`END ${state.currentEnd} • OFFICIAL CALIPER MEASURE`, mx + 20, my + 24);

  const headline = res ? res.summary : 'End Complete';
  ctx.fillStyle = '#F8F5EE';
  let headSize = 20;
  ctx.font = `700 ${headSize}px Georgia, serif`;
  while (headSize > 14 && ctx.measureText(headline).width > mw - 40) {
    headSize -= 1;
    ctx.font = `700 ${headSize}px Georgia, serif`;
  }
  ctx.fillText(headline, mx + 20, my + 56);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `Match: ${state.teamNames.red} ${state.totals.red}  —  ${state.teamNames.yellow} ${state.totals.yellow}`,
    mx + 20,
    my + 88
  );

  const nextHammerName = state.hammer === TEAM_RED ? state.teamNames.red : state.teamNames.yellow;
  drawBrassHammerIcon(ctx, mx + 29, my + 118, 15, '#FACC15');
  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 12.5px "Trebuchet MS", sans-serif';
  ctx.fillText(`Next End Hammer: ${nextHammerName}`, mx + 46, my + 119);

  const hr = state.houseResult;
  if (hr && hr.rankedStones.length > 0) {
    const s1 = hr.rankedStones[0];
    const s2 = hr.rankedStones[1];
    ctx.fillStyle = '#9FC0B5';
    ctx.font = '600 11.5px "Trebuchet MS", sans-serif';
    const marginText = s2 ? ` (${Math.max(1, s2.cmFromPin - s1.cmFromPin)}cm margin)` : '';
    ctx.fillText(
      `Shot Rock: ${state.teamNames[s1.team]} at ${s1.cmFromPin}cm${marginText}`,
      mx + 20,
      my + 150
    );
  }

  const bx = mx + 20;
  const by = my + mh - 54;
  const bw = mw - 40;
  ctx.fillStyle = '#D4A13E';
  ctx.fillRect(bx, by, bw, 36);
  ctx.fillStyle = '#12221D';
  ctx.font = '700 13.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEGIN NEXT END [SPACE]', bx + bw * 0.5, by + 18);
  registerButton('nextEnd', bx, by, bw, 36);
}

function drawMatchOverModal(ctx, width, height, state, registerButton) {
  const mw = 440;
  const mh = 250;
  const mx = Math.round((width - mw) * 0.5);
  const my = Math.round(88 + (height - 172 - mh) * 0.5);

  const redWon = state.totals.red > state.totals.yellow;
  ctx.fillStyle = 'rgba(16, 33, 27, 0.96)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#D4A13E';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#D4A13E';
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
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`${state.totals.red}  —  ${state.totals.yellow}`, mx + mw * 0.5, my + 122);

  const bw = 176;
  const by = my + mh - 60;
  ctx.fillStyle = '#D4A13E';
  ctx.fillRect(mx + 28, by, bw, 38);
  ctx.fillStyle = '#12221D';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('REMATCH', mx + 28 + bw * 0.5, by + 19);
  registerButton('rematch', mx + 28, by, bw, 38);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(mx + mw - 28 - bw, by, bw, 38);
  ctx.strokeStyle = '#D4A13E';
  ctx.strokeRect(mx + mw - 28 - bw, by, bw, 38);
  ctx.fillStyle = '#F8F5EE';
  ctx.fillText('CLUB MODES', mx + mw - 28 - bw * 0.5, by + 19);
  registerButton('openMenu', mx + mw - 28 - bw, by, bw, 38);
}

function drawClinicResultCard(ctx, width, height, state, registerButton) {
  const mw = 350;
  const mh = 216;
  const mx = 28;
  const my = Math.round(88 + (height - 172 - mh) * 0.5);
  const passed = state.clinicPassed;

  ctx.fillStyle = 'rgba(16, 33, 27, 0.96)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = passed ? '#34D399' : '#F87171';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = passed ? '#6EE7B7' : '#FCA5A5';
  ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
  ctx.fillText(passed ? 'CLINIC SHOT MASTERED' : 'TRY AGAIN — READ THE ICE', mx + 20, my + 28);

  ctx.fillStyle = '#F8F5EE';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(state.clinicPuzzle ? state.clinicPuzzle.title : 'Shot Clinic', mx + 20, my + 60);

  ctx.fillStyle = '#D6E2DF';
  ctx.font = '600 12px "Trebuchet MS", sans-serif';
  const msg = state.clinicFeedback || '';
  ctx.fillText(msg.slice(0, 44), mx + 20, my + 98);
  if (msg.length > 44) {
    ctx.fillText(msg.slice(44, 88), mx + 20, my + 118);
  }

  const bw = 144;
  const by = my + mh - 54;
  ctx.fillStyle = passed ? '#34D399' : '#D4A13E';
  ctx.fillRect(mx + 20, by, bw, 36);
  ctx.fillStyle = '#0F1F1A';
  ctx.font = '700 12.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(passed ? 'NEXT SHOT' : 'RETRY SHOT', mx + 20 + bw * 0.5, by + 18);
  registerButton(passed ? 'nextClinic' : 'retryClinic', mx + 20, by, bw, 36);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(mx + mw - 20 - bw, by, bw, 36);
  ctx.strokeStyle = '#D4A13E';
  ctx.strokeRect(mx + mw - 20 - bw, by, bw, 36);
  ctx.fillStyle = '#F8F5EE';
  ctx.fillText('ALL SHOTS', mx + mw - 20 - bw * 0.5, by + 18);
  registerButton('openClinicMenu', mx + mw - 20 - bw, by, bw, 36);
}
