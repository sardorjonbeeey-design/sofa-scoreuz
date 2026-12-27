export const GameConfig = {
  version: '5.0.0',
  contentVersion: 1,
  quickRounds: 5,
  dailyRounds: 5,
  endlessMistakes: 3,
  score: { base: 100, speedMax: 30, streakEvery: 3, streakBonus: 20 },
  xpPerCorrect: 20,
  xpPerAttempt: 5,
  xpPerLevel: 100,
  memorizeGapMs: 400,
} as const;

export const FeatureFlags = {
  /** No ad SDK is integrated. Keep false until consent and policy work is done. */
  ads: false,
  /** No backend exists. The leaderboard tab shows this device's own results only. */
  onlineLeaderboard: false,
} as const;
