import { h } from '../dom';
import { rng } from '../rng';
import { stars, type Puzzle } from './types';

export interface LineLevel { w: number; h: number; path: number[] }

export const adjacent = (w: number, a: number, b: number): boolean => Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;

/** A random route through the grid, then a few cells cut off its end to make holes. */
export function makeLine(level: number): LineLevel {
  const r = rng(1000 + level);
  const w = level < 6 ? 4 : level < 20 ? 5 : 6;
  const ht = level < 6 ? 4 : level < 12 ? 5 : level < 28 ? 6 : 7;
  const path: number[] = [];
  for (let y = 0; y < ht; y++) for (let x = 0; x < w; x++) path.push(y * w + (y % 2 ? w - 1 - x : x));
  // "Backbite": join an end to a neighbour and flip the loop it makes. The route stays complete.
  for (let n = 0; n < w * ht * 40; n++) {
    if (r.next() < 0.5) path.reverse();
    const end = path[0]!;
    const options = [end - w, end + w, end % w ? end - 1 : -1, end % w < w - 1 ? end + 1 : -1].filter((c) => c >= 0 && c < w * ht && c !== path[1]);
    const at = path.indexOf(r.pick(options));
    path.splice(0, at, ...path.slice(0, at).reverse());
  }
  const holes = level < 3 ? 0 : r.int(1, Math.min(5, 1 + Math.floor(level / 8)));
  return { w, h: ht, path: path.slice(0, path.length - holes) };
}

export const line: Puzzle = {
  id: 'line', name: 'One Line', icon: 'line', color: '#4fe3c1', rule: 'Fill every tile with one line. Swipe from the dot.',
  mount(level, host) {
    const data = makeLine(level);
    const open = new Set(data.path);
    let route = [data.path[0]!];
    let rewinds = 0;
    const cells: HTMLButtonElement[] = [];
    const grid = h('div', { class: 'grid line', style: `--w:${data.w}` });
    for (let i = 0; i < data.w * data.h; i++) {
      const cell = h('button', { type: 'button', class: open.has(i) ? 'cell' : 'cell void', 'data-testid': `c${i}`, 'data-i': i, 'aria-label': `tile ${i + 1}` });
      cells.push(cell);
      grid.append(cell);
    }
    const paint = () => cells.forEach((cell, i) => {
      const at = route.indexOf(i);
      cell.classList.toggle('on', at >= 0);
      cell.classList.toggle('head', at === route.length - 1);
      cell.dataset.to = '';
      const next = route[at + 1];
      if (at >= 0 && next !== undefined) cell.dataset.to = next === i + 1 ? 'r' : next === i - 1 ? 'l' : next === i + data.w ? 'd' : 'u';
    });
    let finished = false;
    const visit = (i: number) => {
      if (finished || !open.has(i)) return;
      const at = route.indexOf(i);
      if (at >= 0) {
        if (at < route.length - 1) {
          if (route.length - at > 2) rewinds++;
          route = route.slice(0, at + 1);
        }
      } else if (adjacent(data.w, i, route.at(-1)!)) {
        route.push(i);
        host.tone('draw');
      } else return;
      paint();
      if (route.length === open.size) {
        finished = true;
        host.win(stars(Math.floor(rewinds / 3)));
      }
    };
    const under = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.i;
    let down = false;
    grid.addEventListener('pointerdown', (e) => {
      down = true;
      grid.releasePointerCapture?.(e.pointerId);
      const i = under(e);
      if (i !== undefined) visit(Number(i));
    });
    grid.addEventListener('pointermove', (e) => {
      const i = down ? under(e) : undefined;
      if (i !== undefined) visit(Number(i));
    });
    const up = () => { down = false; };
    window.addEventListener('pointerup', up);
    grid.addEventListener('click', (e) => {
      const i = (e.target as HTMLElement).dataset.i;
      if (e.detail === 0 && i !== undefined) visit(Number(i)); // keyboard
    });
    host.el.append(grid);
    paint();
    return {
      solution: () => data.path.slice(1).map((c) => `c${c}`),
      hint: () => {
        let good = 0;
        while (good < route.length && route[good] === data.path[good]) good++;
        route = data.path.slice(0, Math.min(data.path.length - 1, good + 3));
        paint();
      },
      dispose: () => window.removeEventListener('pointerup', up),
    };
  },
};
