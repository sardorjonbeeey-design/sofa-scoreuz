import { h } from '../dom';
import { rng, type Rng } from '../rng';
import { stars, type Puzzle } from './types';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const GLYPH = ['↑', '→', '↓', '←'];
/** `turners` spin their four neighbours a quarter turn when they leave, so the order matters. */
export interface ArrowLevel { n: number; dirs: (number | null)[]; turners: number[]; order: number[] }
export type Blocks = (number | null)[];

export function clear(n: number, dirs: Blocks, i: number): boolean {
  const [dx, dy] = DIRS[dirs[i]!]!;
  for (let x = (i % n) + dx, y = Math.floor(i / n) + dy; x >= 0 && x < n && y >= 0 && y < n; x += dx, y += dy) if (dirs[y * n + x] !== null) return false;
  return true;
}

const around = (n: number, i: number) => [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((c) => c >= 0 && c < n * n);
const spin = (n: number, dirs: Blocks, i: number, by: number) => {
  for (const c of around(n, i)) if (dirs[c] !== null) dirs[c] = (dirs[c]! + by) % 4;
};

export function remove(n: number, dirs: Blocks, turners: number[], i: number): Blocks {
  const next = dirs.slice();
  next[i] = null;
  if (turners.includes(i)) spin(n, next, i, 1);
  return next;
}

/** Depth-first search for an order that empties the board; null if stuck or too long to find. */
export function solveArrows(n: number, dirs: Blocks, turners: number[], limit = 20000): number[] | null {
  const seen = new Set<string>();
  const path: number[] = [];
  let nodes = 0;
  const walk = (now: Blocks): boolean => {
    if (now.every((d) => d === null)) return true;
    const key = now.map((d) => d ?? '.').join('');
    if (seen.has(key) || ++nodes > limit) return false;
    seen.add(key);
    const free = now.flatMap((d, i) => (d !== null && clear(n, now, i) ? [i] : []));
    // Plain blocks that spin nothing are always safe to take first.
    free.sort((a, b) => Number(turners.includes(a)) - Number(turners.includes(b)));
    for (const i of free) {
      path.push(i);
      if (walk(remove(n, now, turners, i))) return true;
      path.pop();
    }
    return false;
  };
  return walk(dirs) ? path : null;
}

/** How often tapping any free block, without thinking, clears the board. */
export function luck(level: ArrowLevel, tries = 30): number {
  const r = rng(77);
  let wins = 0;
  for (let t = 0; t < tries; t++) {
    let now = level.dirs.slice();
    for (;;) {
      const free = now.flatMap((d, i) => (d !== null && clear(level.n, now, i) ? [i] : []));
      if (!free.length) break;
      now = remove(level.n, now, level.turners, r.pick(free));
    }
    if (now.every((d) => d === null)) wins++;
  }
  return wins / tries;
}

/** Built backwards, so the stored order always works. */
function build(r: Rng, level: number): ArrowLevel {
  const n = level < 5 ? 4 : level < 14 ? 5 : level < 28 ? 6 : 7;
  const target = Math.round(n * n * Math.min(0.9, 0.62 + level * 0.009));
  const wanted = level < 3 ? 0 : Math.min(12, 2 + Math.floor(level / 3));
  const dirs: Blocks = Array(n * n).fill(null);
  const added: number[] = [];
  const turners: number[] = [];
  for (let tries = 0; added.length < target && tries < 6000; tries++) {
    const i = r.int(0, n * n - 1);
    if (dirs[i] !== null) continue;
    const options = r.shuffle([0, 1, 2, 3]).filter((d) => ((dirs[i] = d), clear(n, dirs, i)));
    const reach = [Math.floor(i / n), n - 1 - (i % n), n - 1 - Math.floor(i / n), i % n];
    options.sort((a, b) => reach[b]! - reach[a]!);
    dirs[i] = null;
    if (!options.length) continue;
    const turner = turners.length < wanted && around(n, i).some((c) => dirs[c] !== null) && r.next() < 0.45;
    // Going backwards, neighbours turn the opposite way.
    if (turner) {
      spin(n, dirs, i, 3);
      turners.push(i);
    }
    dirs[i] = r.next() < 0.7 ? options[0]! : r.pick(options);
    added.push(i);
  }
  return { n, dirs, turners, order: added.reverse() };
}

const made = new Map<number, ArrowLevel>();
/** From several candidates, keep the one that punishes careless tapping most. */
export function makeArrows(level: number): ArrowLevel {
  let best = made.get(level);
  if (best) return best;
  let score = 2;
  for (let k = 0; k < (level < 5 ? 1 : 40) && score > 0.3; k++) {
    const candidate = build(rng(2000 + level + k * 101), level);
    const s = luck(candidate);
    if (s < score) [best, score] = [candidate, s];
  }
  made.set(level, best!);
  return best!;
}

export const arrows: Puzzle = {
  id: 'arrows', name: 'Arrow Escape', icon: 'arrow', color: '#ffb547', rule: 'Free every block. ⟳ blocks turn their neighbours as they leave!',
  mount(level, host) {
    const data = makeArrows(level);
    const turners = new Set(data.turners);
    let dirs = data.dirs.slice();
    const history: Blocks[] = [];
    let mistakes = 0;
    const lives = h('p', { class: 'lives' });
    const grid = h('div', { class: 'grid arrows', style: `--w:${data.n}` });
    const paintLives = () => { lives.textContent = '❤'.repeat(Math.max(0, 3 - mistakes)); };
    const stuck = () => !dirs.every((d) => d === null) && !dirs.some((d, i) => d !== null && clear(data.n, dirs, i));
    const paint = () => cells.forEach((cell, i) => {
      const d = dirs[i];
      const gone = d === null || d === undefined;
      cell.classList.toggle('gone', gone && data.dirs[i] !== null);
      cell.classList.toggle('turner', !gone && turners.has(i));
      if (!gone) cell.textContent = GLYPH[d]!;
      cell.setAttribute('aria-label', gone ? 'empty' : `${turners.has(i) ? 'turning ' : ''}block pointing ${['up', 'right', 'down', 'left'][d]}`);
    });
    const cells: HTMLButtonElement[] = data.dirs.map((d, i) => {
      const cell = h('button', { type: 'button', class: d === null ? 'cell void' : 'cell', 'data-testid': `c${i}` });
      cell.addEventListener('click', () => {
        const dir = dirs[i];
        if (dir === null || dir === undefined || mistakes >= 3) return;
        cell.classList.remove('hinted');
        if (!clear(data.n, dirs, i)) {
          mistakes++;
          cell.classList.remove('shake');
          void cell.offsetWidth;
          cell.classList.add('shake');
          host.tone('lose');
          paintLives();
          if (mistakes >= 3) host.lose('Blocked three times');
          return;
        }
        history.push(dirs);
        cell.style.setProperty('--dx', `${DIRS[dir]![0] * 400}px`);
        cell.style.setProperty('--dy', `${DIRS[dir]![1] * 400}px`);
        dirs = remove(data.n, dirs, data.turners, i);
        paint();
        host.tone('draw');
        if (dirs.every((x) => x === null)) host.win(stars(mistakes));
        else if (stuck()) undo.classList.add('hinted');
      });
      grid.append(cell);
      return cell;
    });
    const undo = h('button', { type: 'button', class: 'soft', 'data-testid': 'undo', onclick: () => {
      dirs = history.pop() ?? dirs;
      undo.classList.remove('hinted');
      paint();
    } }, '↶ Undo');
    paint();
    paintLives();
    host.el.append(lives, grid, undo);
    return {
      solution: () => data.order.map((i) => `c${i}`),
      hint: () => {
        const next = solveArrows(data.n, dirs, data.turners)?.[0];
        (next === undefined ? undo : cells[next]!).classList.add('hinted');
      },
    };
  },
};
