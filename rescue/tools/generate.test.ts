/** Builds levels 21-60 and the gems for every level, keeping only layouts a search can actually beat. */
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { BASE as ALL, type Level, type Point, type Rect } from '../src/levels';
import { extend, length, Sim } from '../src/sim';

let seed = 20261227;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const int = (a: number, b: number) => Math.round(a + rnd() * (b - a));
const lava: Rect = [-40, 600, 440, 80];
const cliff = (x: number, y: number, w: number): Rect => [x, y, w, 640 - y];

interface Run { stroke: Point[]; paths: Point[][] }
/** The same stroke as a finger reports it: in several small moves. */
const stepped = (path: Point[]): Point[] => path.flatMap((p, i) => {
  const a = path[i - 1];
  return a ? Array.from({ length: 6 }, (_, k) => [a[0] + ((p[0] - a[0]) * (k + 1)) / 6, a[1] + ((p[1] - a[1]) * (k + 1)) / 6] as Point) : [p];
});
function attempt(level: Level, path: Point[]): Run | null {
  return play(level, stepped(path)) && play(level, path);
}
function play(level: Level, path: Point[]): Run | null {
  const stroke: Point[] = [];
  for (const p of path) extend(level, stroke, p);
  const last = stroke.at(-1);
  if (!last || Math.hypot(last[0] - path.at(-1)![0], last[1] - path.at(-1)![1]) > 2 || length(stroke) > level.ink) return null;
  const sim = new Sim(level);
  if (!sim.release(stroke)) return null;
  const paths: Point[][] = sim.walkers.map(() => []);
  while (sim.state === 'run') {
    sim.step();
    if (sim.ticks % 4 === 0) sim.walkers.forEach((w, i) => !w.done && paths[i]!.push([Math.round(w.body.position.x), Math.round(w.body.position.y)]));
  }
  if (sim.state !== 'won' || sim.collected !== (level.gems?.length ?? 0)) return null;
  return { stroke, paths };
}
const jitter = (p: Point[], a: number) => p.map(([x, y]) => [x + int(-a, a), y + int(-a, a)] as Point);
const robust = (level: Level, path: Point[], n = 10) => {
  let k = 0;
  for (let i = 0; i < n; i++) if (attempt(level, jitter(path, 3))) k++;
  return k / n;
};

/** Two gems on the winning walk, well away from start, flag and each other. */
function gemsFor(level: Level, run: Run): Point[] | null {
  const pts = run.paths.flat().filter(([x, y]) =>
    [level.hero, level.goal, ...(level.pal ? [level.pal] : [])].every((q) => Math.hypot(x - q[0], y - q[1]) > 50) && x > 20 && x < 340 && y > 110);
  if (pts.length < 2) return null;
  // Prefer the highest and the lowest points: they shape the line the player must draw.
  const sorted = pts.slice().sort((a, b) => a[1] - b[1]);
  const first = sorted[0]!;
  const second = sorted.slice().reverse().find((p) => Math.hypot(p[0] - first[0], p[1] - first[1]) > 60) ?? pts.find((p) => Math.abs(p[0] - first[0]) > 70);
  return second ? [first, second] : null;
}

/** Candidate strokes: from the left ledge to the right one through one to three free points. */
function candidate(level: Level): Point[] {
  const tops = level.ground.map(([x, y, w]) => ({ x, y, w }));
  const left = tops.reduce((a, b) => (b.x < a.x ? b : a));
  const right = tops.reduce((a, b) => (b.x + b.w > a.x + a.w ? b : a));
  const nails = level.nails ?? [];
  if (level.blobs) {
    const [nx, ny] = nails[0]!;
    return [[nx - int(30, 90), left.y - int(4, 8)], [nx - int(5, 25), ny + int(0, 8)], [nx, ny], [nx + int(5, 30), ny + int(0, 8)], [nx + int(30, 90), left.y - int(4, 8)]];
  }
  if (level.fans) {
    const [nx, ny] = nails[0]!;
    return [[left.x + left.w - int(6, 30), left.y - int(5, 9)], [nx, ny], [int(nx + 10, 200), ny + int(-50, 30)]];
  }
  const solid = left === right;
  const a: Point = solid ? [int(60, 180), int(left.y - 90, left.y - 5)] : [int(left.x + left.w - 40, left.x + left.w - 4), left.y - int(5, 9)];
  const b: Point = solid ? [int(a[0] + 40, 320), int(left.y - 90, left.y - 5)] : [int(right.x + 4, right.x + 40), right.y - int(5, 9)];
  const lo = Math.min(a[1], b[1]) - 110;
  const hi = Math.max(a[1], b[1]) + 50;
  const k = int(0, 3);
  const mids = Array.from({ length: k }, () => [int(a[0], b[0]), int(lo, hi)] as Point).sort((p, q) => p[0] - q[0]);
  if (nails.length && rnd() < 0.8) mids.push(...nails);
  mids.sort((p, q) => p[0] - q[0]);
  return [a, ...mids, b];
}

const TEMPLATES: Record<string, () => Level> = {
  gems: () => {
    const l = int(380, 440), r = int(360, 460), w = int(80, 120);
    return { ink: 420, hero: [36, l - 14], goal: [326, r - 14], ground: [cliff(-20, l, w + 20), cliff(360 - w, r, w + 20)], lava: [lava], solution: [] };
  },
  pillar: () => {
    const l = int(380, 440), m = l + int(-60, 40);
    return { ink: 440, hero: [34, l - 14], goal: [328, l - 14], ground: [cliff(-20, l, 90), cliff(int(150, 180), m, 36), cliff(290, l, 90)], lava: [lava], solution: [] };
  },
  spikes: () => {
    const l = int(420, 470), a = int(105, 150), w = int(40, 90);
    return { ink: 340, hero: [36, l - 14], goal: [326, l - 14], ground: [cliff(-20, l, 400)], spikes: [[a, l - 14, w, 14]], solution: [] };
  },
  pal: () => {
    const y = int(400, 450), mid = y + int(-30, 30);
    return { ink: 440, hero: [30, y - 14], pal: [330, y - 14], goal: [180, mid - 14], ground: [cliff(-20, y, 100), cliff(150, mid, 60), cliff(290, y, 90)], lava: [lava], solution: [] };
  },
  spring: () => {
    const l = 460, top = int(330, 370);
    return { ink: 300, hero: [30, l - 14], goal: [330, top - 14], ground: [cliff(-20, l, 260), cliff(250, top, 130)], spikes: [[int(100, 130), l - 14, int(40, 60), 14]], springs: [[216, l - 10, 30, 10]], solution: [] };
  },
  fan: () => {
    const l = int(400, 450), r = l + int(-80, 0);
    return { ink: int(190, 230), hero: [30, l - 14], goal: [330, r - 14], ground: [cliff(-20, l, 90), cliff(300, r, 80)], lava: [lava], fans: [[int(150, 180), r - 90, 70, 300]], nails: [[int(118, 140), l + int(-6, 14)]], solution: [] };
  },
  blob: () => {
    const l = int(420, 470);
    return { ink: 360, hero: [34, l - 14], goal: [328, l - 14], ground: [cliff(-20, l, 400)], blobs: [[int(215, 255), l - 12, -1]], nails: [[int(140, 175), l - int(36, 52)]], solution: [] };
  },
  nails: () => {
    const l = int(340, 420), r = int(300, 440);
    return { ink: 460, hero: [32, l - 14], goal: [328, r - 14], ground: [cliff(-20, l, 80), cliff(300, r, 80)], lava: [lava], nails: [[int(150, 210), int(Math.min(l, r), Math.max(l, r))]], solution: [] };
  },
  rocks: () => {
    const l = int(420, 460), x = int(150, 210);
    return { ink: 380, hero: [36, l - 14], goal: [326, l - 14], ground: [cliff(-20, l, 400)], nails: [[x, int(280, 320)]], rocks: [[x, 80, int(18, 26), 0], [x + int(40, 70), 30, 16, 0]], solution: [] };
  },
};

function solve(make: () => Level, tries: number): { level: Level; path: Point[]; run: Run } | null {
  const level = make();
  for (let i = 0; i < tries; i++) {
    const path = candidate(level);
    const run = attempt(level, path);
    if (run && robust(level, path) >= 0.8) return { level, path, run };
  }
  return null;
}

/** Add gems, then find a sturdy stroke that collects both. */
function finish(level: Level, path: Point[], run: Run): Level | null {
  const gems = gemsFor(level, run);
  if (!gems) return null;
  const withGems = { ...level, gems };
  let best = path, score = attempt(withGems, path) ? robust(withGems, path, 16) : 0;
  for (let i = 0; i < 300 && score < 0.9; i++) {
    const c = jitter(path, 2 + (i % 5) * 3);
    if (!attempt(withGems, c)) continue;
    const s = robust(withGems, c, 12);
    if (s > score) [best, score] = [c, s];
  }
  return score >= 0.8 ? { ...withGems, solution: best } : null;
}

const scribbleLoses = (level: Level) => {
  const sim = new Sim(level);
  sim.release([[340, 40], [356, 40]]);
  return sim.run() === 'lost';
};

it('generate', () => {
  const base = ALL.slice(0, 20);
  const first = base.map((level, i) => {
    const run = attempt({ ...level, gems: undefined }, level.solution);
    const done = run && finish({ ...level, gems: undefined }, level.solution, run);
    if (!done) console.log('no gems for', i + 1);
    return done ?? level;
  });
  const order = ['gems', 'spikes', 'pal', 'pillar', 'spring', 'blob', 'fan', 'nails', 'pal', 'rocks'];
  const extra: Level[] = [];
  for (let n = 0; extra.length < 40 && n < 900; n++) {
    const kind = order[n % order.length]!;
    const found = solve(TEMPLATES[kind]!, 260);
    if (!found || !scribbleLoses(found.level)) continue;
    const level = finish(found.level, found.path, found.run);
    if (!level) continue;
    extra.push(level);
    console.log('level', 20 + extra.length, kind);
  }
  writeFileSync(new URL('../src/levels.data.json', import.meta.url), JSON.stringify([...first, ...extra]));
}, 3_000_000);
