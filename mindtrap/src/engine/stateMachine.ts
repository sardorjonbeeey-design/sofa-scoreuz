export type RoundState =
  | 'intro' | 'ready' | 'active' | 'resolving' | 'feedback' | 'complete' | 'paused' | 'exited';

const TRANSITIONS: Record<RoundState, readonly RoundState[]> = {
  intro: ['ready', 'active', 'paused', 'exited'],
  ready: ['active', 'ready', 'paused', 'exited'],
  active: ['ready', 'active', 'resolving', 'paused', 'exited'],
  resolving: ['feedback', 'exited'],
  feedback: ['complete', 'exited'],
  complete: ['exited'],
  paused: ['intro', 'ready', 'active', 'exited'],
  exited: [],
};

export class StateMachine {
  state: RoundState = 'intro';
  can(next: RoundState): boolean {
    return TRANSITIONS[this.state].includes(next);
  }
  to(next: RoundState): boolean {
    if (!this.can(next)) return false;
    this.state = next;
    return true;
  }
}
