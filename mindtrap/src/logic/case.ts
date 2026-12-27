/** Play state of one puzzle. Pure and serialisable, so a half-solved board survives closing the app. */
import { generate, type Puzzle, type Tier } from './puzzle';

export const MAX_MISTAKES = 3;
export type Mark = 0 | 1 | 2; // empty, trap, safe

export interface CaseSnapshot {
  tier: Tier; seed: number; daily: string; marks: string; accused: number; ms: number; mistakes: number; hints: number;
}
export type Verdict = 'solved' | 'wrong' | 'lost' | 'count' | 'accuse' | 'over';

export class Case {
  readonly puzzle: Puzzle;
  marks: Mark[];
  accused = -1;
  ms = 0;
  mistakes = 0;
  hints = 0;
  done: 'solved' | 'lost' | null = null;
  private history: { marks: Mark[]; accused: number }[] = [];

  constructor(readonly tier: Tier, readonly seed: number, readonly daily = '') {
    this.puzzle = generate(tier, seed);
    this.marks = new Array<Mark>(this.puzzle.size ** 2).fill(0);
  }

  static restore(s: CaseSnapshot): Case {
    const c = new Case(s.tier, s.seed, s.daily);
    if (s.marks.length === c.marks.length) c.marks = [...s.marks].map((m) => (m === '1' ? 1 : m === '2' ? 2 : 0));
    Object.assign(c, { accused: s.accused, ms: s.ms, mistakes: s.mistakes, hints: s.hints });
    return c;
  }

  snapshot(): CaseSnapshot {
    const { tier, seed, daily, accused, ms, mistakes, hints } = this;
    return { tier, seed, daily, marks: this.marks.join(''), accused, ms, mistakes, hints };
  }

  isSensor(cell: number): boolean {
    return this.puzzle.sensors.some((s) => s.cell === cell);
  }

  private remember(): void {
    this.history.push({ marks: this.marks.slice(), accused: this.accused });
  }

  /** Sensors toggle the accusation; other cells cycle empty → trap → safe. */
  tap(cell: number): void {
    if (this.done) return;
    this.remember();
    if (this.isSensor(cell)) this.accused = this.accused === cell ? -1 : cell;
    else this.marks[cell] = ((this.marks[cell]! + 1) % 3) as Mark;
  }

  undo(): void {
    const prev = this.done ? undefined : this.history.pop();
    if (prev) ({ marks: this.marks, accused: this.accused } = prev);
  }

  clear(): void {
    if (this.done) return;
    this.remember();
    this.marks.fill(0);
    this.accused = -1;
  }

  /** Reveal one cell that is currently wrong or unmarked. */
  hint(): number {
    if (this.done) return -1;
    const { traps } = this.puzzle;
    const wrong = this.marks.findIndex((m, i) => (m === 1 && !traps.includes(i)) || (m === 2 && traps.includes(i)));
    const cell = wrong >= 0 ? wrong : (traps.find((i) => this.marks[i] !== 1) ?? -1);
    if (cell < 0) return -1;
    this.remember();
    this.marks[cell] = traps.includes(cell) ? 1 : 2;
    this.hints++;
    return cell;
  }

  get placed(): number {
    return this.marks.filter((m) => m === 1).length;
  }

  submit(): Verdict {
    if (this.done) return 'over';
    const { traps, liar } = this.puzzle;
    if (this.placed !== traps.length) return 'count';
    if (this.accused < 0) return 'accuse';
    if (this.accused === liar && traps.every((i) => this.marks[i] === 1)) {
      this.done = 'solved';
      return 'solved';
    }
    this.mistakes++;
    if (this.mistakes < MAX_MISTAKES) return 'wrong';
    this.done = 'lost';
    this.marks = this.marks.map((_, i) => (traps.includes(i) ? 1 : 0));
    this.accused = liar;
    return 'lost';
  }
}
