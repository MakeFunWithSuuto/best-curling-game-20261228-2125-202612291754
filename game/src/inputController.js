// Unified mouse and keyboard controller for PEBBLELINE:
// - Mouse moves skip broom on the sheet, scrolls to fine-tune weight, right-clicks to flip turn
// - Click or Space delivers the stone; scrubbing mouse or holding Space sweeps the ice live
// - Full keyboard play: Up/Down aim, Q/E turn, 1-6 weight presets, Space deliver/sweep, A/D sweep steer

import { SHEET, WEIGHT_PRESETS } from './rinkConfig.js';
import { CLINIC_PUZZLES } from './shotClinicPuzzles.js';

export class InputController {
  constructor(canvas, controller) {
    this.canvas = canvas;
    this.controller = controller;
    this.keys = new Set();
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.pointerDownOnSheet = false;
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
      this.lastMouseX = pos.x;
      this.lastMouseY = pos.y;

      const c = this.controller;
      if (c.phase === 'sliding' && c.isHumanActive()) {
        const moveDist = Math.hypot(dx, dy);
        if (moveDist > 2.5) {
          const bias = Math.max(-1, Math.min(1, dy / 14));
          c.onSweepScrub(Math.min(0.45, moveDist * 0.018), bias);
        }
        return;
      }

      if (c.phase === 'aim' && c.isHumanActive() && !c.overlay) {
        const view = c.lastView;
        if (view && pos.y > view.topBar && pos.y < this.canvas.clientHeight - view.bottomBar) {
          const wy = view.toWorldY(pos.y);
          c.setBroomY(Math.max(-SHEET.halfWidth + 0.25, Math.min(SHEET.halfWidth - 0.25, wy)));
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
        this.controller.handleHudButton(hit, pos);
        return;
      }

      // Click inside the sheet during aiming starts weight charge or delivers immediately
      const c = this.controller;
      if (c.phase === 'aim' && c.isHumanActive() && !c.overlay) {
        const view = c.lastView;
        if (view && pos.y > view.topBar && pos.y < this.canvas.clientHeight - view.bottomBar) {
          const wy = view.toWorldY(pos.y);
          c.setBroomY(Math.max(-SHEET.halfWidth + 0.25, Math.min(SHEET.halfWidth - 0.25, wy)));
          this.pointerDownOnSheet = true;
          c.beginChargeDelivery();
        }
      } else if (c.phase === 'sliding' && c.isHumanActive()) {
        c.onSweepScrub(0.55, 0);
      }
    });

    window.addEventListener('pointerup', () => {
      if (this.pointerDownOnSheet) {
        this.pointerDownOnSheet = false;
        this.controller.releaseChargeDelivery();
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        const c = this.controller;
        if (c.phase === 'aim' && c.isHumanActive() && !c.overlay) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.03 : -0.03;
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
        c.setBroomY(Math.max(-SHEET.halfWidth + 0.25, Math.min(SHEET.halfWidth - 0.25, c.aim.broomY + dy * dt * 1.9)));
      }

      let dw = 0;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dw += 1;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dw -= 1;
      if (dw !== 0) {
        c.adjustWeight(dw * dt * 0.45);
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
