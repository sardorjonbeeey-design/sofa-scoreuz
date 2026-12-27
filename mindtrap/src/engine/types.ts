export const FAMILIES = ['observe', 'react', 'remember', 'adapt', 'think'] as const;
export type Family = (typeof FAMILIES)[number];
export type Mode = 'quick' | 'practice' | 'endless' | 'daily';

export type Shape =
  | 'circle' | 'square' | 'triangle' | 'diamond' | 'pentagon' | 'hexagon' | 'star' | 'cross' | 'arrow';
export type Fill = 'solid' | 'outline' | 'dot';
export type Color = 'lime' | 'cyan' | 'amber' | 'white';
export type Dir = 'up' | 'right' | 'down' | 'left';

export interface Glyph {
  shape: Shape;
  fill?: Fill;
  /** degrees, clockwise */
  rot?: number;
  size?: number;
  color?: Color;
  /** degrees per second; used by movement challenges */
  spin?: number;
}

export interface Item {
  label: string;
  glyphs?: Glyph[];
  text?: string;
  caption?: string;
  /** small square grid drawing: n*n, `on` = filled cell indices */
  grid?: { n: number; on: number[] };
  dir?: Dir;
  empty?: boolean;
}

export interface Scene {
  cols: number;
  cells: Item[];
}

/**
 * one    - answer[0] is the only correct tap
 * set    - every index in answer must be tapped, in any order; any other tap fails
 * order  - taps must follow answer exactly (indices may repeat)
 * signal - wait for the signal, then tap; an early tap fails
 */
export type InputMode = 'one' | 'set' | 'order' | 'signal';

export interface Step {
  /** A rule announcement the player must acknowledge before input is accepted. */
  announce?: string;
  /** Material to memorise; shown before input, then hidden. */
  show?: { scene: Scene; ms: number; caption: string };
  prompt: string;
  scene?: Scene;
  items: Item[];
  cols: number;
  mode: InputMode;
  answer: number[];
  signalMs?: number;
}

export interface Puzzle {
  steps: Step[];
  explanation: string;
}

export type Params = Record<string, number | string>;

export interface ChallengeDef {
  id: string;
  family: Family;
  template: string;
  difficulty: 1 | 2;
  instruction: string;
  params: Params;
  /** seconds of active (input) time for the whole challenge */
  timeLimit: number;
  explanation: string;
  a11y: string;
  version: number;
}

export interface Outcome {
  defId: string;
  family: Family;
  correct: boolean;
  timedOut: boolean;
  responseMs: number;
  limitMs: number;
}
