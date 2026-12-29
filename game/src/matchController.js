// Core curling match state machine:
// coordinates Quick Match, 6-Club Circuit, 12-Shot Tactical Clinic,
// physics stepping, hit-stop & micro-shake feel, AI skip turns, and scoring.

import {
  SHEET,
  PHYSICS,
  TEAM_RED,
  TEAM_YELLOW,
  CLUB_VENUES,
} from './rinkConfig.js';
import { IcePebbleMap } from './icePebbleMap.js';
import {
  createStone,
  weightFactorToSpeed,
  computeDeliveryVelocity,
  stepCurlingPhysics,
  simulateDualShotPreview,
  speedOf,
} from './curlingPhysics.js';
import { SweepingController } from './sweepingMechanics.js';
import {
  snapshotStonesForFgz,
  resolveShotRules,
  measureHouse,
  applyEndScoring,
} from './curlingRules.js';
import { chooseAiSkipShot, generateSkipAdvice } from './skipTacticsAi.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';
import { CurlingAudioFoley } from './audioFoley.js';
import { RinkRenderer } from './rinkRenderer.js';
import { StoneVisualsRenderer } from './stoneVisuals.js';
import { ScoreboardHud } from './scoreboardHud.js';

export class MatchController {
  constructor() {
    this.pebbleMap = new IcePebbleMap();
    this.sweep = new SweepingController();
    this.audio = new CurlingAudioFoley();
    this.rinkRenderer = new RinkRenderer();
    this.stoneVisuals = new StoneVisualsRenderer();
    this.hud = new ScoreboardHud();

    this.mode = 'quick'; // 'quick' | 'circuit' | 'clinic'
    this.twoPlayer = false;
    this.venueIndex = 0;
    this.venue = CLUB_VENUES[0];
    this.clinicIndex = 0;
    this.clinicPuzzle = null;
    this.clinicPassed = false;
    this.clinicFeedback = '';
    this.circuitWins = new Set();
    this.clinicCleared = new Set();

    this.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'MORAY' };
    this.totalEnds = 4;
    this.currentEnd = 1;
    this.hammer = TEAM_RED;
    this.currentTeam = TEAM_YELLOW;
    this.endScores = { [TEAM_RED]: [], [TEAM_YELLOW]: [] };
    this.totals = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
    this.stonesRemaining = { [TEAM_RED]: 8, [TEAM_YELLOW]: 8 };

    this.stones = [];
    this.nextStoneId = 1;
    this.activeStoneId = null;
    this.shotInEnd = 1;
    this.preShotSnapshot = null;
    this.houseResult = measureHouse([]);
    this.lastEndOutcome = null;

    this.phase = 'aim'; // 'aim' | 'sliding' | 'aiThink' | 'endSummary' | 'matchOver'
    this.overlay = 'title'; // null | 'title' | 'endSummary' | 'matchOver' | 'clinicResult'
    this.menuTab = 'quick';
    this.canResume = false;
    this.cameraMode = 'full'; // 'full' | 'house'
    this.showIceMap = false;
    this.statusMessage = '';

    this.aim = {
      broomX: SHEET.teeX,
      broomY: -0.74,
      hackY: 0,
      turnDir: 1,
      weightFactor: 0.36,
      charging: false,
      chargeWeight: 0.36,
      chargeDir: 1,
      chargeElapsed: 0,
    };

    this.preview = null;
    this.previewDirty = true;
    this.aiThinkTimer = 0;
    this.aiPendingShot = null;

    // Sakurai juice: hit-stop freeze frames & directional micro-shake on granite collisions
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;

    this.lastView = null;
    this.physicsAccum = 0;

    // Prepare a welcoming live curling end behind the initial title modal
    this.startQuickMatch(4, false, true);
  }

  isHumanActive() {
    if (this.overlay) return false;
    if (this.mode === 'clinic') return true;
    if (this.twoPlayer) return true;
    return this.currentTeam === TEAM_RED;
  }

  startQuickMatch(ends = 4, twoPlayer = false, keepTitleOpen = false) {
    this.mode = 'quick';
    this.twoPlayer = twoPlayer;
    this.venueIndex = ends >= 6 ? 5 : 0;
    this.venue = CLUB_VENUES[this.venueIndex];
    this.teamNames = {
      [TEAM_RED]: 'KILSYTH',
      [TEAM_YELLOW]: twoPlayer ? 'DUNDEE' : this.venue.opponentName,
    };
    this.totalEnds = ends;
    this.currentEnd = 1;
    this.hammer = TEAM_RED;
    this.endScores = { [TEAM_RED]: [], [TEAM_YELLOW]: [] };
    this.totals = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
    this.overlay = keepTitleOpen ? 'title' : null;
    this.canResume = !keepTitleOpen;
    this.beginEnd(1);
  }

  startCircuitVenue(index) {
    this.mode = 'circuit';
    this.twoPlayer = false;
    this.venueIndex = index % CLUB_VENUES.length;
    this.venue = CLUB_VENUES[this.venueIndex];
    this.teamNames = {
      [TEAM_RED]: 'KILSYTH',
      [TEAM_YELLOW]: this.venue.opponentName,
    };
    this.totalEnds = this.venue.ends;
    this.currentEnd = 1;
    this.hammer = TEAM_RED;
    this.endScores = { [TEAM_RED]: [], [TEAM_YELLOW]: [] };
    this.totals = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
    this.overlay = null;
    this.canResume = true;
    this.beginEnd(1);
  }

  startClinicPuzzle(index) {
    this.mode = 'clinic';
    this.twoPlayer = false;
    this.clinicIndex = ((index % CLINIC_PUZZLES.length) + CLINIC_PUZZLES.length) % CLINIC_PUZZLES.length;
    const puzzle = CLINIC_PUZZLES[this.clinicIndex];
    this.clinicPuzzle = puzzle;
    this.venueIndex = puzzle.venueIndex;
    this.venue = CLUB_VENUES[this.venueIndex];
    this.teamNames = { [TEAM_RED]: 'KILSYTH', [TEAM_YELLOW]: 'CLINIC' };
    this.totalEnds = 1;
    this.currentEnd = 1;
    this.hammer = TEAM_RED;
    this.currentTeam = TEAM_RED;
    this.endScores = { [TEAM_RED]: [], [TEAM_YELLOW]: [] };
    this.totals = { [TEAM_RED]: 0, [TEAM_YELLOW]: 0 };
    this.stonesRemaining = { [TEAM_RED]: 1, [TEAM_YELLOW]: 0 };
    this.stones = [];
    this.nextStoneId = 1;
    this.activeStoneId = null;
    this.shotInEnd = 16; // Last rock clinic feel (no FGZ block on clinic takeouts)
    this.pebbleMap.resetForEnd(this.venue.frostPattern, 2);
    this.sweep.reset();

    for (let i = 0; i < puzzle.stones.length; i++) {
      const ps = puzzle.stones[i];
      this.stones.push(
        createStone({
          id: this.nextStoneId++,
          team: ps.team,
          x: ps.x,
          y: ps.y,
        })
      );
    }

    this.aim.broomX = SHEET.teeX;
    this.aim.broomY = puzzle.defaultAim.broomY;
    this.aim.turnDir = puzzle.defaultAim.turnDir;
    this.aim.weightFactor = puzzle.defaultAim.weightFactor;
    this.aim.charging = false;
    this.phase = 'aim';
    this.overlay = null;
    this.canResume = true;
    this.clinicPassed = false;
    this.clinicFeedback = '';
    this.houseResult = measureHouse(this.stones);
    this.statusMessage = `Clinic: ${puzzle.advice}`;
    this.previewDirty = true;
  }

  beginEnd(endNum) {
    this.currentEnd = endNum;
    this.stones = [];
    this.nextStoneId = 1;
    this.activeStoneId = null;
    this.stonesRemaining = { [TEAM_RED]: 8, [TEAM_YELLOW]: 8 };
    this.shotInEnd = 1;
    // Non-hammer team always throws first in curling
    this.currentTeam = this.hammer === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
    this.pebbleMap.resetForEnd(this.venue.frostPattern, endNum);
    this.sweep.reset();
    this.houseResult = measureHouse(this.stones);
    this.lastEndOutcome = null;
    this.prepareTurn();
  }

  prepareTurn() {
    this.aim.charging = false;
    this.aim.broomX = SHEET.teeX;
    this.previewDirty = true;
    this.houseResult = measureHouse(this.stones);

    if (this.overlay === 'title') {
      this.phase = 'aim';
      return;
    }

    if (this.isHumanActive()) {
      this.phase = 'aim';
      this.statusMessage =
        this.mode === 'clinic' && this.clinicPuzzle
          ? `Clinic: ${this.clinicPuzzle.advice}`
          : generateSkipAdvice(this.stones, this.currentTeam, this.hammer, this.shotInEnd);
    } else {
      this.phase = 'aiThink';
      this.aiThinkTimer = 0.72;
      this.aiPendingShot = chooseAiSkipShot({
        stones: this.stones,
        pebbleMap: this.pebbleMap,
        venue: this.venue,
        aiTeam: this.currentTeam,
        hammer: this.hammer,
        shotInEnd: this.shotInEnd,
        stonesRemainingAi: this.stonesRemaining[this.currentTeam],
      });
      this.statusMessage = `${this.teamNames[this.currentTeam]} Skip calls: ${this.aiPendingShot.label}`;
    }
  }

  setBroomY(y) {
    this.aim.broomY = y;
    this.previewDirty = true;
  }

  setTurnDir(dir) {
    this.aim.turnDir = dir >= 0 ? 1 : -1;
    this.previewDirty = true;
    this.audio.playUiTick();
  }

  toggleTurnDir() {
    this.setTurnDir(-this.aim.turnDir);
  }

  setWeight(wf) {
    this.aim.weightFactor = Math.max(0.18, Math.min(1.0, wf));
    this.previewDirty = true;
  }

  adjustWeight(delta) {
    this.setWeight(this.aim.weightFactor + delta);
  }

  beginChargeDelivery() {
    if (this.phase !== 'aim' || !this.isHumanActive()) return;
    this.aim.charging = true;
    this.aim.chargeElapsed = 0;
    this.aim.chargeWeight = this.aim.weightFactor;
    this.aim.chargeDir = 1;
  }

  releaseChargeDelivery() {
    if (!this.aim.charging) return;
    this.aim.charging = false;
    // Quick click (<0.18s) uses the calibrated weight set by preset/scroll; holding sweeps power bar
    const finalWeight = this.aim.chargeElapsed < 0.18 ? this.aim.weightFactor : this.aim.chargeWeight;
    this.aim.weightFactor = finalWeight;
    this.deliverStone(this.aim.broomX, this.aim.broomY, this.aim.turnDir, finalWeight);
  }

  deliverWithCurrentWeight() {
    if (this.phase !== 'aim' || !this.isHumanActive()) return;
    this.deliverStone(this.aim.broomX, this.aim.broomY, this.aim.turnDir, this.aim.weightFactor);
  }

  deliverStone(broomX, broomY, turnDir, weightFactor) {
    if (this.stonesRemaining[this.currentTeam] <= 0) return;

    this.preShotSnapshot = snapshotStonesForFgz(this.stones);
    this.pebbleMap.advanceBetweenShots();

    const speed = weightFactorToSpeed(weightFactor, this.venue ? this.venue.muScale : 1.0);
    const { vx, vy } = computeDeliveryVelocity(broomX, broomY, speed, this.aim.hackY);
    const stone = createStone({
      id: this.nextStoneId++,
      team: this.currentTeam,
      x: SHEET.hackX,
      y: this.aim.hackY,
      vx,
      vy,
      spin: turnDir * PHYSICS.defaultSpinRate,
      thrownIndex: this.shotInEnd,
    });

    this.stones.push(stone);
    this.activeStoneId = stone.id;
    this.stonesRemaining[this.currentTeam] = Math.max(0, this.stonesRemaining[this.currentTeam] - 1);
    this.sweep.attachStone(stone.id);
    this.phase = 'sliding';
    this.audio.playRelease();

    const shotType = weightFactor < 0.26 ? 'Guard' : weightFactor < 0.48 ? 'Draw' : 'Takeout';
    this.statusMessage = `${this.teamNames[this.currentTeam]} delivers ${shotType} (${turnDir > 0 ? 'In-Turn' : 'Out-Turn'})`;
  }

  onSweepScrub(amount, bias) {
    if (this.phase !== 'sliding') return;
    this.sweep.addScrubImpulse(amount, bias);
  }

  toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'full' ? 'house' : 'full';
    this.audio.playUiTick();
  }

  toggleIceMap() {
    this.showIceMap = !this.showIceMap;
    this.audio.playUiTick();
  }

  toggleMute() {
    this.audio.toggleMute();
  }

  toggleMenuOverlay() {
    if (this.overlay === 'title' && this.canResume) {
      this.overlay = null;
    } else if (!this.overlay) {
      this.overlay = 'title';
    }
    this.audio.playUiTick();
  }

  handleHudButton(hit, pos) {
    this.audio.playUiTick();
    switch (hit.id) {
      case 'toggleCamera':
        this.toggleCameraMode();
        break;
      case 'toggleIceMap':
        this.toggleIceMap();
        break;
      case 'toggleMute':
        this.toggleMute();
        break;
      case 'openMenu':
        this.overlay = 'title';
        break;
      case 'openClinicMenu':
        this.menuTab = 'clinic';
        this.overlay = 'title';
        break;
      case 'resumeGame':
        this.overlay = null;
        if (this.phase === 'aim' && !this.isHumanActive()) this.prepareTurn();
        break;
      case 'tabQuick':
      case 'tabCircuit':
      case 'tabClinic':
        this.menuTab = hit.payload;
        break;
      case 'startQuick':
        this.startQuickMatch(hit.payload.ends, hit.payload.twoP, false);
        break;
      case 'startCircuit':
        this.startCircuitVenue(hit.payload);
        break;
      case 'startClinic':
        this.startClinicPuzzle(hit.payload);
        break;
      case 'turnOut':
        this.setTurnDir(-1);
        break;
      case 'turnIn':
        this.setTurnDir(1);
        break;
      case 'preset':
        this.setWeight(hit.payload);
        break;
      case 'weightBar': {
        const frac = (pos.x - hit.payload.x) / hit.payload.w;
        this.setWeight(frac);
        break;
      }
      case 'deliverStone':
        this.deliverWithCurrentWeight();
        break;
      case 'nextEnd':
        this.startNextEnd();
        break;
      case 'rematch':
        if (this.mode === 'circuit') this.startCircuitVenue(this.venueIndex);
        else this.startQuickMatch(this.totalEnds, this.twoPlayer, false);
        break;
      case 'retryClinic':
        this.startClinicPuzzle(this.clinicIndex);
        break;
      case 'nextClinic':
        this.startClinicPuzzle((this.clinicIndex + 1) % CLINIC_PUZZLES.length);
        break;
    }
  }

  startNextEnd() {
    this.overlay = null;
    this.beginEnd(this.currentEnd + 1);
  }

  finishShot() {
    const notices = resolveShotRules(this.stones, this.activeStoneId, this.shotInEnd, this.preShotSnapshot);
    this.houseResult = measureHouse(this.stones);
    this.audio.updateContinuous(0, 0, 0);

    if (this.mode === 'clinic' && this.clinicPuzzle) {
      const verdict = this.clinicPuzzle.check(this.stones);
      this.clinicPassed = verdict.pass;
      this.clinicFeedback = verdict.msg;
      if (verdict.pass) {
        this.clinicCleared.add(this.clinicPuzzle.id);
        this.audio.playScoreChime(3, true);
      } else {
        this.audio.playScoreChime(1, false);
      }
      this.phase = 'endSummary';
      this.overlay = 'clinicResult';
      return;
    }

    if (notices.length > 0) {
      this.statusMessage = notices[0];
    }

    const totalLeft = this.stonesRemaining[TEAM_RED] + this.stonesRemaining[TEAM_YELLOW];
    if (totalLeft === 0) {
      const outcome = applyEndScoring(this, this.houseResult);
      this.lastEndOutcome = outcome;
      this.statusMessage = outcome.summary;
      this.audio.playScoreChime(
        Math.max(outcome.redPts, outcome.yellowPts, 1),
        outcome.redPts >= outcome.yellowPts
      );

      const reachedTarget = this.currentEnd >= this.totalEnds;
      const isTied = this.totals[TEAM_RED] === this.totals[TEAM_YELLOW];
      if (reachedTarget && !isTied) {
        this.phase = 'matchOver';
        this.overlay = 'matchOver';
        if (this.mode === 'circuit' && this.totals[TEAM_RED] > this.totals[TEAM_YELLOW]) {
          this.circuitWins.add(this.venue.id);
        }
      } else {
        this.phase = 'endSummary';
        this.overlay = 'endSummary';
      }
      return;
    }

    // Alternate turn
    this.shotInEnd += 1;
    this.currentTeam = this.currentTeam === TEAM_RED ? TEAM_YELLOW : TEAM_RED;
    this.prepareTurn();
  }

  update(dt, input) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
    }

    this.stoneVisuals.updateEffects(safeDt);

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - safeDt);
      return;
    }

    if (this.aim.charging && this.phase === 'aim') {
      this.aim.chargeElapsed += safeDt;
      if (this.aim.chargeElapsed >= 0.18) {
        this.aim.chargeWeight += this.aim.chargeDir * safeDt * 0.72;
        if (this.aim.chargeWeight >= 1.0) {
          this.aim.chargeWeight = 1.0;
          this.aim.chargeDir = -1;
        } else if (this.aim.chargeWeight <= 0.18) {
          this.aim.chargeWeight = 0.18;
          this.aim.chargeDir = 1;
        }
      }
    }

    if (this.phase === 'aim' && this.previewDirty && !this.overlay) {
      const speed = weightFactorToSpeed(this.aim.weightFactor, this.venue ? this.venue.muScale : 1.0);
      this.preview = simulateDualShotPreview({
        broomX: this.aim.broomX,
        broomY: this.aim.broomY,
        speed,
        turnDir: this.aim.turnDir,
        hackY: this.aim.hackY,
        existingStones: this.stones,
        pebbleMap: this.pebbleMap,
        venue: this.venue,
      });
      this.previewDirty = false;
    }

    if (this.phase === 'aiThink' && !this.overlay) {
      this.aiThinkTimer -= safeDt;
      if (this.aiThinkTimer <= 0 && this.aiPendingShot) {
        const s = this.aiPendingShot;
        this.aim.broomX = s.broomX;
        this.aim.broomY = s.broomY;
        this.aim.turnDir = s.turnDir;
        this.aim.weightFactor = s.weightFactor;
        this.deliverStone(s.broomX, s.broomY, s.turnDir, s.weightFactor);
      }
      return;
    }

    if (this.phase === 'sliding') {
      const activeStone = this.stones.find((s) => s.id === this.activeStoneId);
      const isHuman = this.isHumanActive();

      // AI sweeper calls sweep intelligently when stone is approaching house
      if (!isHuman && activeStone && activeStone.active && this.aiPendingShot) {
        if (
          this.aiPendingShot.desiredSweep > 0.15 &&
          activeStone.x > SHEET.nearHogX + 2.0 &&
          activeStone.x < SHEET.teeX - 1.2 &&
          speedOf(activeStone) > 0.35
        ) {
          this.sweep.addScrubImpulse(this.aiPendingShot.desiredSweep * safeDt * 3.8, 0);
        }
      }

      const holdSweep = isHuman && input ? input.isSweepHeld() : false;
      const bias = isHuman && input ? input.getSweepBias() : 0;
      this.sweep.update(safeDt, activeStone, this.pebbleMap, holdSweep, bias);

      // Fixed-timestep curling physics sub-stepping
      this.physicsAccum += safeDt;
      let anyMoving = false;
      let maxSpd = 0;

      while (this.physicsAccum >= PHYSICS.step) {
        this.physicsAccum -= PHYSICS.step;
        const ev = stepCurlingPhysics(this.stones, this.pebbleMap, this.venue, this.sweep, PHYSICS.step);
        anyMoving = ev.anyMoving;

        for (let i = 0; i < ev.collisions.length; i++) {
          const col = ev.collisions[i];
          this.stoneVisuals.spawnImpactEffect(col.x, col.y, col.speed);
          this.audio.playGraniteHit(col.speed);

          // Sakurai hit-stop & calibrated micro-shake for granite clacks
          if (col.speed > 1.15) {
            this.hitStopTimer = Math.min(0.065, 0.022 + col.speed * 0.011);
            this.shakeTimer = 0.18;
            this.shakeIntensity = Math.min(7, col.speed * 1.9);
          }
        }
      }

      for (let i = 0; i < this.stones.length; i++) {
        if (this.stones[i].active) {
          maxSpd = Math.max(maxSpd, speedOf(this.stones[i]));
        }
      }
      this.audio.updateContinuous(maxSpd, this.sweep.intensity, this.sweep.strokePhase);
      this.houseResult = measureHouse(this.stones);

      if (!anyMoving && maxSpd < PHYSICS.minSpeed) {
        this.physicsAccum = 0;
        this.finishShot();
      }
    }
  }

  render(ctx, width, height) {
    this.hud.clearButtons();

    const activeStone = this.stones.find((s) => s.id === this.activeStoneId);
    const view = this.rinkRenderer.computeViewport(
      width,
      height,
      this.cameraMode,
      activeStone ? activeStone.x : SHEET.teeX
    );
    this.lastView = view;

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.18);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 1.5);
    }

    // 1. Overhead rink, wood boards, pebble ice, frost seams, brush trails, house rings
    this.rinkRenderer.drawRink(ctx, view, width, height, this.venue, this.pebbleMap, {
      fgzActive: this.mode !== 'clinic' && this.phase !== 'endSummary' && this.phase !== 'matchOver' && this.shotInEnd <= 5,
      shotInEnd: this.shotInEnd,
      showIceMap: this.showIceMap,
    });

    // 2. Aim broom & physics-matched dual curl trajectory preview
    if (this.phase === 'aim' && this.isHumanActive() && !this.overlay) {
      this.stoneVisuals.drawAimAndPreview(ctx, view, this.aim, this.preview, this.currentTeam);
    }

    // 3. Granite stones & smooth live motion ribbons
    this.stoneVisuals.drawStones(ctx, view, this.stones, this.activeStoneId, this.houseResult, this.phase === 'sliding');

    // 4. Precision brass caliper measurement when end completes or stationary close measure
    if (
      this.phase === 'endSummary' ||
      this.overlay === 'endSummary' ||
      (this.phase !== 'sliding' && this.houseResult && this.houseResult.measureCall)
    ) {
      this.rinkRenderer.drawMeasureCalipers(ctx, view, this.houseResult);
    }

    // 5. Two animated top-down sweepers with stone collision avoidance
    if (this.phase === 'sliding' && activeStone) {
      this.stoneVisuals.drawSweepers(ctx, view, activeStone, this.stones, this.sweep);
    }

    // 6. Frost spray & collision impact shockwaves
    this.stoneVisuals.drawParticlesAndImpacts(ctx, view, this.sweep);

    ctx.restore();

    // 7. Heritage top scoreboard, bottom tactical console & any active modal
    const hudState = {
      mode: this.mode,
      twoPlayer: this.twoPlayer,
      venueIndex: this.venueIndex,
      venueCount: CLUB_VENUES.length,
      clinicIndex: this.clinicIndex,
      clinicPuzzle: this.clinicPuzzle,
      clinicPassed: this.clinicPassed,
      clinicFeedback: this.clinicFeedback,
      circuitWins: this.circuitWins,
      clinicCleared: this.clinicCleared,
      teamNames: this.teamNames,
      totalEnds: this.totalEnds,
      currentEnd: this.currentEnd,
      hammer: this.hammer,
      currentTeam: this.currentTeam,
      endScores: this.endScores,
      totals: this.totals,
      stonesRemaining: this.stonesRemaining,
      houseResult: this.houseResult,
      lastEndOutcome: this.lastEndOutcome,
      phase: this.phase,
      overlay: this.overlay,
      menuTab: this.menuTab,
      canResume: this.canResume,
      cameraMode: this.cameraMode,
      showIceMap: this.showIceMap,
      activeStoneTouched: Boolean(activeStone && activeStone.touchedOther),
      hogSplitSec: this.preview ? this.preview.hogSplitSec : null,
      muted: this.audio.muted,
      isHumanActive: this.isHumanActive(),
      aim: this.aim,
      sweep: this.sweep,
      statusMessage: this.statusMessage,
    };

    this.hud.drawTopScoreboard(ctx, width, hudState);
    this.hud.drawBottomConsole(ctx, width, height, hudState);
    this.hud.drawOverlay(ctx, width, height, hudState);
  }
}
