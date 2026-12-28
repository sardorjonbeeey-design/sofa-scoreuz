import { ADS } from './ads.config';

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
  hearts: number;
  heartAt: number;
  chests: number;
  spins: number;
  spinDay: string;
  videos: number;
}
const KEY = 'brainmix.save';
export const fresh = (): Save => ({ stars: {}, coins: 0, hints: ADS.freeHints, noAds: false, sound: true, daily: '', streak: 0, last: '', den: [], hearts: 5, heartAt: 0, chests: 0, spins: 0, spinDay: '', videos: 0 });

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

export function record(save: Save, game: string, level: number, earned: number): number {
  const list = (save.stars[game] ??= []);
  const before = list[level] ?? 0;
  const coins = (before ? 0 : 10) + Math.max(0, earned - before) * 5;
  list[level] = Math.max(before, earned);
  save.coins += coins;
  save.last = game;
  return coins;
}

/** The first step of the path not yet solved. */
export const nextStep = (save: Save): number => Math.min(239, save.stars.journey?.length ?? 0);

/** Coins for coming back: more for each day in a row, up to seven. */
export function comeback(save: Save, today: string): number {
  if (save.daily === today) return 0;
  const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
  save.streak = save.daily === yesterday ? save.streak + 1 : 1;
  save.daily = today;
  const coins = 10 * Math.min(7, save.streak);
  save.coins += coins;
  return coins;
}
