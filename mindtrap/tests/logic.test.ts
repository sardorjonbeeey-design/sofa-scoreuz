import { describe, expect, it } from 'vitest';
import { Case, MAX_MISTAKES } from '../src/logic/case';
import { generate, layouts, neighbours, TIERS, type Puzzle, type Tier } from '../src/logic/puzzle';

/** Independent brute force: every legal layout with exactly one false sensor. */
function solutions(p: Puzzle) {
  const { lo, hi } = layouts(p.size, p.perLine);
  const found: { traps: number[]; liar: number }[] = [];
  for (let k = 0; k < lo.length; k++) {
    const has = (i: number) => (((i < 32 ? lo[k]! >>> i : hi[k]! >>> (i - 32)) & 1) === 1);
    if (p.sensors.some((s) => has(s.cell))) continue;
    const liars = p.sensors.filter((s) => neighbours(s.cell, p.size).filter(has).length !== s.value);
    if (liars.length === 1) found.push({ traps: Array.from({ length: p.size ** 2 }, (_, i) => i).filter(has), liar: liars[0]!.cell });
  }
  return found;
}

describe('liar grid', () => {
  it('enumerates the known number of layouts', () => {
    expect(layouts(5, 1).lo.length).toBe(120);
    expect(layouts(6, 2).lo.length).toBe(67950);
  });
  for (const tier of Object.keys(TIERS) as Tier[]) {
    it(`${tier}: exactly one solution, and it is the keyed one`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const p = generate(tier, seed);
        expect(p.traps).toHaveLength(p.size * p.perLine);
        expect(solutions(p)).toEqual([{ traps: p.traps, liar: p.liar }]);
      }
    }, 60_000);
  }
  it('is deterministic per seed', () => {
    expect(generate('expert', 9)).toEqual(generate('expert', 9));
  });
  it('plays through strikes, hints, restore and solving', () => {
    const c = new Case('analyst', 3);
    expect(c.submit()).toBe('count');
    const solve = () => {
      for (const i of c.puzzle.traps) while (c.marks[i] !== 1) c.tap(i);
    };
    solve();
    expect(c.submit()).toBe('accuse');
    c.tap(c.puzzle.sensors.find((s) => s.cell !== c.puzzle.liar)!.cell);
    expect(c.submit()).toBe('wrong');
    expect(Case.restore(c.snapshot()).snapshot()).toEqual(c.snapshot());
    c.tap(c.puzzle.liar);
    expect(c.submit()).toBe('solved');
    expect(c.submit()).toBe('over');

    const lost = new Case('analyst', 4);
    expect(lost.hint()).toBeGreaterThanOrEqual(0);
    for (const i of lost.puzzle.traps) while (lost.marks[i] !== 1) lost.tap(i);
    lost.tap(lost.puzzle.sensors.find((s) => s.cell !== lost.puzzle.liar)!.cell);
    for (let i = 1; i < MAX_MISTAKES; i++) expect(lost.submit()).toBe('wrong');
    expect(lost.submit()).toBe('lost');
    expect(lost.accused).toBe(lost.puzzle.liar);
  });
});
