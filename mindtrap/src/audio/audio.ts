/** Tiny synthesised cues; no audio files. Sound is never required to play. */
export class Feedback {
  private ctx: AudioContext | null = null;
  sound = true;
  haptics = true;

  private tone(freq: number, at: number, length: number, gain: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(gain, ctx.currentTime + at);
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + length);
    osc.connect(vol).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + length);
  }

  play(kind: 'tap' | 'good' | 'bad' | 'signal'): void {
    if (this.haptics && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'bad' ? [40, 40, 40] : kind === 'good' ? 30 : 8);
    }
    if (!this.sound) return;
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
      if (kind === 'good') [660, 880].forEach((f, i) => this.tone(f, i * 0.08, 0.14, 0.12));
      else if (kind === 'bad') [220, 160].forEach((f, i) => this.tone(f, i * 0.09, 0.18, 0.14));
      else this.tone(kind === 'signal' ? 990 : 440, 0, 0.06, 0.07);
    } catch { /* audio unavailable */ }
  }
}
