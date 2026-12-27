import { LEVELS } from './levels';
import { DAILY_POOL } from './daily';

export const SKINS = [
  { id: 'sunny', color: '#ffd23f', cost: 0 },
  { id: 'berry', color: '#ff6fa5', cost: 60 },
  { id: 'mint', color: '#4fe0b0', cost: 120 },
  { id: 'sky', color: '#6cb8ff', cost: 200 },
  { id: 'grape', color: '#b18cff', cost: 300 },
] as const;

export interface Save {
  level: number;
  stars: number[];
  coins: number;
  skin: string;
  owned: string[];
  sound: boolean;
  daily: string;
}

const KEY = 'pip.save';
export const fresh = (): Save => ({ level: 0, stars: [], coins: 0, skin: 'sunny', owned: ['sunny'], sound: true, daily: '' });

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

export const dailyIndex = (day: string): number => DAILY_POOL[([...day].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)) % DAILY_POOL.length]!;
