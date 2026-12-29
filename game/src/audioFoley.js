// Procedural offline Web Audio synthesizer for curling foley:
// granite stone impacts, pebble glide rumble, rhythmic brush scrubbing,
// hog-line chime, end-complete brass bell & rink applause.

export class CurlingAudioFoley {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.glideGain = null;
    this.glideFilter = null;
    this.sweepGain = null;
    this.sweepFilter = null;
    this.started = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (!this.started) {
      this.started = true;
      this.initContinuousLoops();
    }
    return this.ctx;
  }

  initContinuousLoops() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;

    // 1. Granite-on-pebble continuous glide rumble
    const glideSrc = ctx.createBufferSource();
    glideSrc.buffer = this.noiseBuffer;
    glideSrc.loop = true;

    const glideFilter = ctx.createBiquadFilter();
    glideFilter.type = 'bandpass';
    glideFilter.frequency.value = 180;
    glideFilter.Q.value = 1.4;

    const glideGain = ctx.createGain();
    glideGain.gain.value = 0.0;

    glideSrc.connect(glideFilter);
    glideFilter.connect(glideGain);
    glideGain.connect(ctx.destination);
    glideSrc.start();

    this.glideFilter = glideFilter;
    this.glideGain = glideGain;

    // 2. Rhythmic brush-on-ice scrubbing loop
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = this.noiseBuffer;
    sweepSrc.loop = true;

    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.value = 2100;
    sweepFilter.Q.value = 1.8;

    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 0.0;

    sweepSrc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    sweepSrc.start();

    this.sweepFilter = sweepFilter;
    this.sweepGain = sweepGain;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.glideGain && this.sweepGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.glideGain.gain.setTargetAtTime(0, now, 0.03);
      this.sweepGain.gain.setTargetAtTime(0, now, 0.03);
    }
    return this.muted;
  }

  updateContinuous(maxStoneSpeed, sweepIntensity, sweepPhase) {
    if (this.muted || !this.ctx || !this.glideGain || !this.sweepGain) return;
    const now = this.ctx.currentTime;

    const glideLevel = Math.min(0.14, maxStoneSpeed * 0.032);
    this.glideGain.gain.setTargetAtTime(glideLevel, now, 0.05);
    this.glideFilter.frequency.setTargetAtTime(110 + maxStoneSpeed * 62, now, 0.06);

    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(sweepPhase));
    const sweepLevel = sweepIntensity > 0.04 ? Math.min(0.16, sweepIntensity * 0.14 * pulse) : 0;
    this.sweepGain.gain.setTargetAtTime(sweepLevel, now, 0.03);
    this.sweepFilter.frequency.setTargetAtTime(1600 + sweepIntensity * 1400 * pulse, now, 0.04);
  }

  // Crisp granite-on-granite clack: fast attack, woody-mineral harmonics, short decay
  playGraniteHit(impactSpeed) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const norm = Math.min(1, Math.max(0.12, impactSpeed / 3.4));

    const freqs = [920, 1480, 2340];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * (0.94 + Math.random() * 0.12), now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.09);

      const amp = norm * (idx === 0 ? 0.24 : idx === 1 ? 0.16 : 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08 + idx * 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    });

    // Short mineral crack burst
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'highpass';
      bp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(norm * 0.22, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      n.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.06);
    }
  }

  playRelease() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playScoreChime(points, isPlayerWin = true) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isPlayerWin ? [523.25, 659.25, 783.99, 1046.5] : [440, 392, 329.63];
    const count = Math.min(notes.length, Math.max(2, points + 1));
    for (let i = 0; i < count; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    }
  }

  playUiTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.035);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}
