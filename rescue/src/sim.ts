/** Fixed-step physics for one attempt. No DOM, so tests can play every level. */
import Matter from 'matter-js';
import type { Level, Point, Rect } from './levels';

const { Bodies, Body, Composite, Engine, Query } = Matter;
export const STEP = 1000 / 60;
export const HERO_R = 14;
export const LINE_W = 6;
export const BALL_R = 11;
export const BEE_R = 7;
export const SHIELD_TICKS = 330;
const WALK = 1.5;
const WALK_AFTER = 48;
export const BLOB_R = 12;
const SPRING_V = 8.5;

export type State = 'draw' | 'run' | 'won' | 'lost';
export type Cause = 'lava' | 'spikes' | 'fall' | 'rock' | 'blob' | 'bee' | 'stuck' | null;

export const solids = (l: Level): Rect[] => l.ground;
const inRect = (p: Point, r: Rect, pad = 0) => p[0] >= r[0] - pad && p[0] <= r[0] + r[2] + pad && p[1] >= r[1] - pad && p[1] <= r[1] + r[3] + pad;
export const length = (points: Point[]): number => points.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) : 0), 0);

/** May the pen be here? Not inside rock, spikes or the hero. */
export function free(level: Level, p: Point): boolean {
  if (p[0] < 0 || p[0] > 360 || p[1] < 0 || p[1] > 640) return false;
  if (Math.hypot(p[0] - level.hero[0], p[1] - level.hero[1]) < HERO_R + 4) return false;
  if (level.pal && Math.hypot(p[0] - level.pal[0], p[1] - level.pal[1]) < HERO_R + 4) return false;
  if (level.ball && Math.hypot(p[0] - level.ball[0], p[1] - level.ball[1]) < BALL_R + 4) return false;
  if (level.basket && Math.hypot(p[0] - level.basket[0], p[1] - level.basket[1]) < 20) return false;
  return ![...level.ground, ...(level.spikes ?? []), ...(level.springs ?? [])].some((r) => inRect(p, r, 2));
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

export interface Walker { body: Matter.Body; dir: number; done: boolean; best: number; bestAt: number }
export interface Blob { body: Matter.Body; dir: number; last: number; still: number; gone: boolean }

export class Sim {
  readonly engine = Engine.create();
  state: State = 'draw';
  cause: Cause = null;
  ticks = 0;
  readonly walkers: Walker[];
  readonly blobs: Blob[];
  readonly rocks: Matter.Body[];
  readonly got: boolean[];
  line: Matter.Body | null = null;
  ball: Matter.Body | null = null;
  bees: Matter.Body[] = [];
  private still = 0;
  fixed = false;

  constructor(readonly level: Level) {
    this.engine.positionIterations = 10;
    const walker = ([x, y]: Point): Walker => {
      // Friends pass through each other.
      const body = Bodies.circle(x, y, HERO_R, { friction: 0, frictionStatic: 0, frictionAir: 0.005, density: 0.001, collisionFilter: { group: -1 } });
      Body.setInertia(body, Infinity);
      return { body, dir: Math.sign(level.goal[0] - x) || 1, done: false, best: Infinity, bestAt: 0 };
    };
    this.walkers = [walker(level.hero), ...(level.pal ? [walker(level.pal)] : [])];
    this.blobs = (level.blobs ?? []).map(([x, y, dir]) => {
      const body = Bodies.circle(x, y, BLOB_R, { friction: 0, frictionStatic: 0, density: 0.002 });
      Body.setInertia(body, Infinity);
      return { body, dir, last: x, still: 0, gone: false };
    });
    this.rocks = (level.rocks ?? []).map(([x, y, r]) => Bodies.circle(x, y, r, { density: 0.004, friction: 0.2 }));
    this.got = (level.gems ?? []).map(() => false);
    if (level.ball) this.ball = Bodies.circle(level.ball[0], level.ball[1], BALL_R, { restitution: 0.15, friction: 0.02, frictionAir: 0.004, density: 0.002 });
    this.bees = (level.bees ?? []).map(([x, y]) => Bodies.circle(x, y, BEE_R, { frictionAir: 0.02, friction: 0, restitution: 0.4, density: 0.0005 }));
    if (level.kind === 'shield') Body.setStatic(this.hero, true);
    Composite.add(this.engine.world, level.ground.map(([x, y, w, h]) => Bodies.rectangle(x + w / 2, y + h / 2, w, h, { isStatic: true })));
  }

  get hero(): Matter.Body {
    return this.walkers[0]!.body;
  }

  get collected(): number {
    return this.got.filter(Boolean).length;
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
    if (this.level.kind === 'roll') this.fixed = true;
    if (this.fixed) Body.setStatic(this.line, true);
    this.state = 'run';
    const people = this.level.kind === 'roll' ? [] : this.walkers.map((w) => w.body);
    Composite.add(this.engine.world, [this.line, ...people, ...this.blobs.map((b) => b.body), ...this.rocks, ...this.bees, ...(this.ball ? [this.ball] : [])]);
    this.rocks.forEach((r, i) => Body.setVelocity(r, { x: this.level.rocks![i]![3], y: 0 }));
    return true;
  }

  step(): void {
    if (this.state !== 'run') return;
    this.ticks++;
    if (this.level.kind === 'roll') return this.rollStep();
    if (this.level.kind === 'shield') return this.shieldStep();
    const [gx, gy] = this.level.goal;
    const walking = this.ticks > WALK_AFTER;
    for (const w of this.walkers) {
      if (!w.done) Body.setVelocity(w.body, { x: walking ? WALK * w.dir : 0, y: w.body.velocity.y });
    }
    for (const b of this.blobs) {
      if (b.gone) continue;
      if (walking) {
        // Turn around when something is in the way.
        b.still = Math.abs(b.body.position.x - b.last) < 0.25 ? b.still + 1 : 0;
        if (b.still > 6) {
          b.dir *= -1;
          b.still = 0;
        }
        b.last = b.body.position.x;
        Body.setVelocity(b.body, { x: 0.9 * b.dir, y: b.body.velocity.y });
      }
    }
    Engine.update(this.engine, STEP);
    for (const b of this.blobs) {
      const { x, y } = b.body.position;
      if (!b.gone && (y > 680 || this.level.lava?.some((r) => inRect([x, y], r)))) {
        b.gone = true;
        Composite.remove(this.engine.world, b.body);
      }
    }
    for (const w of this.walkers) {
      if (w.done) continue;
      const { x, y } = w.body.position;
      const hit = (r: Rect, pad = HERO_R - 5) => inRect([x, y], r, pad);
      this.level.gems?.forEach((g, i) => {
        if (Math.hypot(x - g[0], y - g[1]) < HERO_R + 8) this.got[i] = true;
      });
      if (Math.hypot(x - gx, y - gy) < HERO_R + 14) {
        w.done = true;
        Composite.remove(this.engine.world, w.body);
        continue;
      }
      if (y > 680 || x < -40 || x > 400) return this.end('lost', 'fall');
      if (this.level.lava?.some((r) => hit(r))) return this.end('lost', 'lava');
      if (this.level.spikes?.some((r) => hit(r))) return this.end('lost', 'spikes');
      if (this.level.springs?.some((r) => hit(r, HERO_R)) && w.body.velocity.y > -1) Body.setVelocity(w.body, { x: w.body.velocity.x, y: -SPRING_V });
      if (this.level.fans?.some((r) => hit(r, 0))) Body.setVelocity(w.body, { x: w.body.velocity.x, y: Math.max(-2.6, w.body.velocity.y - 0.5) });
      if (Query.collides(w.body, this.rocks).length) return this.end('lost', 'rock');
      if (this.blobs.some((b) => !b.gone && Math.hypot(x - b.body.position.x, y - b.body.position.y) < HERO_R + BLOB_R + 1.5)) return this.end('lost', 'blob');
      const d = Math.abs(gx - x);
      if (d < w.best - 2) {
        w.best = d;
        w.bestAt = this.ticks;
      }
      if (this.ticks > WALK_AFTER + 30 && this.ticks - w.bestAt > 180) return this.end('lost', 'stuck');
    }
    if (this.walkers.every((w) => w.done)) this.end('won', null);
    else if (this.ticks > 1200) this.end('lost', 'stuck');
  }

  private rollStep(): void {
    Engine.update(this.engine, STEP);
    const { x, y } = this.ball!.position;
    this.level.gems?.forEach((g, i) => {
      if (Math.hypot(x - g[0], y - g[1]) < BALL_R + 9) this.got[i] = true;
    });
    const [bx, by] = this.level.basket!;
    if (Math.hypot(x - bx, y - by) < 20) return this.end('won', null);
    if (y > 680 || x < -30 || x > 390) return this.end('lost', 'fall');
    if (this.level.lava?.some((r) => inRect([x, y], r, BALL_R - 4))) return this.end('lost', 'lava');
    if (this.level.spikes?.some((r) => inRect([x, y], r, BALL_R - 4))) return this.end('lost', 'spikes');
    this.still = this.ball!.speed < 0.15 ? this.still + 1 : 0;
    if (this.still > 70 || this.ticks > 900) this.end('lost', 'stuck');
  }

  private shieldStep(): void {
    const { x, y } = this.hero.position;
    this.bees.forEach((bee, i) => {
      // Bees home in on Pip, with a little wobble.
      const d = Math.hypot(x - bee.position.x, y - bee.position.y) || 1;
      const wobble = Math.sin(this.ticks / 9 + i * 2) * 0.7;
      const want = { x: ((x - bee.position.x) / d) * 2 + wobble, y: ((y - bee.position.y) / d) * 2 - wobble * 0.5 };
      Body.setVelocity(bee, { x: bee.velocity.x + (want.x - bee.velocity.x) * 0.15, y: bee.velocity.y + (want.y - bee.velocity.y) * 0.15 - 0.27 });
    });
    Engine.update(this.engine, STEP);
    if (Query.collides(this.hero, this.rocks).length) return this.end('lost', 'rock');
    if (this.bees.some((b) => Math.hypot(x - b.position.x, y - b.position.y) < HERO_R + BEE_R + 1)) return this.end('lost', 'bee');
    if (this.ticks >= SHIELD_TICKS) this.end('won', null);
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

/** One star for the rescue, one more for each of the two gems. */
export const starsFor = (collected: number): number => Math.min(3, 1 + collected);
