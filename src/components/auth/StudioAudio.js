/**
 * Minimalist Luxury Studio Audio (Apple / Rolex acoustic restraint).
 * Zero external files, strictly opt-in, zero loud braams or harsh noise.
 */
export class StudioAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
  }

  enable() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!this.ctx) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.enabled = true;
      return true;
    } catch {
      return false;
    }
  }

  disable() {
    this.enabled = false;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  setEnabled(next) {
    if (next) {
      const ok = this.enable();
      if (ok && this.master && this.ctx) {
        this.master.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.08);
      }
      return ok;
    }
    this.disable();
    return false;
  }

  /** Warm silk pad + 5 whisper-soft glass bell touches as light crosses each jewel */
  playMedallion() {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    [146.83, 220.0, 293.66].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(920, now + 2.1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.075, now + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
      osc.connect(lp).connect(g).connect(this.master);
      osc.start(now);
      osc.stop(now + 3.7);
    });

    const notes = [587.33, 659.25, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      const t = now + 0.52 + i * 0.18;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.068, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 1.3);
    });
  }

  /** Serene airy lens glide opening into the waterfall */
  playAperture() {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [220.0, 329.63, 440.0, 587.33].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.05);
      g.gain.setValueAtTime(0.0001, now + i * 0.05);
      g.gain.linearRampToValueAtTime(0.065, now + 0.35 + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
      o.connect(g).connect(this.master);
      o.start(now + i * 0.05);
      o.stop(now + 2.0);
    });
  }

  /** Subtle warm Dmaj9 chord as the VisionOS glass cards settle */
  playSettle() {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [293.66, 369.99, 440.0, 554.37, 659.25].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.035);
      g.gain.setValueAtTime(0.0001, now + i * 0.035);
      g.gain.linearRampToValueAtTime(0.045, now + 0.14 + i * 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
      o.connect(g).connect(this.master);
      o.start(now + i * 0.035);
      o.stop(now + 1.7);
    });
  }

  dispose() {
    this.enabled = false;
    try {
      this.ctx?.close?.();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.master = null;
  }
}
