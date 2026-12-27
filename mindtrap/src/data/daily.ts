import { GameConfig } from '../config/game';
import { hashString } from '../engine/rng';

/** UTC so every player sees the same sequence on the same date. */
export const dateKey = (d = new Date()): string => d.toISOString().slice(0, 10);

export const dailySeed = (key: string): number => hashString(`mindtrap-daily:${GameConfig.contentVersion}:${key}`);

export function msToReset(now = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
