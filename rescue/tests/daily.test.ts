import { expect, it } from 'vitest';
import { LEVELS, mirror, type Point } from '../src/levels';
import { extend, Sim } from '../src/sim';
import { DAILY_POOL } from '../src/daily';

it('every level offered as a daily mirror can be won', () => {
  expect(DAILY_POOL.length).toBeGreaterThan(20);
  for (const i of DAILY_POOL) {
    const level = mirror(LEVELS[i]!);
    const stroke: Point[] = [];
    for (const p of level.solution) extend(level, stroke, p);
    const sim = new Sim(level);
    sim.release(stroke);
    expect([i, sim.run()]).toEqual([i, 'won']);
  }
});
