import { LEVELS, mirror, type Level, type Point } from './levels';
import { extend, length, Sim, starsFor, STEP } from './sim';
import { scene, stroke as paint, worldOf } from './draw';
import { SKINS, store, win, type Save } from './save';
import { button, h } from './dom';
import { sound } from './sound';

interface Bit { x: number; y: number; vx: number; vy: number; life: number; color: string }

export interface GameDeps { root: HTMLElement; save: Save; daily: string; onMenu(): void; onPlay(index: number): void }

/** Hints are free for now; this is where a rewarded ad would be asked for. */
export const HINT_COST = 0;
export const SKIP_AFTER = 3;
const fails = new Map<number, number>();

/** One short line the first time something new appears. */
function tip(index: number): string | null {
  const first = (has: (l: Level) => unknown) => LEVELS.findIndex((l) => has(l)) === index;
  if (index === 0) return '✏️ Draw a line. Grab the 💎 on the way!';
  if (first((l) => l.nails)) return '📌 A line touching a red nail stays in the air.';
  if (first((l) => l.pal)) return '👭 Two friends! Both must reach the flag.';
  if (first((l) => l.springs)) return '🟣 Springs make you bounce.';
  if (first((l) => l.blobs)) return '👾 Don’t touch the grumpy blob.';
  if (first((l) => l.fans)) return '💨 The wind lifts you up.';
  return null;
}

export class Game {
  private sim: Sim;
  private points: Point[] = [];
  private drawing = false;
  private hint = false;
  private used = 0;
  private gems = 0;
  private canvas = h('canvas', { class: 'board', 'aria-label': 'Draw one line to help Pip reach the flag' });
  private ctx = this.canvas.getContext('2d')!;
  private ink = h('i');
  private overlay = h('div', { class: 'overlay', hidden: true });
  private bits: Bit[] = [];
  private frame = 0;
  private last = 0;
  private lag = 0;
  private t = 0;
  private view = { scale: 1, x: 0, y: 0 };
  private over = false;

  constructor(private deps: GameDeps, readonly index: number) {
    this.sim = new Sim(deps.daily ? mirror(LEVELS[index]!) : LEVELS[index]!);
    deps.root.replaceChildren(h('section', { class: 'game' },
      this.canvas,
      h('header', {},
        button('‹', () => deps.onMenu(), 'round', { 'aria-label': 'Menu' }),
        h('div', { class: 'title' }, h('b', {}, deps.daily ? 'Daily' : `Level ${index + 1}`), h('small', {}, worldOf(index).name), h('div', { class: 'ink', role: 'img', 'aria-label': 'Ink left' }, this.ink)),
        button('💡', () => { this.hint = true; }, 'round', { 'aria-label': 'Hint', 'data-testid': 'hint' }),
        button('↻', () => this.retry(), 'round', { 'aria-label': 'Restart', 'data-testid': 'retry' })),
      ...(tip(index) && !deps.save.stars[index] ? [h('p', { class: 'coach' }, tip(index)!)] : []),
      this.overlay));
    this.canvas.addEventListener('pointerdown', this.down);
    this.canvas.addEventListener('pointermove', this.move);
    this.canvas.addEventListener('pointerup', this.up);
    this.canvas.addEventListener('pointercancel', this.cancel);
    this.frame = requestAnimationFrame(this.loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.over = true;
  }

  private world(e: PointerEvent): Point {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left - this.view.x) / this.view.scale, (e.clientY - r.top - this.view.y) / this.view.scale];
  }

  private down = (e: PointerEvent) => {
    if (this.sim.state !== 'draw' || this.drawing) return;
    this.canvas.setPointerCapture(e.pointerId);
    this.drawing = true;
    this.points = [];
    extend(this.sim.level, this.points, this.world(e));
  };

  private move = (e: PointerEvent) => {
    if (this.drawing) extend(this.sim.level, this.points, this.world(e));
  };

  private up = () => {
    if (!this.drawing) return;
    this.drawing = false;
    this.used = length(this.points);
    if (this.sim.release(this.points)) {
      sound('draw', this.deps.save.sound);
      this.deps.root.querySelector('.coach')?.remove();
    } else this.points = [];
  };

  private cancel = () => {
    this.drawing = false;
    this.points = [];
  };

  retry(): void {
    this.sim = new Sim(this.sim.level);
    this.points = [];
    this.drawing = false;
    this.over = false;
    this.bits = [];
    this.gems = 0;
    this.overlay.hidden = true;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: hgt } = this.canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(hgt * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(hgt * dpr);
    }
    const scale = Math.min(w / 360, hgt / 640);
    this.view = { scale, x: (w - 360 * scale) / 2, y: (hgt - 640 * scale) / 2 };
    this.ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * this.view.x, dpr * this.view.y);
  }

  private loop = (now: number) => {
    // Fixed steps keep the physics identical on every phone; hidden time is dropped.
    this.lag += this.last ? Math.min(100, now - this.last) : 0;
    this.last = now;
    while (this.lag >= STEP) {
      this.lag -= STEP;
      this.t++;
      this.sim.step();
    }
    if (!this.over && (this.sim.state === 'won' || this.sim.state === 'lost')) this.finish(this.sim.state === 'won');
    if (this.sim.collected > this.gems) sound('gem', this.deps.save.sound);
    this.gems = this.sim.collected;
    this.resize();
    const color = SKINS.find((s) => s.id === this.deps.save.skin)?.color ?? SKINS[0].color;
    scene(this.ctx, this.sim.level, this.index, this.sim, color, this.t);
    // Dust kicked up by walking.
    if (this.sim.state === 'run' && this.sim.ticks % 6 === 0 && Math.abs(this.sim.hero.velocity.y) < 0.4 && this.sim.hero.velocity.x) {
      const { x, y } = this.sim.hero.position;
      this.bits.push({ x: x - Math.sign(this.sim.hero.velocity.x) * 10, y: y + 10, vx: -Math.sign(this.sim.hero.velocity.x), vy: -1, life: 18, color: '#ffffffcc' });
    }
    if (this.hint && this.sim.state === 'draw') paint(this.ctx, this.sim.level.solution, '#ffffff', [2, 16]);
    if (this.sim.state === 'draw') paint(this.ctx, this.points);
    this.bits = this.bits.filter((b) => (b.life -= 1) > 0);
    for (const b of this.bits) {
      b.vy += 0.18;
      b.x += b.vx;
      b.y += b.vy;
      this.ctx.fillStyle = b.color;
      this.ctx.fillRect(b.x, b.y, 7, 5);
    }
    const left = Math.max(0, 1 - (this.sim.state === 'draw' ? length(this.points) : this.used) / this.sim.level.ink);
    this.ink.style.width = `${left * 100}%`;
    this.frame = requestAnimationFrame(this.loop);
  };

  private finish(won: boolean): void {
    this.over = true;
    const { save, daily } = this.deps;
    const { x, y } = this.sim.hero.position;
    sound(won ? 'win' : 'lose', save.sound);
    navigator.vibrate?.(won ? 30 : [50, 40, 50]);
    let nodes: HTMLElement[];
    if (won) {
      fails.delete(this.index);
      for (let i = 0; i < 70; i++) this.bits.push({ x, y, vx: (Math.random() - 0.5) * 8, vy: -Math.random() * 8, life: 60 + Math.random() * 30, color: ['#ffd23f', '#ff4d7d', '#4fe0b0', '#6cb8ff'][i % 4]! });
      const stars = starsFor(this.sim.collected);
      let coins = daily ? 0 : win(save, this.index, stars);
      if (daily && save.daily !== daily) {
        save.daily = daily;
        save.coins += 50;
        coins = 50;
      }
      store(save);
      const next = this.index + 1;
      nodes = [
        h('div', { class: 'stars', role: 'img', 'aria-label': `${stars} of 3 stars` }, ...[1, 2, 3].map((i) => h('span', { class: i <= stars ? 'on' : '' }, '★'))),
        h('h1', {}, 'Rescued!'),
        h('p', {}, coins ? `+${coins} 🪙` : 'Daily already claimed'),
        !daily && next < LEVELS.length
          ? button('Next ▶', () => this.deps.onPlay(next), 'big', { 'data-testid': 'next' })
          : button('Menu', () => this.deps.onMenu(), 'big', { 'data-testid': 'next' }),
        button(stars < 3 ? 'Get all 💎 ↻' : 'Play again ↻', () => this.retry(), 'soft'),
      ];
    } else {
      const n = (fails.get(this.index) ?? 0) + 1;
      fails.set(this.index, n);
      const why = { lava: 'Hot! 🔥', spikes: 'Ouch! 📌', rock: 'Bonk! 🪨', blob: 'Chomp! 👾', fall: 'Whoa! 🕳️', stuck: 'Stuck! 🧱' }[this.sim.cause!];
      nodes = [
        h('h1', {}, why),
        button('Try again ↻', () => this.retry(), 'big', { 'data-testid': 'again' }),
        button('💡 Show me a way', () => { this.hint = true; this.retry(); }, 'soft'),
        ...(n >= SKIP_AFTER && !daily && this.index + 1 < LEVELS.length
          ? [button('Skip level ⏭', () => { save.level = Math.max(save.level, this.index + 1); store(save); this.deps.onPlay(this.index + 1); }, 'soft', { 'data-testid': 'skip' })]
          : []),
      ];
    }
    // Let the landing be seen before covering it.
    const sim = this.sim;
    setTimeout(() => {
      if (sim !== this.sim) return;
      this.overlay.replaceChildren(h('div', { class: 'card', role: 'dialog' }, ...nodes));
      this.overlay.hidden = false;
    }, 700);
  }

  debug() {
    return { state: this.sim.state, cause: this.sim.cause, level: this.index, view: this.view, solution: this.sim.level.solution, gems: this.sim.collected };
  }
}
