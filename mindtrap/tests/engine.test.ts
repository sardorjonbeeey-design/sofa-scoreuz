import { describe, expect, it } from 'vitest';
import { DEFINITIONS } from '../src/data/definitions';
import { ChallengeRunner } from '../src/engine/runner';
import { scoreOutcome, speedBonus, summarize } from '../src/engine/scoring';
import { buildRound, Session } from '../src/engine/session';
import { StateMachine } from '../src/engine/stateMachine';
import { Countdown } from '../src/engine/timer';
import type { Outcome, Step } from '../src/engine/types';
import { judge } from '../src/engine/validator';
import { FakeClock } from './fakeClock';

const outcome = (over: Partial<Outcome> = {}): Outcome => ({ defId: 'O1-1', family: 'observe', correct: true, timedOut: false, responseMs: 4000, limitMs: 8000, ...over });

const make = (id: string, seed = 5) => {
  const clock = new FakeClock();
  const round = buildRound(DEFINITIONS.find((d) => d.id === id)!, seed);
  const runner = new ChallengeRunner(round.def, round.puzzle, () => {}, clock);
  return { clock, runner };
};
/** Drive through any announcements and memorise phases until input is accepted. */
const ready = (r: ChallengeRunner, clock: FakeClock) => {
  for (let i = 0; i < 20 && r.state !== 'active'; i++) {
    if (r.state === 'intro') r.start();
    else if (r.view().ready === 'announce') r.acknowledge();
    else clock.advance(500);
  }
};
const solve = (r: ChallengeRunner, clock: FakeClock) => {
  for (let i = 0; i < 100 && r.state !== 'feedback'; i++) {
    ready(r, clock);
    if (r.step.mode === 'signal' && !r.view().signalOn) clock.advance(r.step.signalMs!);
    r.tap(r.step.answer[r.view().taps.length]!);
  }
};

describe('scoring', () => {
  it('weights accuracy over speed and caps the bonus', () => {
    expect(speedBonus(0, 8000)).toBe(30);
    expect(speedBonus(-5, 8000)).toBe(30);
    expect(speedBonus(9000, 8000)).toBe(0);
    expect(scoreOutcome(outcome(), 1)).toBe(115);
    expect(scoreOutcome(outcome(), 3)).toBe(135);
    expect(scoreOutcome(outcome({ correct: false }), 3)).toBe(0);
  });
  it('summarises a session', () => {
    const s = summarize([outcome(), outcome(), outcome(), outcome({ family: 'think', correct: false })]);
    expect(s).toMatchObject({ score: 365, correct: 3, total: 4, accuracy: 0.75, avgMs: 4000, bestFamily: 'observe', weakFamily: 'think', longestStreak: 3 });
    expect(summarize([])).toMatchObject({ score: 0, accuracy: 0, bestFamily: null, weakFamily: null });
  });
});

describe('validation', () => {
  const base: Step = { prompt: '', items: [{ label: 'a' }, { label: 'b' }, { label: 'c' }], cols: 3, mode: 'set', answer: [0, 2] };
  it('handles set and order input', () => {
    expect(judge(base, [], 2)).toBe('continue');
    expect(judge(base, [2], 2)).toBe('ignore');
    expect(judge(base, [2], 0)).toBe('correct');
    expect(judge(base, [], 1)).toBe('wrong');
    expect(judge(base, [], 9)).toBe('ignore');
    expect(judge({ ...base, mode: 'order' }, [], 2)).toBe('wrong');
    expect(judge({ ...base, mode: 'order' }, [0], 2)).toBe('correct');
  });
});

describe('state machine and timer', () => {
  it('refuses illegal transitions', () => {
    const m = new StateMachine();
    expect(m.to('feedback')).toBe(false);
    m.to('active');
    m.to('resolving');
    expect(m.to('active')).toBe(false);
    m.to('exited');
    expect(m.to('intro')).toBe(false);
  });
  it('pauses without losing or duplicating time', () => {
    const clock = new FakeClock();
    let ends = 0;
    const c = new Countdown(clock, 1000, () => ends++);
    c.start();
    c.start();
    clock.advance(400);
    c.pause();
    clock.advance(5000);
    expect(c.elapsed).toBe(400);
    c.start();
    expect(clock.pending).toBe(1);
    clock.advance(600);
    c.start();
    clock.advance(5000);
    expect(ends).toBe(1);
  });
});

describe('challenge runner', () => {
  it('completes every definition with the correct answers', () => {
    for (const d of DEFINITIONS) {
      const { runner, clock } = make(d.id);
      solve(runner, clock);
      expect(runner.outcome?.correct, d.id).toBe(true);
      expect(clock.pending, d.id).toBe(0);
    }
  });
  it('ignores input outside the active state and resolves once', () => {
    const { runner, clock } = make('O1-1');
    runner.tap(runner.step.answer[0]!);
    expect(runner.state).toBe('intro');
    ready(runner, clock);
    const right = runner.step.answer[0]!;
    runner.tap(right);
    const first = runner.outcome;
    runner.tap(right);
    runner.tap((right + 1) % runner.step.items.length);
    clock.advance(60_000);
    expect(runner.outcome).toBe(first);
    expect(first?.correct).toBe(true);
  });
  it('times out, and fails on a wrong tap', () => {
    const a = make('O1-1');
    ready(a.runner, a.clock);
    a.clock.advance(8000);
    expect(a.runner.outcome).toMatchObject({ correct: false, timedOut: true });
    const b = make('O1-1');
    ready(b.runner, b.clock);
    b.runner.tap((b.runner.step.answer[0]! + 1) % b.runner.step.items.length);
    expect(b.runner.outcome).toMatchObject({ correct: false, timedOut: false });
  });
  it('does not count memorising time and survives pause in each phase', () => {
    const { runner, clock } = make('M1-1');
    runner.pause();
    runner.start();
    expect(runner.state).toBe('paused');
    runner.resume();
    runner.start();
    clock.advance(1000);
    runner.pause();
    clock.advance(100_000);
    expect(runner.view().ready).toBe('show');
    runner.resume();
    ready(runner, clock);
    expect(runner.elapsedMs).toBeLessThan(1000);
    clock.advance(1000);
    runner.pause();
    clock.advance(100_000);
    expect(runner.outcome).toBeNull();
    runner.resume();
    expect(runner.state).toBe('active');
    expect(clock.pending).toBe(1);
  });
  it('fails a tap before the signal and measures reaction after it', () => {
    const early = make('R4-1');
    ready(early.runner, early.clock);
    early.runner.tap(0);
    expect(early.runner.outcome?.correct).toBe(false);
    const good = make('R4-1');
    ready(good.runner, good.clock);
    good.clock.advance(good.runner.step.signalMs!);
    good.clock.advance(250);
    good.runner.tap(0);
    expect(good.runner.outcome).toMatchObject({ correct: true, responseMs: 250 });
  });
  it('clears timers on exit', () => {
    const { runner, clock } = make('M1-1');
    runner.start();
    runner.exit();
    expect(clock.pending).toBe(0);
    clock.advance(60_000);
    expect(runner.outcome).toBeNull();
  });
});

describe('session', () => {
  const play = (s: Session, correct = true) => {
    const round = s.next()!;
    s.record(outcome({ defId: round.def.id, family: round.def.family, correct }));
    return round;
  };
  it('runs five challenges, one per family, and rejects duplicate results', () => {
    const s = new Session({ mode: 'quick', seed: 9 });
    const families = [];
    for (let i = 0; i < 5; i++) {
      const round = s.next()!;
      expect(s.next()).toBe(round);
      const o = outcome({ defId: round.def.id, family: round.def.family });
      expect(s.record(o)).toBeGreaterThan(0);
      expect(s.record(o)).toBeNull();
      families.push(round.def.family);
      expect(round.def.difficulty).toBe(1);
    }
    expect(new Set(families).size).toBe(5);
    expect(s.finished).toBe(true);
    expect(s.next()).toBeNull();
    expect(s.score).toBe(s.summary().score);
  });
  it('gives the same daily sequence regardless of player history', () => {
    const ids = (recent: string[], level: number) => {
      const s = new Session({ mode: 'daily', seed: 123, recent, level });
      return Array.from({ length: 5 }, () => play(s).puzzle);
    };
    expect(ids([], 1)).toEqual(ids(DEFINITIONS.map((d) => d.id).slice(0, 20), 40));
  });
  it('ends endless after three mistakes and ramps up', () => {
    const s = new Session({ mode: 'endless', seed: 3 });
    for (let i = 0; i < 25; i++) play(s);
    expect(s.finished).toBe(false);
    for (let i = 0; i < 3; i++) play(s, false);
    expect(s.mistakesLeft).toBe(0);
    expect(s.next()).toBeNull();
  });
  it('practice stays unscored', () => {
    const s = new Session({ mode: 'practice', seed: 1, defId: 'T4-2' });
    expect(play(s).def.id).toBe('T4-2');
    expect(s.score).toBe(0);
  });
});
