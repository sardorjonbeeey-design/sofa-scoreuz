// Long-term reasons to return: level stars, coins, missions, unlockable looks and a daily gift.
import { daysBetween } from '../data/daily';
import type { SaveData } from '../services/storage';
import { LEVEL_COUNT } from './game';

export const SKINS = [
  { id: 'gem', name: 'Bone', cost: 0, main: '#ece8df', dark: '#8f8b84' },
  { id: 'lime', name: 'Viridian', cost: 80, main: '#5fd3a0', dark: '#2c8c66' },
  { id: 'rose', name: 'Crimson', cost: 180, main: '#ff6470', dark: '#b03340' },
  { id: 'gold', name: 'Brass', cost: 350, main: '#d9b25f', dark: '#96763a' },
  { id: 'lava', name: 'Ember', cost: 600, main: '#ff8a4c', dark: '#b85522' },
  { id: 'void', name: 'Cobalt', cost: 1000, main: '#7ea2ff', dark: '#4665b8' },
] as const;
export const skinOf = (id: string) => SKINS.find((s) => s.id === id) ?? SKINS[0];

export const MISSIONS = {
  solve: { text: (n: number) => `Solve ${n} traps`, base: 25, add: true },
  combo: { text: (n: number) => `Chain ${n} in a row`, base: 8, add: false },
  freeze: { text: (n: number) => `Resist ${n} touch bait`, base: 2, add: true },
  levels: { text: (n: number) => `Clear ${n} levels`, base: 2, add: true },
  fever: { text: (n: number) => `Enter FLOW ${n} times`, base: 1, add: true },
  rush: { text: (n: number) => `Score ${n} in Rush`, base: 300, add: false },
} as const;
export type MissionId = keyof typeof MISSIONS;

export const target = (id: MissionId, tier: number): number => Math.round(MISSIONS[id].base * (1 + tier * 0.5));
export const reward = (tier: number): number => 25 + tier * 10;

export interface RunStats { solved: number; maxCombo: number; freezes: number; fevers: number; score: number; rush: boolean; won: boolean }

/** Progress all active missions; finished ones pay out and are replaced by a harder version. */
export function advanceMissions(save: SaveData, run: RunStats): string[] {
  const gained: Record<MissionId, number> = {
    solve: run.solved, combo: run.maxCombo, freeze: run.freezes, levels: run.won ? 1 : 0, fever: run.fevers, rush: run.rush ? run.score : 0,
  };
  const done: string[] = [];
  const a = save.arcade;
  a.missions = a.missions.map((m) => {
    const id = m.id as MissionId;
    if (!MISSIONS[id]) return { id: 'solve', progress: 0, tier: 0 };
    const goal = target(id, m.tier);
    const progress = MISSIONS[id].add ? m.progress + gained[id] : Math.max(m.progress, gained[id]);
    if (progress < goal) return { ...m, progress };
    a.coins += reward(m.tier);
    done.push(`${MISSIONS[id].text(goal)}  +${reward(m.tier)} ◈`);
    return { id, progress: 0, tier: m.tier + 1 };
  });
  return done;
}

export const starsFor = (lives: number): number => Math.max(1, Math.min(3, lives));

/** Returns coins earned. Replaying a level only pays for new stars. */
export function finishLevel(save: SaveData, level: number, lives: number): number {
  const a = save.arcade;
  const stars = starsFor(lives);
  const before = a.stars[level] ?? 0;
  const coins = 5 + Math.max(0, stars - before) * 10 + (before === 0 && level % 5 === 0 ? 40 : 0);
  a.stars[level] = Math.max(before, stars);
  a.level = Math.min(LEVEL_COUNT, Math.max(a.level, level + 1));
  a.coins += coins;
  return coins;
}

export const giftReady = (save: SaveData, today: string): boolean => save.arcade.giftDay !== today;

export function claimGift(save: SaveData, today: string): number {
  if (!giftReady(save, today)) return 0;
  const a = save.arcade;
  a.giftRun = a.giftDay && daysBetween(a.giftDay, today) === 1 ? a.giftRun + 1 : 1;
  a.giftDay = today;
  const coins = 20 + 10 * Math.min(6, a.giftRun - 1);
  a.coins += coins;
  return coins;
}

export function buySkin(save: SaveData, id: string): boolean {
  const skin = SKINS.find((s) => s.id === id);
  const a = save.arcade;
  if (!skin) return false;
  if (!a.owned.includes(id)) {
    if (a.coins < skin.cost) return false;
    a.coins -= skin.cost;
    a.owned.push(id);
  }
  a.skin = id;
  return true;
}
