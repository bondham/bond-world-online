/**
 * Retro Web Audio API sound effects synthesizer.
 * Zero external asset dependencies; respects user mute & volume controls.
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.22;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    endFreq?: number,
    gainScale = 1
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(this.volume * gainScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  playStep(): void {
    this.playTone(130, 0.04, 'triangle', 90, 0.25);
  }

  playSlash(): void {
    this.playTone(520, 0.11, 'sawtooth', 140, 0.65);
  }

  playHit(): void {
    this.playTone(190, 0.12, 'square', 65, 0.85);
  }

  playMonsterDeath(): void {
    this.playTone(300, 0.18, 'sawtooth', 75, 0.75);
  }

  playPickup(): void {
    this.playTone(620, 0.08, 'square', 920, 0.55);
  }

  playUiClick(): void {
    this.playTone(480, 0.05, 'square', 640, 0.35);
  }

  playInteract(): void {
    this.playTone(440, 0.08, 'triangle', 660, 0.5);
  }

  playHeal(): void {
    this.playTone(523, 0.1, 'sine', 784, 0.6);
    setTimeout(() => this.playTone(784, 0.16, 'sine', 1046, 0.6), 90);
  }

  playLevelUp(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.14, 'square', n * 1.02, 0.65), idx * 95);
    });
  }
}
