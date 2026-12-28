/** The adventure path: every step is a different game from the one before. */
import { arrows } from './games/arrows';
import { laser } from './games/laser';
import { line } from './games/line';
import { memory } from './games/memory';
import { shadow } from './games/shadow';
import { water } from './games/water';
import { LEVELS_PER_GAME, type Puzzle } from './games/types';

export const GAMES: Puzzle[] = [shadow, arrows, line, laser, water, memory];
export const STEPS = GAMES.length * LEVELS_PER_GAME;
export const PER_WORLD = 30;
export const WORLDS = [
  { name: 'Green Hills', sky: ['#59c2ff', '#c9efff'], hill: '#6fd44e' },
  { name: 'Coral Shore', sky: ['#35c6d8', '#d5fbf0'], hill: '#ffd27a' },
  { name: 'Sunset Mesa', sky: ['#ff8a7a', '#ffe0a8'], hill: '#e8794f' },
  { name: 'Frost Peaks', sky: ['#7f9cff', '#e8f1ff'], hill: '#ffffff' },
];
export const worldOf = (step: number) => WORLDS[Math.floor(step / PER_WORLD) % WORLDS.length]!;

export type Modifier = 'boss' | 'gold' | null;
export const BOSS_SECONDS = 120;
export const modifier = (step: number): Modifier => (step % 10 === 9 ? 'boss' : step % 7 === 3 ? 'gold' : null);

/** Six games in turn, in an order that changes each round without repeating across the join. */
export function stepAt(step: number): { game: Puzzle; level: number } {
  const round = Math.floor(step / GAMES.length);
  const slot = step % GAMES.length;
  return { game: GAMES[(slot + round) % GAMES.length]!, level: round };
}
