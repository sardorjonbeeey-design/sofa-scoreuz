export interface Clock {
  now(): number;
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export const realClock: Clock = {
  now: () => performance.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** A single pausable countdown. Elapsed time comes from the monotonic clock, not tick counting. */
export class Countdown {
  private handle: unknown = null;
  private startedAt = 0;
  private used = 0;
  private running = false;
  private done = false;

  constructor(private clock: Clock, readonly ms: number, private onEnd: () => void) {}

  get elapsed(): number {
    const live = this.running ? this.clock.now() - this.startedAt : 0;
    return Math.min(this.ms, this.used + live);
  }

  start(): void {
    if (this.running || this.done) return;
    this.running = true;
    this.startedAt = this.clock.now();
    this.handle = this.clock.set(() => {
      this.running = false;
      this.done = true;
      this.used = this.ms;
      this.onEnd();
    }, this.ms - this.used);
  }

  pause(): void {
    if (!this.running) return;
    this.used = this.elapsed;
    this.running = false;
    this.clock.clear(this.handle);
  }

  stop(): void {
    this.pause();
    this.done = true;
  }
}
