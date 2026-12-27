import { TEMPLATES } from '../challenges/registry';
import { DEFINITIONS } from '../data/definitions';
import { GameConfig } from '../config/game';
import { createRng, hashString, type Rng } from './rng';
import { scoreOutcome, summarize, type Summary } from './scoring';
import { FAMILIES, type ChallengeDef, type Family, type Mode, type Outcome, type Puzzle } from './types';

export interface Round {
  def: ChallengeDef;
  puzzle: Puzzle;
}

export interface SessionOptions {
  mode: Mode;
  seed: number;
  level?: number;
  recent?: readonly string[];
  /** practice only */
  defId?: string;
}

export const maxDifficulty = (level: number): 1 | 2 => (level <= 5 ? 1 : 2);
export const levelBoost = (level: number): number => (level >= 31 ? 2 : level >= 16 ? 1 : 0);

export function buildRound(def: ChallengeDef, seed: number, boost = 0): Round {
  const template = TEMPLATES[def.template];
  if (!template) throw new Error(`Unknown template ${def.template}`);
  const puzzle = template(def.params, createRng(seed), boost);
  // Harder variants add objects or steps, so they also get more time.
  return { def: boost ? { ...def, timeLimit: def.timeLimit + boost * 3 } : def, puzzle };
}

/** One play session: which challenges come next, what they scored, and when it ends. */
export class Session {
  readonly mode: Mode;
  readonly outcomes: Outcome[] = [];
  private rng: Rng;
  private plan: ChallengeDef[] = [];
  private index = 0;
  private current: Round | null = null;
  private answered = false;
  streak = 0;
  score = 0;

  constructor(private opts: SessionOptions) {
    this.mode = opts.mode;
    this.rng = createRng(opts.seed);
    if (this.mode === 'quick' || this.mode === 'daily') {
      const families = this.rng.shuffle(FAMILIES);
      const level = this.mode === 'daily' ? 6 : (opts.level ?? 1);
      this.plan = families.map((f) => this.choose(f, maxDifficulty(level)));
    }
  }

  private choose(family: Family, max: number): ChallengeDef {
    const pool = DEFINITIONS.filter((d) => d.family === family && d.difficulty <= max);
    // The daily sequence must not depend on a player's history.
    const recent = this.mode === 'daily' ? [] : (this.opts.recent ?? []);
    const used = this.plan.map((d) => d.id);
    const fresh = pool.filter((d) => !recent.includes(d.id) && !used.includes(d.id));
    return this.rng.pick(fresh.length ? fresh : pool);
  }

  get length(): number | null {
    return this.mode === 'endless' ? null : this.mode === 'practice' ? 1 : GameConfig.quickRounds;
  }

  get roundNumber(): number {
    return this.index + 1;
  }

  get mistakes(): number {
    return this.outcomes.filter((o) => !o.correct).length;
  }

  get mistakesLeft(): number {
    return Math.max(0, GameConfig.endlessMistakes - this.mistakes);
  }

  get finished(): boolean {
    if (this.mode === 'practice') return false;
    if (this.mode === 'endless') return this.mistakesLeft === 0;
    return this.outcomes.length >= GameConfig.quickRounds;
  }

  next(): Round | null {
    if (this.current && !this.answered) return this.current;
    if (this.finished) return null;
    if (this.current) this.index++;
    const i = this.index;
    let def: ChallengeDef;
    let boost = 0;
    if (this.mode === 'practice') {
      def = DEFINITIONS.find((d) => d.id === this.opts.defId) ?? DEFINITIONS[0]!;
    } else if (this.mode === 'endless') {
      if (!this.plan[i]) {
        const block = this.rng.shuffle(FAMILIES);
        // Avoid the same family twice in a row across blocks.
        if (i && block[0] === this.plan[i - 1]!.family) block.push(block.shift()!);
        const max = i < FAMILIES.length ? 1 : 2;
        for (const f of block) this.plan.push(this.choose(f, max));
      }
      def = this.plan[i]!;
      boost = Math.min(2, Math.floor(i / 10));
    } else {
      def = this.plan[i]!;
      boost = this.mode === 'quick' ? levelBoost(this.opts.level ?? 1) : 0;
    }
    this.answered = false;
    this.current = buildRound(def, hashString(`${this.opts.seed}:${i}:${def.id}`), boost);
    return this.current;
  }

  /** Returns points awarded, or null if this round was already recorded. */
  record(outcome: Outcome): number | null {
    if (!this.current || this.answered || outcome.defId !== this.current.def.id) return null;
    this.answered = true;
    this.outcomes.push(outcome);
    this.streak = outcome.correct ? this.streak + 1 : 0;
    const points = this.mode === 'practice' ? 0 : scoreOutcome(outcome, this.streak);
    this.score += points;
    return points;
  }

  summary(): Summary {
    return summarize(this.outcomes);
  }
}
