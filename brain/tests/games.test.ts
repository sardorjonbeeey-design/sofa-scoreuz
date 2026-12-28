import { describe, expect, it } from 'vitest';
import { clear, luck, makeArrows, remove, solveArrows } from '../src/games/arrows';
import { buy } from '../src/den';
import { makeLaser, trace } from '../src/games/laser';
import { adjacent, makeLine } from '../src/games/line';
import { makeMemory } from '../src/games/memory';
import { LEVELS_PER_GAME } from '../src/games/types';
import { makeWater, pour, solved } from '../src/games/water';
import { fresh } from '../src/save';
import { covered, firstGap, makeShadow } from '../src/games/shadow';
import { chestsReady, loseHeart, openChest, regen, spin, spinsUsed, HEART_MS, PRIZES } from '../src/economy';
import { GAMES, STEPS, stepAt } from '../src/journey';

describe.each(Array.from({ length: LEVELS_PER_GAME }, (_, i) => i))('level %i', (level) => {
  it('one line: the route covers every tile once, step by step', () => {
    const { w, path } = makeLine(level);
    expect(new Set(path).size).toBe(path.length);
    path.slice(1).forEach((c, i) => expect(adjacent(w, c, path[i]!)).toBe(true));
  });
  it('arrows: every block can leave in the stored order', () => {
    const { n, dirs, turners, order } = makeArrows(level);
    let left = dirs.slice();
    for (const i of order) {
      expect(clear(n, left, i)).toBe(true);
      left = remove(n, left, turners, i);
    }
    expect(left.every((d) => d === null)).toBe(true);
    expect(solveArrows(n, dirs, turners)).not.toBeNull();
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
  it('shadows: the answer covers the chasm and the start does not', () => {
    const l = makeShadow(level);
    expect(firstGap(l.a, l.b, l.answer.lamp, l.answer.planks)).toBeNull();
    expect(firstGap(l.a, l.b, l.lamp, l.planks)).not.toBeNull();
    expect(covered(l.a, l.b, l.lamp, l.planks)).toBeLessThanOrEqual(0.5);
  });
  it('memory: numbers sit on different tiles', () => {
    const { cells, showMs } = makeMemory(level);
    expect(new Set(cells).size).toBe(cells.length);
    expect(showMs).toBeGreaterThan(1500);
  });
});

it('arrows punishes careless tapping on later levels', () => {
  const later = Array.from({ length: 25 }, (_, i) => luck(makeArrows(i + 15), 60));
  expect(later.reduce((a, b) => a + b) / later.length).toBeLessThan(0.45);
});

it('the den takes coins', () => {
  const save = { ...fresh(), coins: 50 };
  expect(buy(save, 'rug')).toBe(true);
  expect(save.coins).toBe(10);
});

it('the path never gives the same game twice in a row and uses every level once', () => {
  const seen = new Set<string>();
  for (let i = 0; i < STEPS; i++) {
    const { game, level } = stepAt(i);
    seen.add(`${game.id}:${level}`);
    if (i) expect(game).not.toBe(stepAt(i - 1).game);
  }
  expect(seen.size).toBe(GAMES.length * LEVELS_PER_GAME);
});

it('hearts are lost and grow back', () => {
  const save = fresh();
  loseHeart(save, 1000);
  loseHeart(save, 2000);
  expect(save.hearts).toBe(3);
  expect(regen(save, 1000 + HEART_MS)).toBe(4);
  expect(regen(save, 1000 + HEART_MS * 9)).toBe(5);
});

it('chests come every five solved steps', () => {
  const save = fresh();
  expect(chestsReady(save, 4)).toBe(0);
  expect(chestsReady(save, 5)).toBe(1);
  expect(openChest(save, true)).toBe(200);
  expect(chestsReady(save, 5)).toBe(0);
});

it('the wheel counts spins per day and always pays a listed prize', () => {
  const save = fresh();
  for (const roll of [0, 0.04, 0.5, 0.9999]) expect(PRIZES[spin(save, '2026-12-28', roll)]).toBeDefined();
  expect(spinsUsed(save, '2026-12-28')).toBe(4);
  expect(spinsUsed(save, '2026-12-29')).toBe(0);
});
