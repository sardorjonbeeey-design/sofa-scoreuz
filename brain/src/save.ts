import { ADS } from './ads.config';
import { LEVELS_PER_GAME } from './games/types';

export interface Save {
  stars: Record<string, number[]>;
  coins: number;
  hints: number;
  noAds: boolean;
  sound: boolean;
  daily: string;
  streak: number;
  last: string;
  den: string[];
}
const KEY = 'brainmix.save';
export const fresh = (): Save => ({ stars: {}, coins: 0, hints: ADS.freeHints, noAds: false, sound: true, daily: '', streak: 0, last: '', den: [] });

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
  } catch { /* play without saving */ }
}

export const nextLevel = (save: Save, game: string): number => Math.min(LEVELS_PER_GAME - 1, save.stars[game]?.length ?? 0);

export function record(save: Save, game: string, level: number, earned: number): number {
  const list = (save.stars[game] ??= []);
  const before = list[level] ?? 0;
  const coins = (before ? 0 : 10) + Math.max(0, earned - before) * 5;
  list[level] = Math.max(before, earned);
  save.coins += coins;
  save.last = game;
  return coins;
}

/** "Play" picks the least finished game that was not just played, so it keeps changing. */
export function mixNext(save: Save, ids: string[]): string {
  return ids.filter((id) => id !== save.last).sort((a, b) => (save.stars[a]?.length ?? 0) - (save.stars[b]?.length ?? 0))[0]!;
}

const dayBefore = (day: string) => new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10);
export function finishDaily(save: Save, today: string): number {
  if (save.daily === today) return 0;
  save.streak = save.daily === dayBefore(today) ? save.streak + 1 : 1;
  save.daily = today;
  const coins = 50 + 10 * Math.min(7, save.streak);
  save.coins += coins;
  return coins;
}
