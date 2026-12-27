import { LEVELS, type Level } from './levels';

/** One short line saying what this level wants. */
export function goalText(level: Level): string {
  if (level.kind === 'roll') return '🌰 Draw a ramp: roll the nut to Pip!';
  if (level.kind === 'shield') return level.bees ? '🐝 Shhh… draw a shield before the bees come!' : '🪨 Shhh… draw a roof over Pip!';
  const first = (has: (l: Level) => unknown) => LEVELS.find((l) => has(l)) === level;
  if (first((l) => l.nails)) return '📌 A line on a red nail stays in the air.';
  if (level.pal) return '👭 Both friends must reach the flag!';
  if (level.blobs) return '👾 Don’t touch the grumpy blob!';
  if (level.springs) return '🟣 Boing! Use the spring.';
  if (level.fans) return '💨 The wind lifts you up.';
  return '🏁 Draw a path to the flag!';
}
