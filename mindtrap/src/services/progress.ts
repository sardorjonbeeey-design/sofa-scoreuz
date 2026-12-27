import { GameConfig } from '../config/game';
import { daysBetween } from '../data/daily';
import type { Summary } from '../engine/scoring';
import type { Mode, Outcome } from '../engine/types';
import type { SaveData } from './storage';

export const ACHIEVEMENTS = {
  firstFive: ['First Five', 'Answer five challenges'],
  sharpEyes: ['Sharp Eyes', 'Three observation challenges correct in a row'],
  ruleBreaker: ['Rule Breaker', 'Three adaptation challenges correct in a row'],
  memoryKeeper: ['Memory Keeper', 'Solve a memory challenge without error'],
  dailyRegular: ['Daily Regular', 'Complete the Daily Trap on two days'],
  personalBest: ['Personal Best', 'Beat your previous best'],
  cleanRun: ['Clean Run', 'Finish a session without mistakes'],
} as const;
export type AchievementId = keyof typeof ACHIEVEMENTS;

export const levelOf = (xp: number): number => 1 + Math.floor(xp / GameConfig.xpPerLevel);

export const AVATARS = ['◆', '▲', '●', '■', '★', '✚'] as const;
/** Cosmetic titles and profile frames unlocked by level. */
export const TITLES_BY_LEVEL: [number, string][] = [[1, 'Rookie'], [6, 'Spotter'], [16, 'Adapter'], [31, 'Trap Master'], [51, 'Unfoolable']];
export const titleFor = (level: number): string => TITLES_BY_LEVEL.filter(([l]) => level >= l).pop()![1];

function unlock(save: SaveData, id: AchievementId, date: string, got: AchievementId[]): void {
  if (save.achievements[id]) return;
  save.achievements[id] = date;
  got.push(id);
}

/** Applied after every answered challenge, so quitting early never loses progress. */
export function applyOutcome(save: SaveData, o: Outcome, date: string): AchievementId[] {
  const got: AchievementId[] = [];
  const stat = save.family[o.family];
  stat.played++;
  stat.correct += o.correct ? 1 : 0;
  stat.run = o.correct ? stat.run + 1 : 0;
  save.answered++;
  save.xp += GameConfig.xpPerAttempt + (o.correct ? GameConfig.xpPerCorrect : 0);
  save.recent = [o.defId, ...save.recent.filter((id) => id !== o.defId)].slice(0, 20);
  if (save.answered >= 5) unlock(save, 'firstFive', date, got);
  if (save.family.observe.run >= 3) unlock(save, 'sharpEyes', date, got);
  if (save.family.adapt.run >= 3) unlock(save, 'ruleBreaker', date, got);
  if (o.family === 'remember' && o.correct) unlock(save, 'memoryKeeper', date, got);
  return got;
}

export interface SessionResult {
  achievements: AchievementId[];
  previousBest: number;
  newBest: boolean;
}

/** Applied once when a ranked-style session (quick, endless, daily) completes. */
export function applySession(save: SaveData, mode: Exclude<Mode, 'practice'>, s: Summary, date: string): SessionResult {
  const achievements: AchievementId[] = [];
  const previousBest = save.best[mode];
  const newBest = s.score > previousBest;
  if (newBest) save.best[mode] = s.score;
  save.sessions++;
  save.onboarded = true;
  const gap = save.streak.last ? daysBetween(save.streak.last, date) : Infinity;
  if (gap !== 0) {
    save.streak.days = gap === 1 ? save.streak.days + 1 : 1;
    save.streak.last = date;
  }
  save.history = [{ date, mode, score: s.score, correct: s.correct, total: s.total }, ...save.history].slice(0, 100);
  if (mode === 'daily') {
    save.daily[date] = { done: true, score: s.score, correct: s.correct, total: s.total };
    for (const old of Object.keys(save.daily).sort().slice(0, -60)) delete save.daily[old];
    if (Object.values(save.daily).filter((d) => d.done).length >= 2) unlock(save, 'dailyRegular', date, achievements);
  }
  if (newBest && previousBest > 0) unlock(save, 'personalBest', date, achievements);
  if (s.total >= 5 && s.correct === s.total) unlock(save, 'cleanRun', date, achievements);
  return { achievements, previousBest, newBest };
}

/** The official attempt is consumed when it starts, so leaving cannot grant a retry. */
export function startDaily(save: SaveData, date: string): boolean {
  if (save.daily[date]) return false;
  save.daily[date] = { done: false, score: 0, correct: 0, total: 0 };
  return true;
}
