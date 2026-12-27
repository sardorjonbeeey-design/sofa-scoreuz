import { describe, expect, it } from 'vitest';
import { LEVELS, mirror, type Level, type Point } from '../src/levels';
import { extend, length, Sim, simplify, starsFor } from '../src/sim';

function play(level: Level, path: Point[]) {
  const stroke: Point[] = [];
  for (const p of path) extend(level, stroke, p);
  const sim = new Sim(level);
  expect(sim.release(stroke)).toBe(true);
  sim.run();
  return { sim, stroke };
}

describe.each(LEVELS.map((level, i) => [i + 1, level] as const))('level %i', (_, level) => {
  it('is won with every gem by its known line, within the ink', () => {
    const { sim, stroke } = play(level, level.solution);
    expect(length(stroke)).toBeLessThanOrEqual(level.ink);
    expect([sim.state, sim.cause, sim.collected]).toEqual(['won', null, level.gems?.length ?? 0]);
  });
  it('is also won when the line arrives in small finger moves', () => {
    const fine = level.solution.flatMap((p, i) => {
      const a = level.solution[i - 1];
      return a ? Array.from({ length: 6 }, (_, k) => [a[0] + ((p[0] - a[0]) * (k + 1)) / 6, a[1] + ((p[1] - a[1]) * (k + 1)) / 6] as Point) : [p];
    });
    expect(play(level, fine).sim.state).toBe('won');
  });
  it('is lost by a useless scribble', () => {
    expect(play(level, [[340, 40], [356, 40]]).sim.state).toBe('lost');
  });
});

it('never plays the same game twice in a row', () => {
  LEVELS.forEach((l, i) => i && expect(l.kind ?? 'walk').not.toBe(LEVELS[i - 1]!.kind ?? 'walk'));
});

it('has sixty levels with every mechanic', () => {
  expect(LEVELS).toHaveLength(60);
  for (const key of ['pal', 'blobs', 'nails', 'rocks', 'spikes', 'ball', 'bees'] as const) expect(LEVELS.some((l) => l[key])).toBe(true);
});

it('mirroring twice gives the level back', () => {
  expect(mirror(mirror(LEVELS[0]!))).toEqual(expect.objectContaining({ hero: LEVELS[0]!.hero, solution: LEVELS[0]!.solution }));
});

it('gives a star for the rescue and one per gem', () => {
  expect([0, 1, 2].map(starsFor)).toEqual([1, 2, 3]);
});

it('evens out a stroke', () => {
  expect(simplify(Array.from({ length: 101 }, (_, x) => [x, 0] as Point)).length).toBeLessThan(10);
});
