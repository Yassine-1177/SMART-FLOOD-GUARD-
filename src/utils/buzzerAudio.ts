/**
 * Zero-dependency Web Audio synthesizer producing a realistic piezo buzzer alarm
 * pulse strictly when the simulation reaches the ROUGE (danger imminent) state.
 */
class BuzzerAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private active = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playPulse() {
    if (this.muted || !this.active) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(2150, now);
    osc.frequency.setValueAtTime(1920, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015);
    gain.gain.setValueAtTime(0.045, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopTimer();
    } else if (this.active) {
      this.startTimer();
    }
  }

  public setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active && !this.muted) {
      this.startTimer();
    } else {
      this.stopTimer();
    }
  }

  private startTimer() {
    this.stopTimer();
    this.playPulse();
    this.timer = window.setInterval(() => {
      this.playPulse();
    }, 680);
  }

  private stopTimer() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public dispose() {
    this.stopTimer();
    this.active = false;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const buzzerAudio = new BuzzerAudioEngine();
