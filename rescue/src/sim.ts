/** Fixed-step physics for one attempt. No DOM, so tests can play every level. */
import Matter from 'matter-js';
import type { Level, Point, Rect } from './levels';

const { Bodies, Body, Composite, Engine, Query } = Matter;
export const STEP = 1000 / 60;
export const HERO_R = 14;
export const LINE_W = 9;
const WALK = 1.5;
const WALK_AFTER = 48;

export type State = 'draw' | 'run' | 'won' | 'lost';
export type Cause = 'lava' | 'spikes' | 'fall' | 'rock' | 'stuck' | null;

export const solids = (l: Level): Rect[] => l.ground;
const inRect = (p: Point, r: Rect, pad = 0) => p[0] >= r[0] - pad && p[0] <= r[0] + r[2] + pad && p[1] >= r[1] - pad && p[1] <= r[1] + r[3] + pad;
export const length = (points: Point[]): number => points.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) : 0), 0);

/** May the pen be here? Not inside rock, spikes or the hero. */
export function free(level: Level, p: Point): boolean {
  if (p[0] < 0 || p[0] > 360 || p[1] < 0 || p[1] > 640) return false;
  if (Math.hypot(p[0] - level.hero[0], p[1] - level.hero[1]) < HERO_R + 4) return false;
  return ![...level.ground, ...(level.spikes ?? [])].some((r) => inRect(p, r, 2));
}

/** Extend a stroke towards `to`, stopping at walls and when the ink runs out. */
export function extend(level: Level, stroke: Point[], to: Point): void {
  const from = stroke[stroke.length - 1];
  if (!from) {
    if (free(level, to)) stroke.push(to);
    return;
  }
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (dist < 1) return;
  let left = level.ink - length(stroke);
  let last = from;
  const steps = Math.ceil(dist / 4);
  for (let i = 1; i <= steps; i++) {
    const p: Point = [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps];
    const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
    if (d > left || !free(level, p)) break;
    left -= d;
    last = p;
  }
  if (last !== from) stroke.push(last);
}

/** Resample every `gap` units along the path, so the physics does not depend on how fast the finger moved. */
export function simplify(points: Point[], gap = 14): Point[] {
  if (points.length < 2) return points.slice();
  const out: Point[] = [points[0]!];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let at = gap - carry;
    for (; at <= d; at += gap) out.push([a[0] + ((b[0] - a[0]) * at) / d, a[1] + ((b[1] - a[1]) * at) / d]);
    carry = d - (at - gap);
  }
  const end = points[points.length - 1]!;
  const last = out[out.length - 1]!;
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 3) out.push(end);
  return out;
}

export class Sim {
  readonly engine = Engine.create();
  state: State = 'draw';
  cause: Cause = null;
  ticks = 0;
  readonly hero: Matter.Body;
  readonly rocks: Matter.Body[];
  line: Matter.Body | null = null;
  fixed = false;
  private best = Infinity;
  private bestAt = 0;

  constructor(readonly level: Level) {
    this.engine.positionIterations = 10;
    this.hero = Bodies.circle(level.hero[0], level.hero[1], HERO_R, { friction: 0, frictionStatic: 0, frictionAir: 0.005, density: 0.001 });
    Body.setInertia(this.hero, Infinity);
    this.rocks = (level.rocks ?? []).map(([x, y, r]) => Bodies.circle(x, y, r, { density: 0.004, friction: 0.2 }));
    Composite.add(this.engine.world, level.ground.map(([x, y, w, h]) => Bodies.rectangle(x + w / 2, y + h / 2, w, h, { isStatic: true })));
  }

  /** Turn the stroke into a body and start the run. */
  release(stroke: Point[]): boolean {
    if (this.state !== 'draw') return false;
    const points = simplify(stroke);
    if (length(points) < 12) return false;
    const parts = points.slice(1).map((b, i) => {
      const a = points[i]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return Bodies.rectangle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len + LINE_W * 0.6, LINE_W, { angle: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    });
    this.line = parts.length === 1 ? parts[0]! : Body.create({ parts });
    this.line.friction = 0.6;
    Body.setDensity(this.line, 0.004);
    this.fixed = (this.level.nails ?? []).some((n) => stroke.some((p) => Math.hypot(p[0] - n[0], p[1] - n[1]) < 16));
    if (this.fixed) Body.setStatic(this.line, true);
    this.state = 'run';
    Composite.add(this.engine.world, [this.line, this.hero, ...this.rocks]);
    this.rocks.forEach((r, i) => Body.setVelocity(r, { x: this.level.rocks![i]![3], y: 0 }));
    return true;
  }

  step(): void {
    if (this.state !== 'run') return;
    this.ticks++;
    const h = this.hero;
    const [gx, gy] = this.level.goal;
    if (this.ticks > WALK_AFTER) Body.setVelocity(h, { x: WALK * Math.sign(gx - this.level.hero[0]), y: h.velocity.y });
    else Body.setVelocity(h, { x: 0, y: h.velocity.y });
    Engine.update(this.engine, STEP);
    const { x, y } = h.position;
    if (Math.hypot(x - gx, y - gy) < HERO_R + 14) return this.end('won', null);
    if (y > 680 || x < -40 || x > 400) return this.end('lost', 'fall');
    const hit = (r: Rect) => inRect([x, y], r, HERO_R - 5);
    if (this.level.lava?.some(hit)) return this.end('lost', 'lava');
    if (this.level.spikes?.some(hit)) return this.end('lost', 'spikes');
    if (Query.collides(h, this.rocks).length) return this.end('lost', 'rock');
    const d = Math.abs(gx - x);
    if (d < this.best - 2) {
      this.best = d;
      this.bestAt = this.ticks;
    }
    if (this.ticks > WALK_AFTER + 30 && this.ticks - this.bestAt > 150) this.end('lost', 'stuck');
    else if (this.ticks > 1200) this.end('lost', 'stuck');
  }

  private end(state: State, cause: Cause): void {
    this.state = state;
    this.cause = cause;
  }

  run(): State {
    while (this.state === 'run') this.step();
    return this.state;
  }
}

export function starsFor(level: Level, used: number): number {
  const best = length(level.solution);
  return used <= best * 1.12 ? 3 : used <= best * 1.4 ? 2 : 1;
}
