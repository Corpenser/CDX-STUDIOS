// Lightweight procedural Web Audio synthesizer for tactile sandbox feedback

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastEventMs = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playPaint(state: 'solid' | 'powder' | 'liquid' | 'gas' | 'energy'): void {
    const now = performance.now();
    if (now - this.lastEventMs < 65) return;
    this.lastEventMs = now;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    if (state === 'liquid') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(760 * jitter, t + 0.045);
      gain.gain.setValueAtTime(0.025, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    } else if (state === 'powder') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(160 * jitter, t + 0.03);
      gain.gain.setValueAtTime(0.02, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    } else if (state === 'energy') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(220 * jitter, t + 0.06);
      gain.gain.setValueAtTime(0.018, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    } else if (state === 'gas') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(1180 * jitter, t + 0.04);
      gain.gain.setValueAtTime(0.014, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(110 * jitter, t + 0.04);
      gain.gain.setValueAtTime(0.03, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  public playReaction(intensity: 'soft' | 'explosive' = 'soft'): void {
    const now = performance.now();
    if (now - this.lastEventMs < (intensity === 'explosive' ? 90 : 120)) return;
    this.lastEventMs = now;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (intensity === 'explosive') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.18);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840 + Math.random() * 240, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.06);
      gain.gain.setValueAtTime(0.02, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }

  public playClick(freq = 440): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.03);
    gain.gain.setValueAtTime(0.024, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }
}

export const soundEngine = new SoundEngine();
