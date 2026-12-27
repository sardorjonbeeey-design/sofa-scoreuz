import type { Clock } from '../src/engine/timer';

export class FakeClock implements Clock {
  time = 0;
  private jobs = new Map<number, { at: number; fn: () => void }>();
  private id = 0;
  now() { return this.time; }
  set(fn: () => void, ms: number) { this.jobs.set(++this.id, { at: this.time + ms, fn }); return this.id; }
  clear(h: unknown) { this.jobs.delete(h as number); }
  get pending() { return this.jobs.size; }
  advance(ms: number) {
    const end = this.time + ms;
    for (;;) {
      const next = [...this.jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      this.jobs.delete(next[0]);
      this.time = next[1].at;
      next[1].fn();
    }
    this.time = end;
  }
}
