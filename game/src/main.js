// PEBBLELINE — Heritage Granite Curling entrypoint.
// Bootstraps responsive high-DPI canvas, input controller, real-time game loop,
// and deterministic ?shot= staging for genuine live screenshot capture.

import { MatchController } from './matchController.js';
import { InputController } from './inputController.js';
import { stageScreenshotScene } from './screenshotScenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const match = new MatchController();
const input = new InputController(canvas, match);

let cssWidth = window.innerWidth;
let cssHeight = window.innerHeight;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cssWidth = window.innerWidth;
  cssHeight = window.innerHeight;
  canvas.width = Math.max(1, Math.round(cssWidth * dpr));
  canvas.height = Math.max(1, Math.round(cssHeight * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Expose controller gently on window for automated Playwright verification
window.__pebbleline = match;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let lastAnnounced = '';

function updateAriaStatus() {
  if (!statusEl) return;
  const line = `${match.teamNames.red} ${match.totals.red} vs ${match.teamNames.yellow} ${match.totals.yellow}, End ${match.currentEnd} of ${match.totalEnds}. ${match.statusMessage}`;
  if (line !== lastAnnounced) {
    lastAnnounced = line;
    statusEl.textContent = line;
  }
}

if (shotName) {
  stageScreenshotScene(shotName, match);
  match.render(ctx, cssWidth, cssHeight);
  updateAriaStatus();
} else {
  let prevTime = performance.now();

  const frame = (now) => {
    const dt = (now - prevTime) / 1000;
    prevTime = now;

    input.pollContinuous(Math.min(0.05, Math.max(0.001, dt)));
    match.update(dt, input);
    match.render(ctx, cssWidth, cssHeight);
    updateAriaStatus();

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}
