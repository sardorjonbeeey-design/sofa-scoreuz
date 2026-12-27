/** Procedural beat: no audio files, speeds up and brightens with fever. */
export class Music {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextAt = 0;
  private step = 0;
  fever = false;
  tempo = 112;

  private note(freq: number, at: number, len: number, gain: number, type: OscillatorType, slide = freq): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), at + len);
    vol.gain.setValueAtTime(gain, at);
    vol.gain.exponentialRampToValueAtTime(0.001, at + len);
    osc.connect(vol).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + len);
  }

  private tick(): void {
    const ctx = this.ctx!;
    const eighth = 30 / (this.tempo * (this.fever ? 1.18 : 1));
    while (this.nextAt < ctx.currentTime + 0.2) {
      const s = this.step++ % 16;
      const root = [110, 87.3, 130.8, 98][Math.floor(this.step / 16) % 4]!;
      const at = this.nextAt;
      if (s % 4 === 0) this.note(150, at, 0.12, 0.16, 'sine', 45);
      if (s % 2 === 1) this.note(6000, at, 0.025, 0.012, 'square');
      if ([0, 3, 6, 8, 11, 14].includes(s)) this.note(root, at, eighth * 0.9, 0.06, 'triangle');
      if (this.fever || s % 4 === 2) this.note(root * [4, 5, 6, 8][s % 4]!, at, eighth * 0.8, 0.022, 'square');
      this.nextAt += eighth;
    }
  }

  start(): void {
    if (this.timer) return;
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
      this.nextAt = this.ctx.currentTime + 0.05;
      this.timer = setInterval(() => this.tick(), 60);
    } catch { /* audio unavailable */ }
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Each consecutive hit rings higher. */
  hit(combo: number): void {
    if (!this.ctx) return;
    const scale = [0, 2, 4, 7, 9];
    const semis = scale[(combo - 1) % 5]! + 12 * Math.min(2, Math.floor((combo - 1) / 5));
    const f = 523 * 2 ** (semis / 12);
    this.note(f, this.ctx.currentTime, 0.12, 0.13, 'triangle', f * 1.02);
    this.note(f * 2, this.ctx.currentTime + 0.04, 0.1, 0.05, 'sine');
  }

  miss(): void {
    if (this.ctx) this.note(220, this.ctx.currentTime, 0.35, 0.2, 'sawtooth', 55);
  }

  fanfare(): void {
    if (this.ctx) [523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, this.ctx!.currentTime + i * 0.09, 0.25, 0.12, 'triangle'));
  }
}
