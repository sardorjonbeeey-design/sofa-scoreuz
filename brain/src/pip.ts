/** Pip the fox, drawn in code. */
const INK = '#2b1d4a';
const HERO_R = 14;
type Ctx = CanvasRenderingContext2D;
export type Mood = 'calm' | 'happy' | 'sad' | 'sleep';

const circle = (c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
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

