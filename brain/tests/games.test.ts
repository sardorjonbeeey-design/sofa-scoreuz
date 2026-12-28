import { describe, expect, it } from 'vitest';
import { clear, makeArrows } from '../src/games/arrows';
import { makeLaser, trace } from '../src/games/laser';
import { adjacent, makeLine } from '../src/games/line';
import { makeMemory } from '../src/games/memory';
import { LEVELS_PER_GAME } from '../src/games/types';
import { makeWater, pour, solved } from '../src/games/water';
import { fresh, mixNext, record } from '../src/save';

describe.each(Array.from({ length: LEVELS_PER_GAME }, (_, i) => i))('level %i', (level) => {
  it('one line: the route covers every tile once, step by step', () => {
    const { w, path } = makeLine(level);
    expect(new Set(path).size).toBe(path.length);
    path.slice(1).forEach((c, i) => expect(adjacent(w, c, path[i]!)).toBe(true));
  });
  it('arrows: every block can leave in the stored order', () => {
    const { n, dirs, order } = makeArrows(level);
    const left = dirs.slice();
    for (const i of order) {
      expect(clear(n, left, i)).toBe(true);
      left[i] = null;
    }
    expect(left.every((d) => d === null)).toBe(true);
  });
  it('mirrors: the answer reaches the gem and the start does not', () => {
    const l = makeLaser(level);
    expect(trace(l.n, l.row, l.solution, l.walls, l.gem).hit).toBe(true);
    expect(trace(l.n, l.row, l.mirrors, l.walls, l.gem).hit).toBe(false);
  });
  it('colour sort: the stored moves finish it', () => {
    const { tubes, moves } = makeWater(level);
    let now = tubes;
    for (const [a, b] of moves) {
      const next = pour(now, a, b);
      expect(next).not.toBeNull();
      now = next!;
    }
    expect(solved(now)).toBe(true);
  });
  it('memory: numbers sit on different tiles', () => {
    const { cells, showMs } = makeMemory(level);
    expect(new Set(cells).size).toBe(cells.length);
    expect(showMs).toBeGreaterThan(1500);
  });
});

it('never suggests the game just played', () => {
  const save = fresh();
  record(save, 'line', 0, 3);
  expect(mixNext(save, ['line', 'arrows'])).toBe('arrows');
  expect(save.coins).toBe(25);
});
