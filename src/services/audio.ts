// Web Audio API synthesized clean game SFX (100% offline, zero external audio assets)

import { WeaponEffectId } from '../types/game';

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
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(620, 0.06, 'triangle', 0.11, 0, 780);
  }

  public playStep(): void {
    this.playTone(170, 0.035, 'sine', 0.04, 0, 130);
  }

  public playShoot(effectId: WeaponEffectId = 'spark'): void {
    if (effectId === 'twin-flame') {
      this.playTone(540, 0.11, 'sawtooth', 0.08, 0, 220);
      this.playTone(680, 0.1, 'triangle', 0.09, 0.02, 320);
    } else if (effectId === 'triple-spread') {
      this.playTone(880, 0.09, 'triangle', 0.11, 0, 420);
      this.playTone(1120, 0.07, 'sine', 0.09, 0.015, 620);
    } else if (effectId === 'thunder-nova') {
      this.playTone(980, 0.14, 'square', 0.07, 0, 260);
      this.playTone(1320, 0.12, 'sawtooth', 0.06, 0.02, 440);
    } else {
      this.playTone(760, 0.08, 'triangle', 0.1, 0, 340);
    }
  }

  public playHit(): void {
    this.playTone(260, 0.07, 'triangle', 0.12, 0, 110);
  }

  public playPlayerHurt(): void {
    this.playTone(210, 0.16, 'sawtooth', 0.11, 0, 95);
  }

  public playMonsterDefeat(): void {
    this.playTone(440, 0.09, 'triangle', 0.14, 0, 660);
    this.playTone(660, 0.14, 'sine', 0.14, 0.07, 920);
  }

  public playUpgrade(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.15, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.15, 0.07);
    this.playTone(783.99, 0.12, 'triangle', 0.16, 0.14);
    this.playTone(1046.5, 0.22, 'sine', 0.18, 0.21);
  }

  public playEquipDress(): void {
    this.playTone(698.46, 0.1, 'sine', 0.14, 0);
    this.playTone(880, 0.11, 'sine', 0.14, 0.06);
    this.playTone(1174.66, 0.18, 'triangle', 0.14, 0.12);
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
