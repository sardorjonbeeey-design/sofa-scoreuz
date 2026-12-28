import { ADS } from './ads.config';
import { LEVELS } from './levels';
import { DAILY_POOL } from './daily';

export const SKINS = [
  { id: 'sunny', color: '#ff8a2a', cost: 0 },
  { id: 'berry', color: '#ff6fa5', cost: 60 },
  { id: 'mint', color: '#35c9a0', cost: 120 },
  { id: 'sky', color: '#5aa9ff', cost: 200 },
  { id: 'grape', color: '#a678ff', cost: 300 },
] as const;

export interface Save {
  level: number;
  stars: number[];
  coins: number;
  skin: string;
  owned: string[];
  sound: boolean;
  daily: string;
  hints: number;
  noAds: boolean;
  seen: string;
  streak: number;
  den: string[];
}

const KEY = 'pip.save';
export const fresh = (): Save => ({ level: 0, stars: [], coins: 0, skin: 'sunny', owned: ['sunny'], sound: true, daily: '', hints: ADS.freeHints, noAds: false, seen: '', streak: 0, den: [] });

export function load(): Save {
  try {
    return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>) };
  } catch {
    return fresh();
  }
}

export function store(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch { /* private mode: play without saving */ }
}

/** Unlock the next level; pay only for stars not earned before. */
export function win(save: Save, index: number, stars: number): number {
  const before = save.stars[index] ?? 0;
  const coins = (before ? 0 : 5) + Math.max(0, stars - before) * 5;
  save.stars[index] = Math.max(before, stars);
  save.level = Math.max(save.level, Math.min(LEVELS.length - 1, index + 1));
  save.coins += coins;
  return coins;
}

/** Coins for coming back: more for each day in a row, up to seven. Returns 0 if already paid today. */
export function comeback(save: Save, today: string): number {
  if (save.seen === today) return 0;
  const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
  save.streak = save.seen === yesterday ? save.streak + 1 : 1;
  save.seen = today;
  const coins = 10 * Math.min(7, save.streak);
  save.coins += coins;
  return coins;
}

export const dailyIndex = (day: string): number => DAILY_POOL[([...day].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)) % DAILY_POOL.length]!;
