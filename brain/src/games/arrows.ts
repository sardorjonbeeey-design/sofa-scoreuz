import { h } from '../dom';
import { rng } from '../rng';
import { stars, type Puzzle } from './types';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const GLYPH = ['↑', '→', '↓', '←'];
export interface ArrowLevel { n: number; dirs: (number | null)[]; order: number[] }

export function clear(n: number, dirs: (number | null)[], i: number): boolean {
  const [dx, dy] = DIRS[dirs[i]!]!;
  for (let x = (i % n) + dx, y = Math.floor(i / n) + dy; x >= 0 && x < n && y >= 0 && y < n; x += dx, y += dy) if (dirs[y * n + x] !== null) return false;
  return true;
}

/** Built backwards: each new block can leave past the ones already placed. */
export function makeArrows(level: number): ArrowLevel {
  const r = rng(2000 + level);
  const n = level < 5 ? 4 : level < 14 ? 5 : level < 28 ? 6 : 7;
  const target = Math.round(n * n * Math.min(0.92, 0.62 + level * 0.009));
  const dirs: (number | null)[] = Array(n * n).fill(null);
  const added: number[] = [];
  for (let tries = 0; added.length < target && tries < 6000; tries++) {
    const i = r.int(0, n * n - 1);
    if (dirs[i] !== null) continue;
    // Prefer arrows with a long way out: they are the ones that get blocked later.
    const options = r.shuffle([0, 1, 2, 3]).filter((d) => ((dirs[i] = d), clear(n, dirs, i)));
    const reach = (d: number) => [n - 1, n - 1, n - 1, n - 1].map((_, k) => [Math.floor(i / n), n - 1 - (i % n), n - 1 - Math.floor(i / n), i % n][k]!)[d]!;
    options.sort((a, b) => reach(b) - reach(a));
    dirs[i] = options.length ? (r.next() < 0.7 ? options[0]! : r.pick(options)) : null;
    if (options.length) added.push(i);
  }
  return { n, dirs, order: added.reverse() };
}

export const arrows: Puzzle = {
  id: 'arrows', name: 'Arrow Escape', icon: '🡆', color: '#ffb547', rule: 'Tap a block only when its way out is clear.',
  mount(level, host) {
    const data = makeArrows(level);
    const dirs = data.dirs.slice();
    let mistakes = 0;
    const lives = h('p', { class: 'lives' });
    const grid = h('div', { class: 'grid arrows', style: `--w:${data.n}` });
    const cells = dirs.map((d, i) => {
      const cell = h('button', { type: 'button', class: d === null ? 'cell void' : 'cell', 'data-testid': `c${i}`, 'aria-label': d === null ? 'empty' : `block pointing ${['up', 'right', 'down', 'left'][d]}` }, d === null ? '' : GLYPH[d]!);
      cell.addEventListener('click', () => {
        const dir = dirs[i];
        if (dir === null || dir === undefined) return;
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
        dirs[i] = null;
        cell.style.setProperty('--dx', `${DIRS[dir]![0] * 400}px`);
        cell.style.setProperty('--dy', `${DIRS[dir]![1] * 400}px`);
        cell.classList.add('gone');
        host.tone('draw');
        if (dirs.every((x) => x === null)) host.win(stars(mistakes));
      });
      grid.append(cell);
      return cell;
    });
    const paintLives = () => { lives.textContent = '❤'.repeat(Math.max(0, 3 - mistakes)); };
    paintLives();
    host.el.append(lives, grid);
    return {
      solution: () => data.order.map((i) => `c${i}`),
      hint: () => {
        const i = dirs.findIndex((d, k) => d !== null && clear(data.n, dirs, k));
        cells[i]?.classList.add('hinted');
      },
    };
  },
};
