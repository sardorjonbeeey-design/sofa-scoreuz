import type { Step } from './types';

export type Verdict = 'continue' | 'correct' | 'wrong' | 'ignore';

/** Pure answer check. `taps` are the accepted taps so far on this step. */
export function judge(step: Step, taps: readonly number[], tap: number): Verdict {
  if (tap < 0 || tap >= step.items.length) return 'ignore';
  switch (step.mode) {
    case 'one':
    case 'signal':
      return step.answer[0] === tap ? 'correct' : 'wrong';
    case 'set':
      if (taps.includes(tap)) return 'ignore';
      if (!step.answer.includes(tap)) return 'wrong';
      return taps.length + 1 === step.answer.length ? 'correct' : 'continue';
    case 'order':
      if (step.answer[taps.length] !== tap) return 'wrong';
      return taps.length + 1 === step.answer.length ? 'correct' : 'continue';
  }
}
