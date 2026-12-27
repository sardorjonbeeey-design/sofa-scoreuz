import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../src/challenges/registry';
import { canTile, mirrorCells, rotateCells } from '../src/challenges/think';
import { DEFINITIONS } from '../src/data/definitions';
import { buildRound } from '../src/engine/session';
import { FAMILIES, type Item, type Step } from '../src/engine/types';
import { judge } from '../src/engine/validator';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 1);
const look = (i: Item) => JSON.stringify([i.glyphs, i.text, i.grid, i.dir, i.caption]);
const shapeOf = (i: Item) => i.glyphs![0]!.shape;
const steps = (id: string, seed: number, boost = 0) => buildRound(DEFINITIONS.find((d) => d.id === id)!, seed, boost).puzzle.steps;

describe('content catalogue', () => {
  it('has 30 templates, 60 unique instances and at least six per family', () => {
    expect(Object.keys(TEMPLATES)).toHaveLength(30);
    expect(DEFINITIONS).toHaveLength(60);
    expect(new Set(DEFINITIONS.map((d) => d.id)).size).toBe(60);
    expect(new Set(DEFINITIONS.map((d) => JSON.stringify([d.template, d.params]))).size).toBe(60);
    for (const f of FAMILIES) expect(DEFINITIONS.filter((d) => d.family === f).length).toBeGreaterThanOrEqual(6);
  });

  for (const def of DEFINITIONS) {
    it(`${def.id} always builds a solvable, unambiguous puzzle`, () => {
      expect(def.instruction.length).toBeLessThanOrEqual(60);
      expect(def.explanation).toBeTruthy();
      for (const seed of SEEDS) {
        for (const boost of [0, 1, 2]) {
          const { puzzle } = buildRound(def, seed, boost);
          expect(puzzle.explanation).toBeTruthy();
          for (const s of puzzle.steps) {
            expect(s.items.length).toBeGreaterThan(0);
            expect(s.items.length).toBeLessThanOrEqual(16);
            expect(s.answer.length).toBeGreaterThan(0);
            for (const a of s.answer) expect(s.items[a]).toBeDefined();
            if (s.mode === 'one' || s.mode === 'signal') expect(s.answer).toHaveLength(1);
            if (s.mode === 'set') expect(new Set(s.answer).size).toBe(s.answer.length);
            const taps: number[] = [];
            s.answer.forEach((a, i) => {
              expect(judge(s, taps, a)).toBe(i === s.answer.length - 1 ? 'correct' : 'continue');
              taps.push(a);
            });
          }
        }
      }
    });
  }

  it('is reproducible from a seed', () => {
    for (const d of DEFINITIONS) expect(buildRound(d, 42).puzzle).toEqual(buildRound(d, 42).puzzle);
  });
});

describe('answer keys', () => {
  const eachStep = (ids: string[], check: (s: Step) => void) => {
    for (const id of ids) for (const seed of SEEDS) for (const boost of [0, 2]) steps(id, seed, boost).forEach(check);
  };

  it('options never repeat where one look-alike would also be right', () => {
    eachStep(['O3-1', 'O3-2', 'O4-1', 'O4-2', 'O6-1', 'O6-2', 'M3-1', 'M3-2', 'M6-1', 'M6-2', 'T2-1', 'T2-2', 'T3-1', 'T3-2', 'T6-1', 'T6-2'], (s) => {
      expect(new Set(s.items.map(look)).size).toBe(s.items.length);
    });
  });

  it('O1: exactly one symbol differs', () => {
    eachStep(['O1-1', 'O1-2'], (s) => {
      const odd = s.items.filter((i) => s.items.filter((j) => look(j) === look(i)).length === 1);
      expect(odd).toEqual([s.items[s.answer[0]!]]);
    });
  });

  it('O2: exactly one position changes', () => {
    eachStep(['O2-1', 'O2-2'], (s) => {
      const changed = s.items.flatMap((item, i) => (look(item) === look(s.show!.scene.cells[i]!) ? [] : [i]));
      expect(changed).toEqual(s.answer);
    });
  });

  it('O4: the keyed count matches the scene', () => {
    eachStep(['O4-1', 'O4-2'], (s) => {
      const name = /How many (\w+)s\?/.exec(s.prompt)![1];
      expect(Number(s.items[s.answer[0]!]!.text)).toBe(s.scene!.cells.filter((c) => shapeOf(c) === name).length);
    });
  });

  it('R2: the trap is never part of the answer', () => {
    eachStep(['R2-1', 'R2-2'], (s) => {
      const trap = /Never the (\w+)/.exec(s.prompt)![1];
      s.items.forEach((item, i) => expect(s.answer.includes(i)).toBe(shapeOf(item) !== trap));
    });
  });

  it('A5: the exception wins whenever it is present and active', () => {
    for (const seed of SEEDS) {
      const all = steps('A5-2', seed);
      const [, target, exception] = /EXCEPTION: if a (\w+)/.exec(all[2]!.announce!) ? [0, /tap the (\w+)/.exec(all[0]!.announce!)![1], /if a (\w+)/.exec(all[2]!.announce!)![1]] : [];
      let used = 0;
      all.forEach((s, i) => {
        const has = s.items.some((x) => shapeOf(x) === exception);
        if (i < 2) expect(has).toBe(false);
        if (has) used++;
        expect(shapeOf(s.items[s.answer[0]!]!)).toBe(has ? exception : target);
      });
      expect(used).toBe(2);
    }
  });

  it('rule changes are announced before they apply', () => {
    for (const id of ['A1-1', 'A1-2', 'A2-1', 'A2-2', 'A6-1', 'A6-2']) {
      for (const seed of SEEDS) {
        const all = steps(id, seed);
        all.forEach((s, i) => {
          if (i === 0 || s.prompt.split(' ').pop() !== all[i - 1]!.prompt.split(' ').pop()) expect(s.announce, `${id} step ${i}`).toBeTruthy();
        });
      }
    }
  });

  it('T2: five shown terms have a single continuation among the options', () => {
    eachStep(['T2-1', 'T2-2'], (s) => {
      const seq = s.scene!.cells.slice(0, 5).map((c) => Number(c.text));
      const d = seq.slice(1).map((v, i) => v - seq[i]!);
      const next = d.every((x) => x === d[0]) ? seq[4]! + d[0]!
        : seq.every((v, i) => !i || v === seq[i - 1]! * 2) ? seq[4]! * 2
        : seq[4]! + d[3]! + 1;
      expect(Number(s.items[s.answer[0]!]!.text)).toBe(next);
    });
  });

  it('T3: rotation and mirroring behave, and only the rotation is keyed', () => {
    expect(rotateCells([0, 1], 3, 1)).toEqual([2, 5]);
    expect(rotateCells([0, 1], 3, 4)).toEqual([0, 1]);
    expect(mirrorCells([0, 3], 3)).toEqual([2, 5]);
    for (const [id, turns] of [['T3-1', 1], ['T3-2', 3]] as const) {
      for (const seed of SEEDS) {
        const s = steps(id, seed)[0]!;
        expect(s.items[s.answer[0]!]!.grid!.on).toEqual(rotateCells(s.scene!.cells[0]!.grid!.on, 3, turns));
      }
    }
  });

  it('T5: clues leave exactly one cup', () => {
    eachStep(['T5-1', 'T5-2'], (s) => {
      const left = s.items.map((_, i) => i + 1).filter((cup) => s.scene!.cells.every(({ text }) => {
        const n = Number(/cup (\d+)/.exec(text!)![1]);
        return text!.includes('not under') ? cup !== n : text!.includes('RIGHT') ? cup > n : cup < n;
      }));
      expect(left).toEqual([s.answer[0]! + 1]);
    });
  });

  it('T6: exactly one pair of pieces builds the target', () => {
    eachStep(['T6-1', 'T6-2'], (s) => {
      const target = s.scene!.cells[0]!.grid!.on;
      const fits = s.items.map((item) => {
        const split = (right: boolean) => item.grid!.on.filter((c) => (c % 7 > 3) === right).map((c) => Math.floor(c / 7) * 3 + ((c % 7) - (right ? 4 : 0)));
        return canTile(target, split(false), split(true));
      });
      expect(fits.flatMap((f, i) => (f ? [i] : []))).toEqual(s.answer);
    });
  });
});

describe('time budgets', () => {
  // A floor, not a substitute for playtesting: time to read the prompt and make each tap.
  const needed = (s: Step) => {
    if (s.mode === 'signal') return 0.8;
    const clues = s.scene?.cells.reduce((n, c) => n + (c.text && c.text.length > 8 ? c.text.split(' ').length : 0), 0) ?? 0;
    return 0.7 + s.answer.length * 0.5 + clues * 0.25;
  };
  it('every time limit leaves a reachable margin at every boost', () => {
    for (const d of DEFINITIONS) {
      for (const boost of [0, 1, 2]) {
        for (const seed of SEEDS.slice(0, 40)) {
          const { puzzle, def } = buildRound(d, seed, boost);
          const floor = puzzle.steps.reduce((n, s) => n + needed(s), 0);
          expect(def.timeLimit, `${d.id} boost ${boost}: needs ${floor.toFixed(1)}s`).toBeGreaterThanOrEqual(floor);
        }
      }
    }
  });
});
