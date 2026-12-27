import { describe, expect, it } from 'vitest';
import { LEVELS, type Point } from '../src/levels';
import { extend, length, Sim, simplify } from '../src/sim';

/** Draw the stroke the way a finger would, so walls and ink limits apply. */
const draw = (i: number, path: Point[]) => {
  const stroke: Point[] = [];
  for (const p of path) extend(LEVELS[i]!, stroke, p);
  return stroke;
};

describe('levels', () => {
  LEVELS.forEach((level, i) => {
    it(`${i + 1}: the known line can be drawn and wins`, () => {
      const stroke = draw(i, level.solution);
      expect(stroke[stroke.length - 1]).toEqual(level.solution.at(-1));
      expect(length(stroke)).toBeLessThanOrEqual(level.ink);
      const sim = new Sim(level);
      expect(sim.release(stroke)).toBe(true);
      expect([sim.run(), sim.cause]).toEqual(['won', null]);
    });
    it(`${i + 1}: a useless scribble does not win`, () => {
      const sim = new Sim(level);
      sim.release([[340, 40], [356, 40]]);
      expect(sim.run()).toBe('lost');
    });
  });
  it('simplifies jittery strokes', () => {
    expect(simplify(Array.from({ length: 100 }, (_, x) => [x, 0] as Point)).length).toBeLessThan(10);
  });
});
