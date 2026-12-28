import { h } from '../dom';
import { rng } from '../rng';
import { stars, type Puzzle } from './types';

export const SIZE = 30;
export function makeMemory(level: number): { cells: number[]; showMs: number } {
  const r = rng(5000 + level);
  const count = Math.min(12, 4 + Math.floor(level / 4));
  return { cells: r.shuffle(Array.from({ length: SIZE }, (_, i) => i)).slice(0, count), showMs: 700 + count * 330 - (level % 4) * 120 };
}

export const memory: Puzzle = {
  id: 'memory', name: 'Flash Memory', icon: 'memory', color: '#b88cff', rule: 'Memorise the numbers, then tap them in order.',
  mount(level, host) {
    const data = makeMemory(level);
    let at = 0;
    let mistakes = 0;
    let hidden = false;
    const info = h('p', { class: 'lives' });
    const grid = h('div', { class: 'grid memory', style: '--w:5' });
    const cells = Array.from({ length: SIZE }, (_, i) => {
      const n = data.cells.indexOf(i);
      const cell = h('button', { type: 'button', class: n < 0 ? 'cell void' : 'cell', 'data-testid': `c${i}`, 'aria-label': n < 0 ? 'empty' : 'hidden number' });
      cell.addEventListener('click', () => {
        if (n < 0 || n < at || at >= data.cells.length || mistakes >= 3) return;
        hide();
        if (n !== at) {
          mistakes++;
          host.tone('lose');
          paint();
          if (mistakes >= 3) host.lose('Three wrong taps');
          return;
        }
        at++;
        host.tone('draw');
        cell.textContent = String(n + 1);
        cell.classList.add('found');
        if (at === data.cells.length) host.win(stars(mistakes));
      });
      grid.append(cell);
      return cell;
    });
    const paint = () => { info.textContent = '❤'.repeat(Math.max(0, 3 - mistakes)); };
    const show = () => data.cells.forEach((i, n) => { if (n >= at) cells[i]!.textContent = String(n + 1); });
    const hide = () => {
      if (hidden) return;
      hidden = true;
      clearTimeout(timer);
      data.cells.forEach((i, n) => { if (n >= at) cells[i]!.textContent = ''; });
    };
    show();
    let timer = setTimeout(hide, data.showMs);
    paint();
    host.el.append(info, grid);
    return {
      solution: () => data.cells.map((i) => `c${i}`),
      hint: () => {
        hidden = false;
        show();
        clearTimeout(timer);
        timer = setTimeout(hide, data.showMs / 2);
      },
      dispose: () => clearTimeout(timer),
    };
  },
};
