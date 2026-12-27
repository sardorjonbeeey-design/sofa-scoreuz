import { describe, expect, it } from 'vitest';
import { dailySeed, dateKey, msToReset } from '../src/data/daily';
import { summarize } from '../src/engine/scoring';
import { applyOutcome, applySession, levelOf, playtestReport, startDaily, themeFor } from '../src/services/progress';
import { defaults, Storage, STORAGE_KEY, type KeyValueStore } from '../src/services/storage';

const memory = (init: Record<string, string> = {}) => {
  const map = new Map(Object.entries(init));
  const store: KeyValueStore = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
  return { map, store };
};
const win = { defId: 'M1-1', family: 'remember' as const, correct: true, timedOut: false, responseMs: 1000, limitMs: 9000 };

describe('storage', () => {
  it('persists across reloads', () => {
    const { store } = memory();
    const a = new Storage(store);
    a.data.xp = 250;
    a.data.achievements.firstFive = '2026-12-27';
    a.save();
    const b = new Storage(store);
    expect(b.data.xp).toBe(250);
    expect(b.data.id).toBe(a.data.id);
    expect(b.data.achievements.firstFive).toBe('2026-12-27');
  });
  it('recovers from corrupted and mistyped data', () => {
    const bad = memory({ [STORAGE_KEY]: '{oops' });
    expect(new Storage(bad.store).data.xp).toBe(0);
    expect(bad.map.get(`${STORAGE_KEY}.corrupt`)).toBe('{oops');
    const typed = memory({ [STORAGE_KEY]: JSON.stringify({ v: 1, xp: 'NaN', name: 'Kai', settings: { sound: false, haptics: 5 }, history: 7 }) });
    const d = new Storage(typed.store).data;
    expect(d).toMatchObject({ xp: 0, name: 'Kai', history: [], settings: { sound: false, haptics: true } });
  });
  it('migrates the old schema', () => {
    const { store } = memory({ [STORAGE_KEY]: JSON.stringify({ bestScore: 420 }) });
    expect(new Storage(store).data.best.quick).toBe(420);
  });
  it('keeps playing when storage throws', () => {
    const broken: KeyValueStore = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    expect(new Storage(broken).save()).toBe(false);
    expect(new Storage(null).data.v).toBe(1);
  });
});

describe('progress', () => {
  it('awards xp and achievements once', () => {
    const d = defaults();
    expect(applyOutcome(d, win, '2026-12-27')).toEqual(['memoryKeeper']);
    for (let i = 0; i < 3; i++) applyOutcome(d, win, '2026-12-27');
    expect(applyOutcome(d, win, '2026-12-27')).toEqual(['firstFive']);
    expect(levelOf(d.xp)).toBe(2);
  });
  it('tracks best score, streak and daily attempts', () => {
    const d = defaults();
    const s = summarize(Array(5).fill(win));
    expect(applySession(d, 'quick', s, '2026-12-27')).toMatchObject({ newBest: true, achievements: ['cleanRun'] });
    applySession(d, 'quick', s, '2026-12-27');
    expect(d.streak.days).toBe(1);
    applySession(d, 'quick', summarize([...Array(6).fill(win)]), '2026-12-28');
    expect(d.streak.days).toBe(2);
    expect(d.achievements.personalBest).toBe('2026-12-28');
    applySession(d, 'quick', s, '2027-01-05');
    expect(d.streak.days).toBe(1);
    expect(startDaily(d, '2027-01-05')).toBe(true);
    expect(startDaily(d, '2027-01-05')).toBe(false);
    applySession(d, 'daily', s, '2027-01-05');
    startDaily(d, '2027-01-06');
    applySession(d, 'daily', s, '2027-01-06');
    expect(d.achievements.dailyRegular).toBeDefined();
  });
  it('derives the daily seed and reset from UTC', () => {
    const now = new Date('2026-12-27T23:00:00Z');
    expect(dateKey(now)).toBe('2026-12-27');
    expect(msToReset(now)).toBe(3_600_000);
    expect(dailySeed('2026-12-27')).toBe(dailySeed(dateKey(now)));
    expect(dailySeed('2026-12-27')).not.toBe(dailySeed('2026-12-28'));
  });
});

describe('themes and playtest report', () => {
  it('locks themes by level and tallies each challenge', () => {
    const d = defaults();
    expect(themeFor('ember', 1)).toBe('midnight');
    expect(themeFor('ember', 6)).toBe('ember');
    expect(playtestReport(d)).toBe('');
    applyOutcome(d, win, '2026-12-27');
    applyOutcome(d, { ...win, correct: false, timedOut: true }, '2026-12-27');
    expect(playtestReport(d).split('\n')[1]).toBe('M1-1,2,1,1,1000');
    const { store } = memory({ [STORAGE_KEY]: JSON.stringify(d) });
    expect(new Storage(store).data.stats['M1-1']!.n).toBe(2);
  });
});
