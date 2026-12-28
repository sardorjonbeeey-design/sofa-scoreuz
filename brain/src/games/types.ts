export interface Host {
  el: HTMLElement;
  win(stars: number): void;
  lose(reason: string): void;
  tone(kind: 'draw' | 'gem' | 'lose'): void;
}
export interface Board {
  /** data-testid values to tap (or `drag:id:x:y`) which, in order, finish the level. */
  solution(): string[];
  hint(): void;
  dispose?(): void;
}
export interface Puzzle {
  id: string;
  name: string;
  icon: string;
  color: string;
  rule: string;
  mount(level: number, host: Host): Board;
}
export const LEVELS_PER_GAME = 40;
export const stars = (mistakes: number): number => Math.max(1, 3 - mistakes);
