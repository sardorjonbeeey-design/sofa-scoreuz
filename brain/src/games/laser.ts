import { h } from '../dom';
import { rng, type Rng } from '../rng';
import { stars, type Puzzle } from './types';

/** Directions: 0 up, 1 right, 2 down, 3 left. Mirrors: 0 is "/", 1 is "\". */
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const BOUNCE = [[1, 0, 3, 2], [3, 2, 1, 0]] as const;
export interface LaserLevel { n: number; row: number; gem: number; mirrors: Record<number, number>; solution: Record<number, number>; walls: number[] }

export function trace(n: number, row: number, mirrors: Record<number, number>, walls: number[], gem: number): { cells: number[]; hit: boolean } {
  const cells: number[] = [];
  let x = 0, y = row, dir = 1;
  for (let k = 0; k < n * n * 4 && x >= 0 && x < n && y >= 0 && y < n; k++) {
    const i = y * n + x;
    if (walls.includes(i)) break;
    cells.push(i);
    if (i === gem) return { cells, hit: true };
    const m = mirrors[i];
    if (m !== undefined) dir = BOUNCE[m]![dir]!;
    x += STEP[dir]![0];
    y += STEP[dir]![1];
  }
  return { cells, hit: false };
}

function route(r: Rng, n: number, turns: number) {
  const used = new Set<number>();
  const solution: Record<number, number> = {};
  const row = r.int(0, n - 1);
  let x = 0, y = row, dir = 1;
  for (let t = 0; t <= turns; t++) {
    const room = [y, n - 1 - x, n - 1 - y, x][dir]!;
    const run = r.int(1, Math.max(1, Math.min(room, 3)));
    for (let s = 0; s < run; s++) {
      const i = y * n + x;
      if (used.has(i)) return null;
      used.add(i);
      const nx = x + STEP[dir]![0], ny = y + STEP[dir]![1];
      if (nx < 0 || nx >= n || ny < 0 || ny >= n) break;
      x = nx;
      y = ny;
    }
    const i = y * n + x;
    if (used.has(i)) return null;
    if (t === turns) return { row, gem: i, solution, used: used.add(i) };
    // Turn only towards free tiles, so most attempts finish.
    const sides = [(dir + 1) % 4, (dir + 3) % 4].filter((d) => {
      const nx = x + STEP[d]![0], ny = y + STEP[d]![1];
      return nx >= 0 && nx < n && ny >= 0 && ny < n && !used.has(ny * n + nx);
    });
    if (!sides.length) return null;
    const next = r.pick(sides);
    const nx = x + STEP[next]![0], ny = y + STEP[next]![1];
    solution[i] = BOUNCE[0]![dir] === next ? 0 : 1;
    used.add(i);
    x = nx;
    y = ny;
    dir = next;
  }
  return null;
}

export function makeLaser(level: number): LaserLevel {
  const r = rng(3000 + level);
  const n = level < 8 ? 5 : level < 22 ? 6 : 7;
  const turns = Math.min(n + 1, 2 + Math.floor(level / 5));
  for (;;) {
    const made = route(r, n, turns);
    if (!made) continue;
    const free = r.shuffle(Array.from({ length: n * n }, (_, i) => i).filter((i) => !made.used.has(i)));
    const decoys = free.splice(0, Math.min(free.length, 2 + Math.floor(level / 5)));
    const walls = free.splice(0, Math.min(free.length, Math.floor(level / 6)));
    const solution = { ...made.solution };
    for (const d of decoys) solution[d] = r.int(0, 1);
    const mirrors = Object.fromEntries(Object.entries(solution).map(([k, v]) => [k, r.next() < 0.6 ? 1 - v : v]));
    if (!trace(n, made.row, solution, walls, made.gem).hit || trace(n, made.row, mirrors, walls, made.gem).hit) continue;
    return { n, row: made.row, gem: made.gem, mirrors, solution, walls };
  }
}

export const laser: Puzzle = {
  id: 'laser', name: 'Mirror Beam', icon: 'beam', color: '#ff5d8f', rule: 'Turn the mirrors so the beam reaches the gem.',
  mount(level, host) {
    const data = makeLaser(level);
    const mirrors = { ...data.mirrors };
    let taps = 0;
    let done = false;
    const need = Object.keys(data.solution).filter((k) => data.solution[Number(k)] !== data.mirrors[Number(k)]).length;
    const grid = h('div', { class: 'grid laser', style: `--w:${data.n}` });
    const cells = Array.from({ length: data.n * data.n }, (_, i) => {
      const cell = h('button', { type: 'button', class: 'cell', 'data-testid': `c${i}`, 'aria-label': i === data.gem ? 'gem' : mirrors[i] !== undefined ? 'mirror' : 'empty' });
      cell.addEventListener('click', () => {
        if (done || mirrors[i] === undefined) return;
        mirrors[i] = 1 - mirrors[i]!;
        taps++;
        host.tone('draw');
        paint();
      });
      grid.append(cell);
      return cell;
    });
    const paint = () => {
      const beam = trace(data.n, data.row, mirrors, data.walls, data.gem);
      cells.forEach((cell, i) => {
        cell.className = `cell${beam.cells.includes(i) ? ' lit' : ''}${data.walls.includes(i) ? ' wall' : ''}${i === data.gem ? ' gem' : ''}${i === data.row * data.n ? ' source' : ''}`;
        cell.textContent = i === data.gem ? '💎' : mirrors[i] === undefined ? '' : mirrors[i] === 0 ? '╱' : '╲';
      });
      if (beam.hit && !done) {
        done = true;
        host.win(stars(taps > need * 3 ? 2 : taps > need * 1.8 ? 1 : 0));
      }
    };
    host.el.append(grid);
    paint();
    return {
      solution: () => Object.keys(data.solution).map(Number).filter((i) => data.solution[i] !== data.mirrors[i]).map((i) => `c${i}`),
      hint: () => {
        const i = Object.keys(data.solution).map(Number).find((k) => mirrors[k] !== data.solution[k]);
        if (i === undefined) return;
        mirrors[i] = data.solution[i]!;
        paint();
        cells[i]!.classList.add('hinted');
      },
    };
  },
};
