import { describe, expect, it } from 'vitest';
import { ArcadeGame, FEVER_AT, levelConfig, LEVEL_COUNT, rushConfig, UNLOCK, type Event } from '../src/arcade/game';
import { advanceMissions, buySkin, claimGift, finishLevel } from '../src/arcade/meta';
import { INFO, KINDS, makeTask, type Kind, type Task } from '../src/arcade/tasks';
import { createRng } from '../src/engine/rng';
import { defaults } from '../src/services/storage';

const each = (kind: Kind, check: (t: Task) => void) => {
  for (let seed = 1; seed <= 600; seed++) check(makeTask(kind, createRng(seed), (seed % 3) / 2));
};
/** Indices a player following the prompt would accept. */
const solve = (t: Task): number[] => {
  const all = t.choices.map((_, i) => i);
  const art = (i: number) => t.choices[i]!.art![0]!;
  const words = t.prompt.replace(/S?\?$/, '').toLowerCase().split(' ');
  const both = (a: { shape: string; hollow?: boolean }, fill: string, shape: string) => a.shape === shape && !!a.hollow === (fill === 'hollow');
  const values = () => t.choices.map((c) => Number(c.text));
  switch (t.kind) {
    case 'tap': return all.filter((i) => both(art(i), words[0]!, words[1]!));
    case 'not': return all.filter((i) => art(i).shape !== words[3] && !!art(i).hollow !== (words[1] === 'hollow'));
    case 'odd': return all.filter((i) => all.filter((j) => art(j).rot === art(i).rot).length === 1);
    case 'arrow': {
      const shown = t.stimulus!.art![0]!.rot!;
      return all.filter((i) => art(i).rot === (t.prompt === 'OPPOSITE' ? (shown + 180) % 360 : shown));
    }
    case 'freeze': return t.prompt === 'DO NOT TOUCH' ? [] : all.filter((i) => both(art(i), words[1]!, words[2]!));
    case 'number': return all.filter((i) => values()[i] === (t.prompt === 'SMALLEST' ? Math.min(...values()) : Math.max(...values())));
    case 'logic': {
      const above = t.stimulus!.text!.split('·').map((s) => {
        const [x, op, y] = s.trim().split(' ');
        return op === '>' ? [x!, y!] : [y!, x!];
      });
      const low = t.prompt.includes('LOWEST');
      return all.filter((i) => !above.some((pair) => pair[low ? 0 : 1] === t.choices[i]!.text));
    }
    case 'read': {
      const goal = t.prompt.endsWith('SEE') ? t.stimulus!.art![0]!.shape : t.stimulus!.text!.toLowerCase();
      return all.filter((i) => art(i).shape === goal);
    }
    case 'count': {
      const n = t.stimulus!.art!.filter((a) => both(a, words[2]!, words[3]!)).length;
      return all.filter((i) => values()[i] === n);
    }
    case 'math': {
      const e = t.prompt.split(' ');
      const n = e[1] === '×' ? Number(e[0]) * Number(e[2]) - Number(e[4]) : Number(e[0]) + Number(e[2]) * Number(e[4]);
      return all.filter((i) => values()[i] === n);
    }
  }
};

describe('arcade tasks', () => {
  for (const kind of KINDS) {
    it(`${kind}: the keyed answer is the only one the prompt allows`, () => {
      expect(INFO[kind].how).toBeTruthy();
      each(kind, (t) => {
        expect(t.choices.length).toBeGreaterThanOrEqual(3);
        expect(t.answer).toEqual(solve(t));
        expect(new Set(t.choices.map((c) => c.text)).size === t.choices.length || !t.choices[0]!.text).toBe(true);
      });
    });
  }
});

const start = (level: number | null, seed = 4) => {
  const events: Event[] = [];
  const game = new ArcadeGame(level === null ? rushConfig() : levelConfig(level), seed, new Set(KINDS), (e) => events.push(e));
  game.start();
  return { game, events };
};
const right = (g: ArcadeGame) => {
  if (g.task.answer.length) g.tap(g.task.answer[0]!);
  else g.update(g.left);
  g.update(1000);
};
const wrong = (g: ArcadeGame) => {
  if (g.task.answer.length) g.update(g.left);
  else g.tap(0);
  g.update(1000);
};

describe('arcade rules', () => {
  it('every level is winnable and unlocks traps gradually', () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const { game, events } = start(level);
      for (let i = 0; i < 60 && game.phase !== 'won'; i++) {
        expect(UNLOCK[game.task.kind]).toBeLessThanOrEqual(level);
        right(game);
      }
      expect(game.phase).toBe('won');
      expect(game.solved).toBe(levelConfig(level).goal);
      expect(events.filter((e) => e.type === 'won')).toHaveLength(1);
      expect(levelConfig(level).timeMs).toBeGreaterThanOrEqual(1500);
    }
  });
  it('builds combo into fever and multiplies points', () => {
    const { game, events } = start(null);
    for (let i = 0; i < FEVER_AT; i++) right(game);
    expect(game.fever).toBe(true);
    expect(game.multiplier).toBe(6);
    expect(events.filter((e) => e.type === 'fever')).toHaveLength(1);
  });
  it('loses after three mistakes, ignores late taps, and can revive', () => {
    const { game } = start(1);
    for (let i = 0; i < 3; i++) wrong(game);
    expect(game.phase).toBe('lost');
    game.tap(0);
    game.update(5000);
    expect(game.lives).toBe(0);
    game.revive();
    game.update(1000);
    expect(game.lives).toBe(1);
    expect(game.phase).toBe('play');
  });
  it('announces a new trap before its clock runs', () => {
    const game = new ArcadeGame(levelConfig(1), 1, new Set(), () => {});
    game.start();
    expect(game.phase).toBe('intro');
    const left = game.left;
    game.update(60_000);
    game.tap(0);
    expect(game.left).toBe(left);
    game.ready();
    expect(game.phase).toBe('play');
  });
});

describe('arcade rewards', () => {
  it('pays stars once, advances the map and completes missions', () => {
    const d = defaults();
    expect(finishLevel(d, 1, 2)).toBe(25);
    expect(finishLevel(d, 1, 2)).toBe(5);
    expect(finishLevel(d, 1, 3)).toBe(15);
    expect(d.arcade).toMatchObject({ level: 2, stars: { 1: 3 } });
    const done = advanceMissions(d, { solved: 30, maxCombo: 9, freezes: 0, fevers: 0, score: 0, rush: false, won: true });
    expect(done).toHaveLength(2);
    expect(d.arcade.missions[0]).toMatchObject({ id: 'solve', tier: 1, progress: 0 });
    expect(d.arcade.missions[2]).toMatchObject({ id: 'levels', progress: 1 });
  });
  it('grows the daily gift on consecutive days only', () => {
    const d = defaults();
    expect(claimGift(d, '2026-12-27')).toBe(20);
    expect(claimGift(d, '2026-12-27')).toBe(0);
    expect(claimGift(d, '2026-12-28')).toBe(30);
    expect(claimGift(d, '2027-01-05')).toBe(20);
  });
  it('sells looks only with enough coins', () => {
    const d = defaults();
    expect(buySkin(d, 'lime')).toBe(false);
    d.arcade.coins = 100;
    expect(buySkin(d, 'lime')).toBe(true);
    expect(buySkin(d, 'gem')).toBe(true);
    expect(buySkin(d, 'lime')).toBe(true);
    expect(d.arcade.coins).toBe(20);
  });
});
