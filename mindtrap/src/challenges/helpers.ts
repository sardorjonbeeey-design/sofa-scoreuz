import { content } from '../i18n';
import type { Rng } from '../engine/rng';
import type { Fill, Glyph, Item, Params, Puzzle, Shape } from '../engine/types';

export type Template = (p: Params, rng: Rng, boost: number) => Puzzle;

export const SHAPES: readonly Shape[] = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'cross'];
/** Shapes that stay easy to tell apart at small sizes. */
export const BASIC: readonly Shape[] = ['circle', 'square', 'triangle', 'star', 'cross', 'diamond'];
export const FILLS: readonly Fill[] = ['solid', 'outline', 'dot'];

export const num = (p: Params, key: string): number => {
  const v = p[key];
  if (typeof v !== 'number') throw new Error(`missing numeric param ${key}`);
  return v;
};

export const shapeName = (s: Shape): string => content().shapes[s];
export const glyphName = (g: Glyph): string =>
  `${g.fill && g.fill !== 'solid' ? `${content().fills[g.fill]} ` : ''}${shapeName(g.shape)}`;

export const glyphItem = (g: Glyph, label = glyphName(g)): Item => ({ label, glyphs: [g] });
export const shapeItem = (shape: Shape, fill: Fill = 'solid'): Item => glyphItem({ shape, fill });
export const textItem = (text: string | number): Item => ({ label: String(text), text: String(text) });

/** Shuffle options and report where the first one (the correct one) landed. */
export function mix<T>(rng: Rng, correct: T, wrong: readonly T[]): { list: T[]; at: number } {
  const list = rng.shuffle([correct, ...wrong]);
  return { list, at: list.indexOf(correct) };
}

/** Indices at which `test` holds. */
export const where = <T,>(list: readonly T[], test: (v: T) => boolean): number[] =>
  list.flatMap((v, i) => (test(v) ? [i] : []));

export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

export const colsFor = (n: number): number => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
