import type { Color, Shape } from '../engine/types';

export type Point = [number, number];

export const COLORS: Record<Color, string> = { lime: '#ece8df', cyan: '#ece8df', amber: '#ece8df', white: '#ece8df' };

const ring = (n: number, radius: (i: number) => number, offset = -90): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((offset + (360 / n) * i) * Math.PI) / 180;
    return [Math.cos(a) * radius(i), Math.sin(a) * radius(i)];
  });

const A = 0.34;
/** Polygon outlines in screen coordinates (y down), fitting a unit radius. */
export const OUTLINES: Record<Shape, Point[]> = {
  circle: ring(40, () => 0.92),
  square: ring(4, () => 1.08, -45),
  triangle: ring(3, () => 1.08),
  diamond: [[0, -1.05], [0.66, 0], [0, 1.05], [-0.66, 0]],
  pentagon: ring(5, () => 1),
  hexagon: ring(6, () => 1),
  star: ring(10, (i) => (i % 2 ? 0.46 : 1.08)),
  cross: [[-A, -1], [A, -1], [A, -A], [1, -A], [1, A], [A, A], [A, 1], [-A, 1], [-A, A], [-1, A], [-1, -A], [-A, -A]],
  arrow: [[0, -1], [0.85, -0.05], [0.36, -0.05], [0.36, 1], [-0.36, 1], [-0.36, -0.05], [-0.85, -0.05]],
};

export const HOLE_SCALE: Record<Shape, number> = {
  circle: 0.7, square: 0.66, triangle: 0.55, diamond: 0.6, pentagon: 0.68, hexagon: 0.68, star: 0.55, cross: 0.55, arrow: 0.5,
};
