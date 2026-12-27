import { GameConfig } from '../config/game';
import { FAMILIES, type Family, type Outcome } from './types';

const S = GameConfig.score;

export function speedBonus(responseMs: number, limitMs: number): number {
  if (limitMs <= 0) return 0;
  const left = Math.min(1, Math.max(0, 1 - responseMs / limitMs));
  return Math.round(S.speedMax * left);
}

/** `streakAfter` is the number of consecutive correct answers including this one. */
export function scoreOutcome(o: Outcome, streakAfter: number): number {
  if (!o.correct) return 0;
  const streak = streakAfter > 0 && streakAfter % S.streakEvery === 0 ? S.streakBonus : 0;
  return S.base + speedBonus(o.responseMs, o.limitMs) + streak;
}

export interface Summary {
  score: number;
  correct: number;
  total: number;
  accuracy: number;
  avgMs: number;
  bestFamily: Family | null;
  weakFamily: Family | null;
  longestStreak: number;
}

export function summarize(outcomes: readonly Outcome[]): Summary {
  let score = 0;
  let streak = 0;
  let longest = 0;
  for (const o of outcomes) {
    streak = o.correct ? streak + 1 : 0;
    longest = Math.max(longest, streak);
    score += scoreOutcome(o, streak);
  }
  const correct = outcomes.filter((o) => o.correct);
  const ratios = FAMILIES.flatMap((f) => {
    const all = outcomes.filter((o) => o.family === f);
    if (!all.length) return [];
    const ok = all.filter((o) => o.correct);
    const speed = ok.reduce((s, o) => s + speedBonus(o.responseMs, o.limitMs), 0);
    return [{ f, value: ok.length / all.length + speed / (all.length * S.speedMax * 100) }];
  }).sort((a, b) => b.value - a.value);
  return {
    score,
    correct: correct.length,
    total: outcomes.length,
    accuracy: outcomes.length ? correct.length / outcomes.length : 0,
    avgMs: correct.length ? Math.round(correct.reduce((s, o) => s + o.responseMs, 0) / correct.length) : 0,
    bestFamily: correct.length ? ratios[0]!.f : null,
    weakFamily: correct.length < outcomes.length ? ratios[ratios.length - 1]!.f : null,
    longestStreak: longest,
  };
}
