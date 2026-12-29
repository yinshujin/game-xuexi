// Web Audio API synthesized retro-clean SFX (100% offline, zero external audio assets)

class SoundManager {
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startTime + duration);
    }

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(620, 0.06, 'triangle', 0.12, 0, 780);
  }

  public playStep(): void {
    this.playTone(180, 0.04, 'sine', 0.05, 0, 140);
  }

  public playCorrect(): void {
    this.playTone(523.25, 0.11, 'triangle', 0.16, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.16, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.18, 0.18);
  }

  public playWrong(): void {
    this.playTone(280, 0.15, 'sawtooth', 0.1, 0, 210);
    this.playTone(200, 0.22, 'sawtooth', 0.1, 0.14, 150);
  }

  public playChest(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'sine', 0.16, idx * 0.08);
    });
  }

  public playLevelUp(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'triangle', 0.17, idx * 0.075);
    });
  }
}

export const soundManager = new SoundManager();
