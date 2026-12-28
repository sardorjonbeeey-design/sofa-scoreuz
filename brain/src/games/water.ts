import { h } from '../dom';
import { rng } from '../rng';
import { stars, type Puzzle } from './types';

export const CAP = 4;
export type Tubes = number[][];
export type Move = [number, number];
const COLORS = ['#ff5d5d', '#4aa8ff', '#ffd23f', '#4fe08a', '#c07bff', '#ff9a3d', '#35d6d6', '#ff77c8'];

export function pour(tubes: Tubes, a: number, b: number): Tubes | null {
  const from = tubes[a]!, to = tubes[b]!;
  const top = from.at(-1);
  if (a === b || top === undefined || to.length >= CAP || (to.length && to.at(-1) !== top)) return null;
  const next = tubes.map((t) => t.slice());
  while (next[a]!.at(-1) === top && next[b]!.length < CAP) next[b]!.push(next[a]!.pop()!);
  return next;
}
export const solved = (tubes: Tubes): boolean => tubes.every((t) => !t.length || (t.length === CAP && t.every((c) => c === t[0])));

export function solve(start: Tubes, limit = 60000): Move[] | null {
  const seen = new Set<string>();
  const path: Move[] = [];
  let nodes = 0;
  const walk = (tubes: Tubes): boolean => {
    if (solved(tubes)) return true;
    const key = tubes.map((t) => t.join('')).sort().join('|');
    if (seen.has(key) || ++nodes > limit) return false;
    seen.add(key);
    const moves: [number, Move, Tubes][] = [];
    for (let a = 0; a < tubes.length; a++) {
      const from = tubes[a]!;
      if (!from.length || (from.length === CAP && from.every((c) => c === from[0]))) continue;
      let usedEmpty = false;
      for (let b = 0; b < tubes.length; b++) {
        const next = pour(tubes, a, b);
        if (!next) continue;
        const to = tubes[b]!;
        if (!to.length) {
          if (usedEmpty || from.every((c) => c === from[0])) continue;
          usedEmpty = true;
        }
        // Stacking onto the same colour first finds answers much sooner.
        moves.push([to.length ? to.length + 1 : 0, [a, b], next]);
      }
    }
    for (const [, move, next] of moves.sort((x, y) => y[0] - x[0])) {
      path.push(move);
      if (walk(next)) return true;
      path.pop();
    }
    return false;
  };
  return walk(start) ? path : null;
}

export function makeWater(level: number): { tubes: Tubes; moves: Move[] } {
  const r = rng(4000 + level);
  const colors = Math.min(8, 3 + Math.floor(level / 5));
  for (;;) {
    const all = r.shuffle(Array.from({ length: colors * CAP }, (_, i) => i % colors));
    const tubes: Tubes = [...Array.from({ length: colors }, (_, k) => all.slice(k * CAP, k * CAP + CAP)), [], []];
    if (tubes.some((t) => t.length === CAP && t.every((c) => c === t[0]))) continue;
    const moves = solve(tubes);
    if (moves) return { tubes, moves };
  }
}

export const water: Puzzle = {
  id: 'water', name: 'Colour Sort', icon: 'tube', color: '#5aa9ff', rule: 'Tap a tube, then another, until each holds one colour.',
  mount(level, host) {
    const data = makeWater(level);
    let tubes = data.tubes;
    const history: Tubes[] = [];
    let picked: number | null = null;
    let moves = 0;
    let done = false;
    const rack = h('div', { class: 'rack' });
    const nodes = tubes.map((_, i) => {
      const tube = h('button', { type: 'button', class: 'tube', 'data-testid': `t${i}`, 'aria-label': `tube ${i + 1}` });
      tube.addEventListener('click', () => {
        if (done) return;
        if (picked === null) picked = tubes[i]!.length ? i : null;
        else {
          const next = pour(tubes, picked, i);
          if (next) {
            history.push(tubes);
            tubes = next;
            moves++;
            host.tone('draw');
          }
          picked = next || picked === i ? null : tubes[i]!.length ? i : null;
        }
        paint();
        if (solved(tubes)) {
          done = true;
          host.win(stars(moves > data.moves.length * 1.5 ? 2 : moves > data.moves.length * 1.15 ? 1 : 0));
        }
      });
      rack.append(tube);
      return tube;
    });
    const paint = () => nodes.forEach((node, i) => {
      node.classList.toggle('picked', picked === i);
      node.replaceChildren(...tubes[i]!.map((c) => h('span', { style: `background:${COLORS[c]}` })));
    });
    const undo = h('button', { type: 'button', class: 'soft', 'data-testid': 'undo', onclick: () => {
      tubes = history.pop() ?? tubes;
      picked = null;
      paint();
    } }, '↶ Undo');
    host.el.append(rack, undo);
    paint();
    return {
      solution: () => data.moves.flatMap(([a, b]) => [`t${a}`, `t${b}`]),
      hint: () => {
        const move = solve(tubes)?.[0];
        if (!move) {
          undo.classList.add('hinted');
          return;
        }
        nodes.forEach((n, i) => n.classList.toggle('hinted', move.includes(i)));
        setTimeout(() => nodes.forEach((n) => n.classList.remove('hinted')), 2500);
      },
    };
  },
};
