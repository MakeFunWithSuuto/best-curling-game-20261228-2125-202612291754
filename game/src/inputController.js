// Unified mouse and keyboard controller for PEBBLELINE:
// - Mouse moves skip broom on sheet, drags weight bar smoothly, scrolls to tune weight, right-clicks to flip turn
// - Click or Space delivers faithfully at the exact calibrated preview weight (zero drift)
// - Full keyboard play: Up/Down aim (protected from stationary click), Q/E turn, H hack angle, 1-6 weights, Space deliver/sweep, A/D steer

import { SHEET, WEIGHT_PRESETS } from './rinkConfig.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';

export class InputController {
  constructor(canvas, controller) {
    this.canvas = canvas;
    this.controller = controller;
    this.keys = new Set();
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.pointerMovedSinceKeyAim = true;
    this.draggingWeightBar = null;
    this.bindEvents();
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  bindEvents() {
    this.canvas.addEventListener('pointermove', (e) => {
      const pos = this.getCanvasCoords(e);
      const dx = pos.x - this.lastMouseX;
      const dy = pos.y - this.lastMouseY;
      const moveDist = Math.hypot(dx, dy);
      this.lastMouseX = pos.x;
      this.lastMouseY = pos.y;

      const c = this.controller;

      if (this.draggingWeightBar && c.phase === 'aim' && c.isHumanActive()) {
        const frac = (pos.x - this.draggingWeightBar.x) / this.draggingWeightBar.w;
        c.setWeight(frac);
        return;
      }

      if (c.phase === 'sliding' && c.isHumanActive()) {
        if (moveDist > 2.5) {
          const bias = Math.max(-1, Math.min(1, dy / 14));
          c.onSweepScrub(Math.min(0.45, moveDist * 0.018), bias);
        }
        return;
      }

      if (c.phase === 'aim' && c.isHumanActive() && !c.overlay && moveDist > 1.5) {
        this.pointerMovedSinceKeyAim = true;
        const view = c.lastView;
        if (view && pos.y > view.topBar && pos.y < this.canvas.clientHeight - view.bottomBar) {
          const wy = view.toWorldY(pos.y);
          c.setBroomY(Math.max(-SHEET.halfWidth + 0.28, Math.min(SHEET.halfWidth - 0.28, wy)));
        }
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) {
        e.preventDefault();
        if (this.controller.phase === 'aim' && this.controller.isHumanActive()) {
          this.controller.toggleTurnDir();
        }
        return;
      }

      const pos = this.getCanvasCoords(e);
      this.lastMouseX = pos.x;
      this.lastMouseY = pos.y;
      this.controller.audio.ensureContext();

      // Check HUD / modal button hit first
      const hit = this.controller.hud.hitTest(pos.x, pos.y);
      if (hit) {
        if (hit.id === 'weightBar') {
          this.draggingWeightBar = hit.payload;
        }
        this.controller.handleHudButton(hit, pos);
        return;
      }

      // Click inside the sheet during aiming delivers cleanly at the exact previewed weight
      const c = this.controller;
      if (c.phase === 'aim' && c.isHumanActive() && !c.overlay) {
        const view = c.lastView;
        if (view && pos.y > view.topBar && pos.y < this.canvas.clientHeight - view.bottomBar) {
          if (this.pointerMovedSinceKeyAim) {
            const wy = view.toWorldY(pos.y);
            c.setBroomY(Math.max(-SHEET.halfWidth + 0.28, Math.min(SHEET.halfWidth - 0.28, wy)));
          }
          c.deliverWithCurrentWeight();
        }
      } else if (c.phase === 'sliding' && c.isHumanActive()) {
        c.onSweepScrub(0.55, 0);
      }
    });

    window.addEventListener('pointerup', () => {
      this.draggingWeightBar = null;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        const c = this.controller;
        if (c.phase === 'aim' && c.isHumanActive() && !c.overlay) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.025 : -0.025;
          c.adjustWeight(delta);
        }
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      const c = this.controller;
      c.audio.ensureContext();

      if (e.code === 'Escape') {
        c.toggleMenuOverlay();
        return;
      }

      if (c.overlay === 'endSummary' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        c.startNextEnd();
        return;
      }

      if (c.overlay === 'clinicResult' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        if (c.clinicPassed) c.startClinicPuzzle((c.clinicIndex + 1) % CLINIC_PUZZLES.length);
        else c.startClinicPuzzle(c.clinicIndex);
        return;
      }

      if (c.overlay) return;

      if (e.code === 'KeyC') {
        c.toggleCameraMode();
      } else if (e.code === 'KeyI') {
        c.toggleIceMap();
      } else if (e.code === 'KeyM') {
        c.toggleMute();
      } else if (c.phase === 'aim' && c.isHumanActive()) {
        if (e.code === 'KeyQ') c.setTurnDir(-1);
        else if (e.code === 'KeyE') c.setTurnDir(1);
        else if (e.code === 'KeyH') c.cycleHackStance();
        else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          if (!e.repeat) c.deliverWithCurrentWeight();
        } else if (e.code.startsWith('Digit')) {
          const idx = Number(e.code.slice(5)) - 1;
          if (idx >= 0 && idx < WEIGHT_PRESETS.length) {
            c.setWeight(WEIGHT_PRESETS[idx].speedFactor);
          }
        }
      } else if (c.phase === 'sliding' && c.isHumanActive()) {
        if (e.code === 'Space') {
          e.preventDefault();
          c.onSweepScrub(0.45, 0);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  pollContinuous(dt) {
    const c = this.controller;
    if (c.overlay) return;

    if (c.phase === 'aim' && c.isHumanActive()) {
      let dy = 0;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;
      if (dy !== 0) {
        this.pointerMovedSinceKeyAim = false;
        c.setBroomY(Math.max(-SHEET.halfWidth + 0.28, Math.min(SHEET.halfWidth - 0.28, c.aim.broomY + dy * dt * 1.9)));
      }

      let dw = 0;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dw += 1;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dw -= 1;
      if (dw !== 0) {
        c.adjustWeight(dw * dt * 0.42);
      }
    }
  }

  isSweepHeld() {
    return this.keys.has('Space') || this.keys.has('KeyF');
  }

  getSweepBias() {
    let b = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('KeyA')) b -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.keys.has('KeyD')) b += 1;
    return b;
  }
}
