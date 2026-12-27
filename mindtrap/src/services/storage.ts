import { FAMILIES, type Family, type Mode } from '../engine/types';

export const STORAGE_KEY = 'mindtrap.save';
export const SCHEMA_VERSION = 1;

export interface FamilyStat { played: number; correct: number; run: number }
export interface HistoryEntry { date: string; mode: Mode; score: number; correct: number; total: number }
export interface DailyRecord { done: boolean; score: number; correct: number; total: number }

export interface SaveData {
  v: number;
  id: string;
  name: string;
  avatar: number;
  settings: { sound: boolean; haptics: boolean; reducedMotion: boolean };
  xp: number;
  sessions: number;
  answered: number;
  best: { quick: number; daily: number; endless: number };
  family: Record<Family, FamilyStat>;
  achievements: Record<string, string>;
  history: HistoryEntry[];
  daily: Record<string, DailyRecord>;
  streak: { days: number; last: string };
  recent: string[];
  onboarded: boolean;
  theme: string;
  stats: Record<string, { n: number; ok: number; late: number; ms: number }>;
  files: { solved: number; hints: string };
  logic: {
    solved: { analyst: number; expert: number; master: number };
    best: { analyst: number; expert: number; master: number };
    streak: number; dailyDay: string; current: string; seenRules: boolean;
  };
  arcade: {
    level: number; coins: number; rushBest: number; skin: string; owned: string[]; seen: string[];
    stars: Record<string, number>; giftDay: string; giftRun: number;
    missions: { id: string; progress: number; tier: number }[];
  };
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const newId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function defaults(): SaveData {
  return {
    v: SCHEMA_VERSION,
    id: newId(),
    name: '',
    avatar: 0,
    settings: { sound: true, haptics: true, reducedMotion: false },
    xp: 0,
    sessions: 0,
    answered: 0,
    best: { quick: 0, daily: 0, endless: 0 },
    family: Object.fromEntries(FAMILIES.map((f) => [f, { played: 0, correct: 0, run: 0 }])) as SaveData['family'],
    achievements: {},
    history: [],
    daily: {},
    streak: { days: 0, last: '' },
    recent: [],
    onboarded: false,
    theme: 'midnight',
    stats: {},
    files: { solved: 0, hints: '00000000' },
    logic: { solved: { analyst: 0, expert: 0, master: 0 }, best: { analyst: 0, expert: 0, master: 0 }, streak: 0, dailyDay: '', current: '', seenRules: false },
    arcade: {
      level: 1, coins: 0, rushBest: 0, skin: 'gem', owned: ['gem'], seen: [], stars: {}, giftDay: '', giftRun: 0,
      missions: [{ id: 'solve', progress: 0, tier: 0 }, { id: 'combo', progress: 0, tier: 0 }, { id: 'levels', progress: 0, tier: 0 }],
    },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Copy stored values over the defaults only where the type matches. */
function merge<T>(base: T, raw: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(raw) ? raw : base) as T;
  if (isObject(base)) {
    if (!isObject(raw)) return base;
    const keys = Object.keys(base);
    // An empty default object is a free-form map (achievements, daily).
    if (!keys.length) return raw as T;
    return Object.fromEntries(keys.map((k) => [k, merge((base as Record<string, unknown>)[k], raw[k])])) as T;
  }
  if (typeof raw !== typeof base || (typeof raw === 'number' && !Number.isFinite(raw))) return base;
  return raw as T;
}

/** Version 0 stored a flat `{ bestScore }` record. */
export function migrate(raw: unknown): unknown {
  if (!isObject(raw)) return raw;
  if (raw.v === undefined && typeof raw.bestScore === 'number') {
    return { ...raw, v: 1, best: { quick: raw.bestScore, daily: 0, endless: 0 } };
  }
  return raw;
}

export class Storage {
  data: SaveData;

  constructor(private store: KeyValueStore | null) {
    this.data = this.load();
    this.save();
  }

  private load(): SaveData {
    let text: string | null = null;
    try {
      text = this.store?.getItem(STORAGE_KEY) ?? null;
      if (!text) return defaults();
      const data = merge(defaults(), migrate(JSON.parse(text)));
      data.v = SCHEMA_VERSION;
      return data;
    } catch {
      try {
        if (text) this.store?.setItem(`${STORAGE_KEY}.corrupt`, text);
      } catch { /* storage unavailable */ }
      return defaults();
    }
  }

  /** Keeps playing even when storage is full or blocked. */
  save(): boolean {
    try {
      this.store?.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return !!this.store;
    } catch {
      return false;
    }
  }

  reset(): void {
    try {
      this.store?.removeItem(STORAGE_KEY);
      this.store?.removeItem(`${STORAGE_KEY}.corrupt`);
    } catch { /* storage unavailable */ }
    this.data = defaults();
    this.save();
  }
}
