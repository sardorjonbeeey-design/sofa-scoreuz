import { createRng, type Rng } from '../engine/rng';
import { KINDS, makeTask, type Kind, type Task } from './tasks';

export const FEVER_AT = 8;
const GAP_MS = 260;
export const WORLD_NAMES = ['Instinct', 'Interference', 'Pressure', 'Deception'] as const;
export const LEVEL_COUNT = 40;

/** Level at which each kind of trap first appears. */
export const UNLOCK: Record<Kind, number> = { tap: 1, odd: 2, not: 3, arrow: 5, freeze: 7, number: 9, logic: 10, read: 12, count: 15, math: 18 };

export interface Config {
  level: number | null;
  goal: number | null;
  boss: boolean;
  timeMs: number;
  kinds: Kind[];
}

export function levelConfig(level: number): Config {
  const boss = level % 5 === 0;
  const time = Math.max(1700, 4200 - level * 80);
  return {
    level,
    boss,
    goal: Math.min(20, 6 + Math.floor(level / 3)) + (boss ? 4 : 0),
    timeMs: Math.round(boss ? time * 0.9 : time),
    kinds: KINDS.filter((k) => UNLOCK[k] <= level),
  };
}

export const rushConfig = (): Config => ({ level: null, goal: null, boss: false, timeMs: 3600, kinds: [...KINDS] });

export type Phase = 'intro' | 'play' | 'gap' | 'won' | 'lost';
export type Event =
  | { type: 'task' }
  | { type: 'intro'; kind: Kind }
  | { type: 'good'; points: number; index: number | null; combo: number; fever: boolean; quick: boolean }
  | { type: 'bad'; index: number | null }
  | { type: 'fever' }
  | { type: 'won' }
  | { type: 'lost' };

/** Frame-driven rules for levels and Rush. The clock only moves through `update`. */
export class ArcadeGame {
  phase: Phase = 'gap';
  task!: Task;
  lives = 3;
  combo = 0;
  maxCombo = 0;
  score = 0;
  solved = 0;
  freezes = 0;
  mistakes = 0;
  /** total thinking time on solved taps */
  private reactionMs = 0;
  private reactions = 0;
  fevers = 0;
  left = 0;
  total = 1;
  private gap = 0;
  private rng: Rng;
  private lastKind: Kind | null = null;
  private fresh = 0;

  constructor(readonly config: Config, seed: number, private seen: Set<Kind>, private emit: (e: Event) => void) {
    this.rng = createRng(seed);
  }

  get avgReactionMs(): number {
    return this.reactions ? Math.round(this.reactionMs / this.reactions) : 0;
  }

  get accuracy(): number {
    return this.solved + this.mistakes ? this.solved / (this.solved + this.mistakes) : 0;
  }

  get fever(): boolean {
    return this.combo >= FEVER_AT;
  }

  get multiplier(): number {
    return Math.min(4, 1 + Math.floor(this.combo / 4)) * (this.fever ? 2 : 1);
  }

  private get kinds(): Kind[] {
    if (this.config.level !== null) return this.config.kinds;
    // Rush adds a new trap every five solves.
    return this.config.kinds.slice(0, 3 + Math.floor(this.solved / 5));
  }

  start(): void {
    this.next();
  }

  private next(): void {
    const kinds = this.kinds;
    const unseen = kinds.find((k) => !this.seen.has(k));
    let kind: Kind;
    if (unseen) kind = unseen;
    else {
      const pool = kinds.filter((k) => k !== this.lastKind);
      kind = this.rng.pick(pool.length ? pool : kinds);
      // A newly unlocked trap is the star of its first level.
      const newest = kinds.find((k) => this.config.level !== null && UNLOCK[k] === this.config.level);
      if (newest && newest !== this.lastKind && this.rng.next() < 0.45) kind = newest;
    }
    this.lastKind = kind;
    const heat = this.config.level !== null ? Math.min(1, (this.config.level - 1) / 24) : Math.min(1, this.solved / 30);
    this.task = makeTask(kind, this.rng, heat);
    const speed = this.config.level !== null ? 1 : Math.max(0.5, 1 - this.solved * 0.012);
    if (unseen) this.fresh = 2;
    // Extra breathing room right after a trap is introduced.
    const grace = this.fresh > 0 ? 1.7 : 1;
    this.fresh = Math.max(0, this.fresh - 1);
    this.total = Math.round(this.config.timeMs * speed * this.task.pace * grace);
    this.left = this.total;
    if (unseen) {
      this.seen.add(unseen);
      this.phase = 'intro';
      this.emit({ type: 'intro', kind: unseen });
    } else {
      this.phase = 'play';
    }
    this.emit({ type: 'task' });
  }

  /** The player read the "new trap" card. */
  ready(): void {
    if (this.phase === 'intro') this.phase = 'play';
  }

  update(dt: number): void {
    if (this.phase === 'gap') {
      this.gap -= dt;
      if (this.gap <= 0) this.next();
    } else if (this.phase === 'play') {
      this.left = Math.max(0, this.left - dt);
      if (this.left > 0) return;
      if (this.task.answer.length) this.fail(null);
      else {
        this.freezes++;
        this.succeed(null);
      }
    }
  }

  tap(index: number): void {
    if (this.phase !== 'play' || index < 0 || index >= this.task.choices.length) return;
    if (this.task.answer.includes(index)) this.succeed(index);
    else this.fail(index);
  }

  /** Spend-to-continue after losing: one more life, same progress. */
  revive(): void {
    if (this.phase !== 'lost') return;
    this.lives = 1;
    this.phase = 'gap';
    this.gap = GAP_MS;
  }

  private succeed(index: number | null): void {
    const ratio = index === null ? 0.5 : this.left / this.total;
    const wasFever = this.fever;
    if (index !== null) {
      this.reactionMs += this.total - this.left;
      this.reactions++;
    }
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.solved++;
    const points = (10 + Math.round(10 * ratio)) * this.multiplier;
    this.score += points;
    this.emit({ type: 'good', points, index, combo: this.combo, fever: this.fever, quick: ratio > 0.7 });
    if (this.fever && !wasFever) {
      this.fevers++;
      this.emit({ type: 'fever' });
    }
    if (this.config.goal !== null && this.solved >= this.config.goal) {
      this.phase = 'won';
      this.emit({ type: 'won' });
      return;
    }
    this.phase = 'gap';
    this.gap = GAP_MS;
  }

  private fail(index: number | null): void {
    this.combo = 0;
    this.mistakes++;
    this.lives--;
    this.emit({ type: 'bad', index });
    if (this.lives <= 0) {
      this.phase = 'lost';
      this.emit({ type: 'lost' });
      return;
    }
    this.phase = 'gap';
    // Long enough to see what the right answer was.
    this.gap = 900;
  }
}
