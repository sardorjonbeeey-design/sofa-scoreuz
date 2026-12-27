/** All canvas painting. Shapes are original and drawn in code. */
import type { Level, Point, Rect } from './levels';
import { HERO_R, LINE_W, SHIELD_TICKS, type Sim } from './sim';

type Ctx = CanvasRenderingContext2D;
export type Mood = 'calm' | 'happy' | 'sad' | 'sleep';
const INK = '#2b1d4a';

export const WORLDS = [
  { name: 'Sunny Meadow', sky: ['#59c2ff', '#bfeaff', '#fff1c9'], far: '#9fd8c8', near: '#6cc39a', top: '#7ee05a', edge: '#3fae46', soil: ['#c0804a', '#7d4a2c'], orb: '#fff6b0', night: false },
  { name: 'Sunset Cliffs', sky: ['#6c4bd8', '#ff7fa8', '#ffd08a'], far: '#c46aa6', near: '#8d4f98', top: '#ffb347', edge: '#e0762f', soil: ['#a8505a', '#5c2c4c'], orb: '#ffe39a', night: false },
  { name: 'Moon Valley', sky: ['#0d1446', '#2b3a86', '#6a62b8'], far: '#353f8c', near: '#232c68', top: '#4fd8c4', edge: '#2a9a98', soil: ['#51468c', '#2a2252'], orb: '#f2f4ff', night: true },
  { name: 'Candy Peaks', sky: ['#ff9ecb', '#ffd3e6', '#d6f3ff'], far: '#c9a7f0', near: '#a98ae0', top: '#fff0f7', edge: '#ff7fb6', soil: ['#b9744f', '#7a4332'], orb: '#ffffff', night: false },
  { name: 'Coral Deep', sky: ['#04617a', '#0fa3a8', '#8be8d0'], far: '#17808f', near: '#0f5f77', top: '#ffd9a0', edge: '#e8a15c', soil: ['#c96f6a', '#6e3357'], orb: '#dffcff', night: false },
  { name: 'Ember Peak', sky: ['#2a0f2e', '#7d1f3f', '#f0663c'], far: '#5c1d3d', near: '#3f142f', top: '#ffb03a', edge: '#e2601f', soil: ['#5a3a48', '#271724'], orb: '#ffd08a', night: true },
] as const;
export const PER_WORLD = 10;
export const worldOf = (level: number) => WORLDS[Math.floor(level / PER_WORLD) % WORLDS.length]!;

const circle = (c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};
const vertical = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
const lighten = (hex: string, by: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, ((n >> s) & 255) + by));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0, line = 1.8) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
};
const poly = (c: Ctx, points: number[][], fill: string, line = 1.8) => {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x!, y!));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
};

/** Pip: a little fox explorer with a scarf, a bushy tail and boots. (x, y) is the centre of the body circle. */
export function hero(c: Ctx, x: number, y: number, color: string, mood: Mood, t: number, facing = 1): void {
  const now = Date.now();
  const walking = mood === 'calm' && t > 0;
  const step = walking ? Math.sin(t / 3.5) : 0;
  const asleep = mood === 'sleep';
  const bob = walking ? Math.abs(step) * 2 : Math.sin(now / (asleep ? 650 : 380)) * 0.9;
  const dark = lighten(color, -45);
  const fur = lighten(color, 25);
  c.save();
  c.translate(x, y + HERO_R);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(c, 0, 0, 16, 3.5, '#0000002e', 0, 0);
  c.scale(facing, 1);
  // tail
  const wag = Math.sin(now / (walking ? 110 : 420)) * 0.18;
  c.save();
  c.translate(-8, -7);
  c.rotate(-0.55 + wag);
  oval(c, -11, 0, 13, 7, color);
  oval(c, -20, 0, 5.5, 4.5, '#fff', 0, 1.4);
  c.restore();
  // boots
  for (const s of [-1, 1]) oval(c, s * 5 + step * s * 4, -2.5 - Math.max(0, step * s) * 3, 5.5, 3.6, '#6b3b2a');
  // body with belly and backpack
  oval(c, -7, -11 - bob, 5, 7, '#3fbf8f', 0.2);
  oval(c, 1, -10 - bob, 9.5, 9, color);
  oval(c, 4, -8 - bob, 5, 6, '#fff3e0', 0, 0);
  // head
  c.translate(2, -24 - bob);
  c.rotate(asleep ? 0.22 : mood === 'sad' ? 0.15 : 0);
  for (const s of [-1, 1]) {
    const droop = mood === 'sad' || asleep ? s * 4 : Math.sin(now / 900 + s) * 0.8;
    poly(c, [[s * 4, -10], [s * 14 + droop, -21 + Math.abs(droop)], [s * 13, -4]], color);
    poly(c, [[s * 7, -10], [s * 12.5 + droop, -17 + Math.abs(droop)], [s * 11.5, -7]], '#ff9db0', 0);
  }
  const head = c.createRadialGradient(-4, -6, 2, 0, 0, 17);
  head.addColorStop(0, fur);
  head.addColorStop(0.7, color);
  head.addColorStop(1, dark);
  oval(c, 0, 0, 14.5, 12.5, head);
  // muzzle and cheeks
  oval(c, 3, 4.5, 9, 6.5, '#fff6ea', 0, 0);
  oval(c, 4.5, 1.8, 2.6, 1.9, INK, 0, 0);
  for (const dx of [-9.5, 12]) oval(c, dx, 3, 2.6, 1.8, '#ff6f8f88', 0, 0);
  const blink = now % 3400 < 130;
  c.strokeStyle = INK;
  for (const dx of [-4, 8]) {
    if (asleep || blink || mood === 'happy') {
      c.lineWidth = 1.8;
      c.beginPath();
      if (mood === 'happy') c.arc(dx, -1.5, 2.8, Math.PI * 1.1, Math.PI * 1.9);
      else c.arc(dx, -4, 2.8, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    } else {
      oval(c, dx, -3, 3.4, 4, '#fff', 0, 1.2);
      oval(c, dx + 0.8, -2.5, 2.3, 2.9, INK, 0, 0);
      circle(c, dx + 1.6, -4, 1.1, '#fff');
    }
  }
  if (mood === 'sad') {
    oval(c, 9.5, 2.5, 1.5, 2.6, '#6fd2ff', 0, 1);
  }
  c.lineWidth = 1.5;
  c.beginPath();
  if (mood === 'sad') c.arc(4, 10, 3, Math.PI * 1.15, Math.PI * 1.85);
  else if (asleep) c.arc(4, 7, 1.6, 0, Math.PI * 2);
  else c.arc(4, 5, mood === 'happy' ? 4 : 2.6, 0.1 * Math.PI, 0.9 * Math.PI);
  if (mood === 'happy') {
    c.fillStyle = '#b8324f';
    c.fill();
  }
  c.stroke();
  // scarf, fluttering behind
  const flap = Math.sin(now / 130) * (walking ? 3 : 1.2);
  poly(c, [[-6, 10], [-19, 9 + flap], [-18, 15 + flap], [-4, 14]], '#2f86ff', 1.4);
  oval(c, 0, 11.5, 9, 3.6, '#3f9bff', 0, 1.4);
  // paws
  for (const s of [-1, 1]) {
    const up = mood === 'happy';
    oval(c, s * (up ? 14 : 9) + 1, up ? 6 + Math.sin(now / 90 + s) * 2 : 17 + step * s * 2, 3.4, 3.4, '#fff3e0', 0, 1.4);
  }
  c.restore();
  if (asleep) {
    c.fillStyle = INK;
    c.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const p = (now / 900 + i / 3) % 1;
      c.globalAlpha = 1 - p;
      c.font = `700 ${9 + p * 9}px sans-serif`;
      c.fillText('z', x + 16 + p * 14, y - 26 - p * 26);
    }
    c.globalAlpha = 1;
  }
}

function nut(c: Ctx, x: number, y: number, a: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  oval(c, 0, 1, 10.5, 11, vertical(c, -8, 12, '#f0b25a', '#a9641f'), 0, 2);
  oval(c, 0, -6, 11, 6, '#6b4326', 0, 2);
  c.fillStyle = INK;
  c.fillRect(-1.5, -15, 3, 4);
  circle(c, -4, 2, 2.2, '#ffffff99');
  c.restore();
}

function basket(c: Ctx, x: number, y: number, t: number): void {
  const g = c.createRadialGradient(x, y, 4, x, y, 34);
  g.addColorStop(0, `rgba(255,240,150,${0.5 + Math.sin(t / 12) * 0.2})`);
  g.addColorStop(1, 'rgba(255,240,150,0)');
  circle(c, x, y, 34, g);
  poly(c, [[x - 17, y - 3], [x + 17, y - 3], [x + 12, y + 14], [x - 12, y + 14]], '#d79a4e', 2);
  c.strokeStyle = '#8a5a2b';
  c.lineWidth = 1.5;
  for (let i = -10; i <= 10; i += 5) {
    c.beginPath();
    c.moveTo(x + i, y - 1);
    c.lineTo(x + i * 0.75, y + 13);
    c.stroke();
  }
  oval(c, x, y - 3, 18, 3.5, '#f0bd72', 0, 2);
}

function bee(c: Ctx, x: number, y: number, t: number, dir: number): void {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  const flap = Math.sin(t * 1.6) * 0.5;
  for (const s of [-1, 1]) oval(c, s * 3 - 2, -8, 4, 6, '#ffffffcc', s * 0.4 + flap, 1.2);
  oval(c, 0, 0, 9, 7, '#ffd23f', 0, 1.8);
  c.fillStyle = INK;
  c.fillRect(-4, -6, 3, 12);
  c.fillRect(1.5, -6, 2.5, 12);
  circle(c, 5.5, -1.5, 1.7, INK);
  poly(c, [[-8, -2], [-14, 0], [-8, 2]], INK, 0);
  c.restore();
}

function hills(c: Ctx, base: number, height: number, span: number, shift: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-200, 900);
  for (let x = -200; x <= 560; x += 12) c.lineTo(x, base - Math.abs(Math.sin((x + shift) / span)) * height - Math.sin((x + shift) / 37) * 5);
  c.lineTo(560, 900);
  c.fill();
}

function backdrop(c: Ctx, level: number, t: number): void {
  const w = worldOf(level);
  c.fillStyle = vertical(c, -40, 640, ...w.sky);
  c.fillRect(-400, -400, 1160, 1440);
  if (w.night) {
    for (let i = 0; i < 60; i++) {
      c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t / 40 + i));
      circle(c, ((i * 97) % 420) - 30, (i * 61) % 340, i % 7 ? 1 : 2, '#fff');
    }
    c.globalAlpha = 1;
  }
  const glow = c.createRadialGradient(292, 118, 10, 292, 118, 90);
  glow.addColorStop(0, `${w.orb}cc`);
  glow.addColorStop(1, `${w.orb}00`);
  circle(c, 292, 118, 90, glow);
  circle(c, 292, 118, 30, w.orb);
  if (w.night) circle(c, 304, 110, 24, w.sky[1]);
  for (const [x, y, s] of [[60, 160, 1], [220, 230, 0.7], [150, 90, 0.55]] as const) {
    const cx = ((x + t * 0.12 * s) % 480) - 60;
    for (const [dx, dy, r] of [[0, 0, 17], [21, -10, 23], [46, -2, 18], [23, 5, 19]] as const) circle(c, cx + dx * s, y + dy * s, r * s, w.night ? '#ffffff22' : '#ffffffd0');
  }
  hills(c, 480, 110, 95, 40, w.far);
  hills(c, 540, 75, 63, 200, w.near);
}

function land(c: Ctx, [x, y, w, h]: Rect, level: number): void {
  const world = worldOf(level);
  const bottom = h + 260;
  c.fillStyle = '#00000026';
  c.beginPath();
  c.roundRect(x + 6, y + 8, w, bottom, 12);
  c.fill();
  c.fillStyle = vertical(c, y, y + 240, ...world.soil);
  c.beginPath();
  c.roundRect(x, y, w, bottom, 12);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 40; i++) {
    const px = x + ((i * 53) % Math.max(20, w));
    const py = y + 28 + ((i * 37) % 260);
    c.fillStyle = i % 2 ? '#00000024' : '#ffffff1c';
    c.beginPath();
    c.ellipse(px, py, 3 + (i % 4) * 1.6, 2.5 + (i % 3), i, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#00000022';
  c.fillRect(x + w - 10, y, 10, bottom);
  c.restore();
  const lip = Math.min(h, 14);
  c.fillStyle = world.edge;
  c.beginPath();
  c.roundRect(x - 2, y, w + 4, lip + 1, 7);
  c.fill();
  for (let px = x + 6; px < x + w - 4; px += 13) circle(c, px, y + lip - 1, 5.5, world.edge);
  c.fillStyle = world.top;
  c.beginPath();
  c.roundRect(x - 2, y - 1, w + 4, Math.min(h, 9), 5);
  c.fill();
  // tufts and flowers, kept low so they never hide the play area
  c.strokeStyle = world.edge;
  c.lineWidth = 2;
  for (let px = x + 14, i = 0; px < x + w - 8; px += 29, i++) {
    c.beginPath();
    c.moveTo(px - 4, y);
    c.lineTo(px - 2, y - 5);
    c.moveTo(px, y);
    c.lineTo(px + 1, y - 7);
    c.moveTo(px + 4, y);
    c.lineTo(px + 6, y - 4);
    c.stroke();
    if (i % 3 === 1) {
      circle(c, px + 10, y - 5, 3.2, ['#ff6fa5', '#ffffff', '#ffd23f'][(i + level) % 3]!);
      circle(c, px + 10, y - 5, 1.2, '#ff9f1c');
    }
  }
}

function lava(c: Ctx, [x, y, w, h]: Rect, t: number): void {
  const haze = c.createLinearGradient(0, y - 70, 0, y);
  haze.addColorStop(0, '#ff7a1800');
  haze.addColorStop(1, '#ff7a1877');
  c.fillStyle = haze;
  c.fillRect(x, y - 70, w, 70);
  const wave = (lift: number, speed: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x, y + h + 260);
    for (let px = x; px <= x + w; px += 8) c.lineTo(px, y + lift + Math.sin((px + t * speed) / 21) * 5);
    c.lineTo(x + w, y + h + 260);
    c.fill();
  };
  wave(-3, -1, '#ffb52e');
  wave(3, 1.5, vertical(c, y, y + 60, '#ff6a1f', '#c81f2b'));
  for (let i = 0; i < 9; i++) {
    const phase = (t * 0.6 + i * 37) % 60;
    c.globalAlpha = 1 - phase / 60;
    circle(c, 22 + i * 41, y + 20 - phase * 0.7, 2 + (i % 3) * 1.6, '#ffe066');
  }
  c.globalAlpha = 1;
}

function spikes(c: Ctx, [x, y, w, h]: Rect): void {
  const n = Math.max(1, Math.round(w / 13));
  for (let i = 0; i < n; i++) {
    const a = x + (i * w) / n;
    const b = x + ((i + 1) * w) / n;
    const tip = (a + b) / 2;
    for (const [from, fill] of [[a, '#eef1fb'], [b, '#8a86a8']] as const) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(from, y + h);
      c.lineTo(tip, y - 3);
      c.lineTo(tip, y + h);
      c.fill();
    }
  }
}

function flag(c: Ctx, x: number, y: number, t: number): void {
  const glow = c.createRadialGradient(x, y - 8, 4, x, y - 8, 38);
  glow.addColorStop(0, '#fff6b0aa');
  glow.addColorStop(1, '#fff6b000');
  circle(c, x, y - 8, 38, glow);
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(x + 8, y - 38, 5, 52, 2);
  c.fill();
  const wave = Math.sin(t / 10) * 4;
  c.beginPath();
  c.moveTo(x + 11, y - 37);
  c.quadraticCurveTo(x - 4, y - 40 + wave, x - 20, y - 29 - wave * 0.5);
  c.quadraticCurveTo(x - 4, y - 22 + wave, x + 11, y - 17);
  c.fillStyle = '#ff3d71';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  circle(c, x + 10.5, y - 40, 4.5, '#ffd23f');
  c.fillStyle = '#fff';
  c.font = '11px sans-serif';
  c.textAlign = 'center';
  c.fillText('★', x - 2, y - 24);
}

/** The player's line: a glossy crayon stroke. */
export function stroke(c: Ctx, points: Point[], color = '#ff4fa0', dash: number[] = []): void {
  if (!points.length) return;
  const path = () => {
    c.beginPath();
    c.moveTo(points[0]![0], points[0]![1]);
    for (const p of points.slice(1)) c.lineTo(p[0], p[1]);
    if (points.length === 1) c.lineTo(points[0]![0] + 0.1, points[0]![1]);
    c.stroke();
  };
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash(dash);
  for (const [width, fill] of dash.length ? [[LINE_W * 0.7, color]] as const : [[LINE_W + 2.5, INK], [LINE_W, color], [1.6, '#ffffff99']] as const) {
    c.lineWidth = width;
    c.strokeStyle = fill;
    path();
  }
  c.setLineDash([]);
}

/** A settled body is painted from its pieces, so it matches the physics exactly. */
function lineBody(c: Ctx, sim: Sim): void {
  const line = sim.line!;
  const parts = line.parts.length > 1 ? line.parts.slice(1) : line.parts;
  const ends = parts.map((p) => {
    const v = p.vertices;
    const mid = (i: number, j: number): Point => [(v[i]!.x + v[j]!.x) / 2, (v[i]!.y + v[j]!.y) / 2];
    return [mid(0, 3), mid(1, 2)] as Point[];
  });
  const color = sim.fixed ? '#8f5cff' : '#ff4fa0';
  for (const [width, fill] of [[LINE_W + 2.5, INK], [LINE_W, color], [1.6, '#ffffff99']] as const) {
    c.lineWidth = width;
    c.strokeStyle = fill;
    c.lineCap = 'round';
    for (const [a, b] of ends as [Point, Point][]) {
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
    }
  }
}

function rock(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, 2, 0, 0, r);
  g.addColorStop(0, '#d3cfe0');
  g.addColorStop(1, '#5d5878');
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const k = r * (i % 2 ? 1.04 : 0.95);
    c.lineTo(Math.cos((i / 10) * Math.PI * 2) * k, Math.sin((i / 10) * Math.PI * 2) * k);
  }
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = INK;
  c.stroke();
  // grumpy face
  c.lineWidth = 2;
  for (const s of [-1, 1]) {
    circle(c, s * r * 0.3, -r * 0.05, r * 0.11, INK);
    c.beginPath();
    c.moveTo(s * r * 0.5, -r * 0.35);
    c.lineTo(s * r * 0.14, -r * 0.2);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, r * 0.45, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
  c.stroke();
  c.restore();
}

function gem(c: Ctx, x: number, y: number, t: number): void {
  const lift = Math.sin(t / 14 + x) * 2.5;
  circle(c, x, y + lift, 15, '#ffffff38');
  c.save();
  c.translate(x, y + lift);
  c.beginPath();
  c.moveTo(0, 11);
  c.lineTo(-10, -2);
  c.lineTo(-5, -9);
  c.lineTo(5, -9);
  c.lineTo(10, -2);
  c.closePath();
  c.fillStyle = vertical(c, -9, 11, '#c9fbff', '#2bd0ff', '#2a7bff');
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = INK;
  c.stroke();
  c.fillStyle = '#ffffffcc';
  c.fillRect(-5, -6, 4, 3);
  c.restore();
}

function spring(c: Ctx, [x, y, w, h]: Rect): void {
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i <= 4; i++) c.lineTo(x + (i % 2 ? w - 6 : 6), y + h - (i * h) / 5);
  c.stroke();
  c.fillStyle = vertical(c, y - 6, y + 4, '#d7a6ff', '#8f4fe0');
  c.beginPath();
  c.roundRect(x - 2, y - 5, w + 4, 8, 4);
  c.fill();
  c.lineWidth = 2;
  c.stroke();
}

function fan(c: Ctx, [x, y, w, h]: Rect, t: number): void {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#ffffff00');
  g.addColorStop(1, '#ffffff66');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.strokeStyle = '#ffffffcc';
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const py = y + h - ((t * 3 + i * 53) % h);
    const px = x + 8 + ((i * 29) % (w - 16));
    c.beginPath();
    c.moveTo(px - 4, py + 8);
    c.lineTo(px, py);
    c.lineTo(px + 4, py + 8);
    c.stroke();
  }
}

function blob(c: Ctx, x: number, y: number, t: number): void {
  const squash = Math.sin(t / 6) * 1.4;
  c.beginPath();
  c.ellipse(x, y + squash * 0.5, 13 + squash * 0.5, 12 - squash * 0.5, 0, 0, Math.PI * 2);
  c.fillStyle = vertical(c, y - 12, y + 12, '#9d6bff', '#4b22a8');
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = INK;
  c.stroke();
  for (const s of [-1, 1]) {
    circle(c, x + s * 4.5, y - 2, 3.4, '#fff');
    circle(c, x + s * 4, y - 1.4, 1.9, INK);
    c.beginPath();
    c.moveTo(x + s * 9, y - 9);
    c.lineTo(x + s * 1.5, y - 5);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(x - 5, y + 6);
  for (let i = 1; i <= 4; i++) c.lineTo(x - 5 + i * 2.5, y + 6 + (i % 2 ? -2.5 : 0));
  c.stroke();
}

export function scene(c: Ctx, level: Level, index: number, sim: Sim, color: string, t: number): void {
  backdrop(c, index, t);
  for (const r of level.lava ?? []) lava(c, r, t);
  for (const r of level.ground) land(c, r, index);
  for (const r of level.spikes ?? []) spikes(c, r);
  for (const r of level.fans ?? []) fan(c, r, t);
  for (const r of level.springs ?? []) spring(c, r);
  if (level.basket) basket(c, level.basket[0], level.basket[1], t);
  else if (level.kind !== 'shield') flag(c, level.goal[0], level.goal[1], t);
  if (sim.line) lineBody(c, sim);
  for (const [x, y] of level.nails ?? []) {
    circle(c, x + 2, y + 3, 10, '#00000033');
    circle(c, x, y, 10, '#ffd23f');
    circle(c, x, y, 7, '#e8453f');
    circle(c, x - 2.5, y - 2.5, 2.4, '#ffd9d4');
    c.lineWidth = 2;
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(x, y, 10, 0, Math.PI * 2);
    c.stroke();
  }
  if (sim.state === 'draw') (level.rocks ?? []).forEach(([x, y, r]) => rock(c, x, y + Math.sin(t / 18 + x) * 2, r, 0));
  else sim.rocks.forEach((b) => rock(c, b.position.x, b.position.y, b.circleRadius!, b.angle));
  level.gems?.forEach(([x, y], i) => {
    if (!sim.got[i]) gem(c, x, y, t);
  });
  if (sim.state === 'draw') (level.blobs ?? []).forEach(([x, y]) => blob(c, x, y, t));
  else sim.blobs.forEach((b) => !b.gone && blob(c, b.body.position.x, b.body.position.y, t));
  const mood: Mood = sim.state === 'won' ? 'happy' : sim.state === 'lost' ? 'sad' : 'calm';
  if (level.ball) {
    const p = sim.ball && sim.state !== 'draw' ? sim.ball.position : { x: level.ball[0], y: level.ball[1] };
    nut(c, p.x, p.y, sim.ball?.angle ?? 0);
  }
  const bees = sim.state === 'draw' ? (level.bees ?? []).map(([x, y], i) => ({ x, y: y + Math.sin(Date.now() / 200 + i * 2) * 3 })) : sim.bees.map((b) => b.position);
  const starts = [level.hero, ...(level.pal ? [level.pal] : [])];
  starts.forEach(([x, y], i) => {
    const w = sim.walkers[i]!;
    let p = sim.state === 'draw' || level.ball ? { x, y } : w.body.position;
    // Friends who arrived cheer beside the flag.
    if (w.done) p = { x: level.goal[0] + (i ? 16 : -16), y: level.goal[1] - Math.abs(Math.sin(Date.now() / 180 + i)) * (sim.state === 'won' ? 16 : 3) };
    const face = level.ball ? Math.sign(level.ball[0] - x) || 1 : level.kind === 'shield' ? 1 : w.dir;
    const own: Mood = w.done ? 'happy' : level.kind === 'shield' && (sim.state === 'draw' || sim.state === 'run') ? 'sleep' : mood;
    hero(c, p.x, p.y, i ? (color === '#ff6fa5' ? '#6cb8ff' : '#ff6fa5') : color, own, sim.state === 'run' && !level.kind ? sim.ticks : 0, face);
  });
  bees.forEach((b, i) => bee(c, b.x, b.y, t + i, Math.sign(level.hero[0] - b.x) || 1));
  if (level.kind === 'shield' && sim.state === 'run') {
    const left = 1 - sim.ticks / SHIELD_TICKS;
    c.lineWidth = 7;
    c.strokeStyle = '#ffffff88';
    c.beginPath();
    c.arc(180, 120, 24, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#35c46a';
    c.beginPath();
    c.arc(180, 120, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    c.stroke();
    c.fillStyle = INK;
    c.font = '700 20px sans-serif';
    c.textAlign = 'center';
    c.fillText(String(Math.ceil((SHIELD_TICKS - sim.ticks) / 60)), 180, 127);
  }
}

/** Living backdrop for the menu. */
export function menuScene(c: Ctx, color: string, t: number, world: number): void {
  backdrop(c, world, t);
  lava(c, [-40, 580, 440, 60], t);
  land(c, [-20, 520, 150, 120], world);
  land(c, [230, 500, 150, 140], world);
  stroke(c, [[104, 524], [140, 520], [180, 522], [222, 512], [256, 504]]);
  const x = 60 + ((Math.sin(t / 90) + 1) / 2) * 236;
  const y = x < 130 ? 506 : x > 230 ? 486 : 506 - ((x - 130) / 100) * 20;
  c.save();
  c.translate(x, y);
  c.scale(1.6, 1.6);
  hero(c, 0, -6, color, 'calm', t);
  c.restore();
  flag(c, 340, 486, t);
}
