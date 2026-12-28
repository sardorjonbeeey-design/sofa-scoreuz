/** Hearts, chests and the wheel: the places where watching a video is worth it. */
import type { Save } from './save';

export const MAX_HEARTS = 5;
export const HEART_MS = 10 * 60_000;
export const CHEST_EVERY = 5;
export const SPINS_PER_DAY = 4;

/** Hearts grow back with time. Call before reading them. */
export function regen(save: Save, now: number): number {
  if (save.hearts >= MAX_HEARTS) save.heartAt = now;
  const grown = Math.floor((now - save.heartAt) / HEART_MS);
  if (grown > 0) {
    save.hearts = Math.min(MAX_HEARTS, save.hearts + grown);
    save.heartAt += grown * HEART_MS;
  }
  return save.hearts;
}
export function loseHeart(save: Save, now: number): void {
  regen(save, now);
  if (save.hearts === MAX_HEARTS) save.heartAt = now;
  save.hearts = Math.max(0, save.hearts - 1);
}
export const waitText = (save: Save, now: number): string => {
  const s = Math.max(0, Math.ceil((HEART_MS - (now - save.heartAt)) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const chestsReady = (save: Save, done: number): number => Math.max(0, Math.floor(done / CHEST_EVERY) - save.chests);
export function openChest(save: Save, golden: boolean): number {
  save.chests++;
  const coins = golden ? 200 : 40;
  save.coins += coins;
  if (golden) save.hints++;
  return coins;
}

export interface Prize { label: string; coins?: number; hints?: number; hearts?: boolean }
export const PRIZES: Prize[] = [
  { label: '20 ◈', coins: 20 }, { label: '1 💡', hints: 1 }, { label: '50 ◈', coins: 50 }, { label: '❤ full', hearts: true },
  { label: '30 ◈', coins: 30 }, { label: '3 💡', hints: 3 }, { label: '80 ◈', coins: 80 }, { label: '250 ◈', coins: 250 },
];
export const spinsUsed = (save: Save, today: string): number => (save.spinDay === today ? save.spins : 0);
export function spin(save: Save, today: string, roll: number): number {
  save.spins = spinsUsed(save, today) + 1;
  save.spinDay = today;
  // The jackpot is rarer than the rest.
  const index = roll < 0.04 ? 7 : Math.floor(((roll - 0.04) / 0.96) * 7);
  const prize = PRIZES[index]!;
  save.coins += prize.coins ?? 0;
  save.hints += prize.hints ?? 0;
  if (prize.hearts) save.hearts = MAX_HEARTS;
  return index;
}
