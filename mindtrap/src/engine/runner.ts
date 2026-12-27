import { GameConfig } from '../config/game';
import { StateMachine, type RoundState } from './stateMachine';
import { Countdown, realClock, type Clock } from './timer';
import type { ChallengeDef, Outcome, Puzzle, Step } from './types';
import { judge } from './validator';

export type ReadyKind = 'announce' | 'show' | 'blank';

export interface View {
  state: RoundState;
  stepIndex: number;
  step: Step;
  ready: ReadyKind | null;
  taps: readonly number[];
  signalOn: boolean;
}

/**
 * Headless driver for one challenge. The UI renders `view()` and forwards taps;
 * all timing and answer decisions live here so they can be tested without a DOM.
 */
export class ChallengeRunner {
  private machine = new StateMachine();
  private stepIndex = 0;
  private taps: number[] = [];
  private readyKind: ReadyKind | null = null;
  private signalOn = false;
  private phase: Countdown | null = null;
  private main: Countdown;
  private signalTimer: Countdown | null = null;
  private signalAt = 0;
  private resumeTo: RoundState = 'intro';
  outcome: Outcome | null = null;

  constructor(
    readonly def: ChallengeDef,
    readonly puzzle: Puzzle,
    private onChange: (view: View) => void,
    private clock: Clock = realClock,
  ) {
    this.main = new Countdown(clock, def.timeLimit * 1000, () => this.resolve(false, true));
  }

  get state(): RoundState {
    return this.machine.state;
  }

  get step(): Step {
    return this.puzzle.steps[this.stepIndex]!;
  }

  get limitMs(): number {
    return this.main.ms;
  }

  /** Active-input time used so far. */
  get elapsedMs(): number {
    return this.main.elapsed;
  }

  view(): View {
    return {
      state: this.state,
      stepIndex: this.stepIndex,
      step: this.step,
      ready: this.readyKind,
      taps: this.taps,
      signalOn: this.signalOn,
    };
  }

  /** Leave the intro card. */
  start(): void {
    if (this.state !== 'intro') return;
    this.enterStep();
  }

  /** Acknowledge a rule announcement. */
  acknowledge(): void {
    if (this.state !== 'ready' || this.readyKind !== 'announce') return;
    this.afterAnnounce();
  }

  tap(index: number): void {
    if (this.state !== 'active') return;
    const step = this.step;
    if (step.mode === 'signal' && !this.signalOn) {
      this.resolve(false, false);
      return;
    }
    const verdict = judge(step, this.taps, index);
    if (verdict === 'ignore') return;
    if (verdict === 'wrong') {
      this.resolve(false, false);
      return;
    }
    this.taps.push(index);
    if (verdict === 'continue') {
      this.emit();
      return;
    }
    if (this.stepIndex + 1 < this.puzzle.steps.length) {
      this.stepIndex++;
      this.main.pause();
      this.enterStep();
    } else {
      this.resolve(true, false);
    }
  }

  pause(): void {
    if (!['intro', 'ready', 'active'].includes(this.state)) return;
    this.resumeTo = this.state;
    this.machine.to('paused');
    this.main.pause();
    this.phase?.pause();
    this.signalTimer?.pause();
    this.emit();
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.machine.to(this.resumeTo);
    this.phase?.start();
    if (this.resumeTo === 'active') {
      if (this.step.mode !== 'signal' || this.signalOn) this.main.start();
      else this.signalTimer?.start();
    }
    this.emit();
  }

  finish(): void {
    if (this.machine.to('complete')) this.emit();
  }

  exit(): void {
    this.clearTimers();
    this.machine.to('exited');
  }

  private clearTimers(): void {
    this.main.stop();
    this.phase?.stop();
    this.signalTimer?.stop();
    this.phase = null;
    this.signalTimer = null;
  }

  private emit(): void {
    this.onChange(this.view());
  }

  private enterStep(): void {
    this.taps = [];
    this.signalOn = false;
    if (this.step.announce) {
      this.machine.to('ready');
      this.readyKind = 'announce';
      this.emit();
    } else {
      this.afterAnnounce();
    }
  }

  private afterAnnounce(): void {
    const show = this.step.show;
    if (!show) {
      this.activate();
      return;
    }
    this.wait('show', show.ms, () => this.wait('blank', GameConfig.memorizeGapMs, () => this.activate()));
  }

  private wait(kind: ReadyKind, ms: number, then: () => void): void {
    this.machine.to('ready');
    this.readyKind = kind;
    this.phase = new Countdown(this.clock, ms, () => {
      this.phase = null;
      then();
    });
    this.phase.start();
    this.emit();
  }

  private activate(): void {
    this.machine.to('active');
    this.readyKind = null;
    if (this.step.mode === 'signal') {
      // The response clock only starts when the signal appears.
      this.signalTimer = new Countdown(this.clock, this.step.signalMs ?? 2000, () => {
        this.signalTimer = null;
        this.signalOn = true;
        this.signalAt = this.clock.now();
        this.main.start();
        this.emit();
      });
      this.signalTimer.start();
    } else {
      this.main.start();
    }
    this.emit();
  }

  private resolve(correct: boolean, timedOut: boolean): void {
    if (!this.machine.to('resolving')) return;
    const responseMs =
      this.step.mode === 'signal' && this.signalAt ? Math.min(this.main.elapsed, this.clock.now() - this.signalAt) : this.main.elapsed;
    this.clearTimers();
    this.outcome = {
      defId: this.def.id,
      family: this.def.family,
      correct,
      timedOut,
      responseMs: Math.round(timedOut ? this.main.ms : responseMs),
      limitMs: this.main.ms,
    };
    this.machine.to('feedback');
    this.emit();
  }
}
