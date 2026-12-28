/** Interleaves walking levels with nut-rolling and shield levels, each proven winnable. */
import { readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import type { Level, Point, Rect } from '../src/levels';
import { extend, length, Sim } from '../src/sim';

let seed = 7_2027;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const int = (a: number, b: number) => Math.round(a + rnd() * (b - a));
const cliff = (x: number, y: number, w: number): Rect => [x, y, w, 640 - y];
const lava: Rect = [-40, 600, 440, 80];

const stepped = (path: Point[]): Point[] => path.flatMap((p, i) => {
  const a = path[i - 1];
  return a ? Array.from({ length: 6 }, (_, k) => [a[0] + ((p[0] - a[0]) * (k + 1)) / 6, a[1] + ((p[1] - a[1]) * (k + 1)) / 6] as Point) : [p];
});
function play(level: Level, path: Point[]) {
  const stroke: Point[] = [];
  for (const p of path) extend(level, stroke, p);
  const last = stroke.at(-1);
  if (!last || Math.hypot(last[0] - path.at(-1)![0], last[1] - path.at(-1)![1]) > 2 || length(stroke) > level.ink) return null;
  const sim = new Sim(level);
  if (!sim.release(stroke)) return null;
  const trail: Point[] = [];
  while (sim.state === 'run') {
    sim.step();
    if (sim.ball && sim.ticks % 3 === 0) trail.push([Math.round(sim.ball.position.x), Math.round(sim.ball.position.y)]);
  }
  return sim.state === 'won' && sim.collected === (level.gems?.length ?? 0) ? { trail } : null;
}
const whole = (p: Point[]) => p.map(([x, y]) => [Math.round(x), Math.round(y)] as Point);
const floor = (p: Point[]) => p.map(([x, y]) => [Math.floor(x), Math.floor(y)] as Point);
const both = (level: Level, path: Point[]) => (play(level, stepped(path)) && play(level, whole(stepped(path))) && play(level, floor(stepped(path))) ? play(level, path) : null);
const jitter = (p: Point[], a: number) => p.map(([x, y]) => [x + int(-a, a), y + int(-a, a)] as Point);
const robust = (level: Level, path: Point[], n: number) => {
  let k = 0;
  for (let i = 0; i < n; i++) if (play(level, jitter(path, 3))) k++;
  return k / n;
};
const emptyLoses = (level: Level) => {
  const sim = new Sim(level);
  const corner: Point[] = level.hero[0] < 180 ? [[340, 40], [356, 40]] : [[4, 40], [20, 40]];
  sim.release(corner);
  return sim.run() === 'lost';
};

/* ---------- roll the nut ---------- */
const roll = (stage: number): Level => {
  const flip = rnd() < 0.5;
  const by = int(400, 470);
  const bx = int(278, 296);
  const ball: Point = [int(40, 110), int(130, 230)];
  const ground: Rect[] = [cliff(bx - 40, by + 14, 440 - bx)];
  if (stage >= 1) ground.push([int(150, 200), int(300, 380), 24, int(60, 130)]);
  if (stage >= 2) ground.push([ball[0] - 40, ball[1] + int(90, 130), int(70, 100), 16]);
  const level: Level = { kind: 'roll', ink: 460, hero: [bx + 32, by], goal: [bx, by], basket: [bx, by], ball, ground, solution: [], ...(stage >= 3 ? { spikes: [[int(60, 140), 560, 90, 14]] as Rect[] } : {}), lava: [lava] };
  if (!flip) return level;
  const p = ([x, y]: Point): Point => [360 - x, y];
  const r = ([x, y, w, h]: Rect): Rect => [360 - x - w, y, w, h];
  return { ...level, hero: p(level.hero), goal: p(level.goal), basket: p(level.basket!), ball: p(ball), ground: ground.map(r), spikes: level.spikes?.map(r) };
};
const ramp = (level: Level): Point[] => {
  const [x, y] = level.ball!;
  const [bx, by] = level.basket!;
  const d = Math.sign(bx - x);
  const a: Point = [x - d * int(8, 45), y + int(14, 90)];
  const b: Point = [bx - d * int(14, 80), by - int(-6, 90)];
  const mids = Array.from({ length: int(0, 2) }, () => [int(a[0], b[0]), int(a[1] - 20, b[1] + 20)] as Point).sort((p, q) => (p[0] - q[0]) * d);
  return [a, ...mids, b];
};
/** Two gems on the nut's winning path. */
function gems(level: Level, trail: Point[]): Point[] | null {
  const ok = trail.filter(([x, y]) => Math.hypot(x - level.ball![0], y - level.ball![1]) > 60 && Math.hypot(x - level.basket![0], y - level.basket![1]) > 50);
  if (ok.length < 6) return null;
  return [ok[Math.floor(ok.length * 0.2)]!, ok[Math.floor(ok.length * 0.75)]!];
}

/* ---------- shield Pip ---------- */
const shield = (stage: number): Level => {
  const gy = int(420, 480);
  const x = int(120, 240);
  const narrow = stage % 3 === 2;
  const ground = [narrow ? cliff(x - 55, gy, 110) : cliff(-20, gy, 400)];
  const bees: Point[] = [];
  const rocks: [number, number, number, number][] = [];
  const type = stage % 4;
  if (type !== 1) for (let i = 0; i < 2 + Math.min(3, stage >> 2); i++) bees.push(rnd() < 0.5 ? [int(16, 70), int(150, gy - 60)] : [int(290, 344), int(150, gy - 60)]);
  if (type === 1 || type === 3) for (let i = 0; i < 1 + Math.min(2, stage >> 3); i++) rocks.push([x + int(-26, 26), 60 + i * 55, int(16, 24), 0]);
  return { kind: 'shield', ink: 320, hero: [x, gy - 14], goal: [x, gy - 14], ground, solution: [], ...(bees.length ? { bees } : {}), ...(rocks.length ? { rocks } : {}), ...(narrow ? { lava: [lava] } : {}) };
};
const dome = (level: Level): Point[] => {
  const [x] = level.hero;
  const gy = level.hero[1] + 14;
  const l = int(26, 62), r = int(26, 62), h = int(46, 86);
  return [[x - l, gy - 5], [x - int(18, l), gy - h], [x + int(-6, 6), gy - h - int(0, 16)], [x + int(18, r), gy - h], [x + r, gy - 5]];
};

function make(kind: 'roll' | 'shield', stage: number): Level {
  for (let n = 0; n < 3000; n++) {
    const level = kind === 'roll' ? roll(Math.min(3, stage >> 2)) : shield(stage);
    if (!emptyLoses(level)) continue;
    for (let i = 0; i < 120; i++) {
      let path = kind === 'roll' ? ramp(level) : dome(level);
      const run = both(level, path);
      if (!run) continue;
      let done = level;
      if (kind === 'roll') {
        const two = gems(level, run.trail);
        if (!two) continue;
        done = { ...level, gems: two };
        if (!both(done, path)) continue;
      }
      if (robust(done, path, 40) < 0.95) continue;
      console.log(kind, stage, n);
      return { ...done, solution: path };
    }
  }
  throw new Error(`no ${kind} level for stage ${stage}`);
}

it('mix', () => {
  const walk = (JSON.parse(readFileSync(new URL('./walk.data.json', import.meta.url), 'utf8')) as Level[]).filter((l) => l.gems && both(l, l.solution));
  // Easy bridges first, then one of each new thing early, then the rest.
  const picked: Level[] = [walk[0]!, walk[1]!, walk[2]!];
  for (const key of ['nails', 'pal', 'spikes', 'rocks', 'blobs', 'springs', 'fans', 'pal', 'blobs'] as const) {
    const next = walk.find((l) => l[key] && !picked.includes(l));
    if (next) picked.push(next);
  }
  for (let i = walk.length - 1; picked.length < 20; i -= 2) {
    const l = walk[(i + walk.length) % walk.length]!;
    if (!picked.includes(l)) picked.push(l);
  }
  const levels = picked.flatMap((w, i) => [w, make('roll', i), make('shield', i)]);
  writeFileSync(new URL('../src/levels.data.json', import.meta.url), // Ink is tight enough that a scribble over everything no longer works.
  JSON.stringify(levels.map((l) => ({ ...l, ink: Math.ceil(length(l.solution) * 1.35) }))));
}, 3_000_000);
