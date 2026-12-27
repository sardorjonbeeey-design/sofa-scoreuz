import { GameConfig } from '../config/game';
import { daysBetween } from '../data/daily';
import type { Summary } from '../engine/scoring';
import type { Mode, Outcome } from '../engine/types';
import type { SaveData } from './storage';

export const ACHIEVEMENTS = {
  firstFive: ['achFirstFive', 'achFirstFiveHow'],
  sharpEyes: ['achSharpEyes', 'achSharpEyesHow'],
  ruleBreaker: ['achRuleBreaker', 'achRuleBreakerHow'],
  memoryKeeper: ['achMemoryKeeper', 'achMemoryKeeperHow'],
  dailyRegular: ['achDailyRegular', 'achDailyRegularHow'],
  personalBest: ['achPersonalBest', 'achPersonalBestHow'],
  cleanRun: ['achCleanRun', 'achCleanRunHow'],
} as const;
export type AchievementId = keyof typeof ACHIEVEMENTS;

export const levelOf = (xp: number): number => 1 + Math.floor(xp / GameConfig.xpPerLevel);

export const AVATARS = ['◆', '▲', '●', '■', '★', '✚'] as const;
/** Cosmetic titles and profile frames unlocked by level. */
export const TITLES_BY_LEVEL = [[1, 'rank1'], [6, 'rank6'], [16, 'rank16'], [31, 'rank31'], [51, 'rank51']] as const;
export const titleFor = (level: number) => TITLES_BY_LEVEL.filter(([l]) => level >= l).pop()![1];

export const THEMES = [
  { id: 'midnight', level: 1, name: 'themeMidnight' },
  { id: 'aurora', level: 3, name: 'themeAurora' },
  { id: 'ember', level: 6, name: 'themeEmber' },
] as const;
export const themeFor = (id: string, level: number): string => THEMES.find((x) => x.id === id && level >= x.level)?.id ?? 'midnight';

/** Local per-challenge tallies, used to tune time limits from real play. */
export function playtestReport(save: SaveData): string {
  const rows = Object.entries(save.stats).sort(([a], [b]) => a.localeCompare(b));
  if (!rows.length) return '';
  return ['id,attempts,solved,timeouts,avg_solve_ms', ...rows.map(([id, s]) =>
    `${id},${s.n},${s.ok},${s.late},${s.ok ? Math.round(s.ms / s.ok) : ''}`)].join('\n');
}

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
  const tally = (save.stats[o.defId] ??= { n: 0, ok: 0, late: 0, ms: 0 });
  tally.n++;
  tally.ok += o.correct ? 1 : 0;
  tally.late += o.timedOut ? 1 : 0;
  tally.ms += o.correct ? o.responseMs : 0;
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
