class SoundFXEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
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

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.08, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect(): void {
    this.playTone(540, 0.07, 'triangle', 0.05);
  }

  public playMove(): void {
    this.playTone(340, 0.09, 'sine', 0.06, 0);
    this.playTone(460, 0.1, 'sine', 0.05, 0.05);
  }

  public playCoinFlip(): void {
    this.playTone(720, 0.08, 'triangle', 0.07, 0);
    this.playTone(960, 0.08, 'triangle', 0.07, 0.09);
    this.playTone(1240, 0.18, 'sine', 0.08, 0.18);
  }

  public playSkillHit(eliminated: boolean): void {
    this.playTone(210, 0.14, 'sawtooth', 0.08, 0);
    this.playTone(130, 0.18, 'triangle', 0.09, 0.04);
    if (eliminated) {
      this.playTone(95, 0.3, 'sawtooth', 0.09, 0.08);
    }
  }

  public playTurnChange(): void {
    this.playTone(440, 0.1, 'sine', 0.05, 0);
    this.playTone(554, 0.14, 'sine', 0.05, 0.08);
  }

  public playVictory(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.07, 0.12);
    this.playTone(783.99, 0.16, 'triangle', 0.07, 0.24);
    this.playTone(1046.5, 0.35, 'triangle', 0.08, 0.36);
  }
}

export const soundFX = new SoundFXEngine();
