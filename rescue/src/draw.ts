/** All canvas painting. Shapes are original and drawn in code. */
import type { Level, Point } from './levels';
import { HERO_R, LINE_W, type Sim } from './sim';

const INK = '#2b2140';
type Ctx = CanvasRenderingContext2D;
export type Mood = 'calm' | 'happy' | 'sad';

const dot = (c: Ctx, x: number, y: number, r: number, fill: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};

export function hero(c: Ctx, x: number, y: number, color: string, mood: Mood, t: number): void {
  const step = mood === 'calm' ? 0 : Math.sin(t / 4) * 4;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x - 5, y + 9);
  c.lineTo(x - 6 - step, y + HERO_R);
  c.moveTo(x + 5, y + 9);
  c.lineTo(x + 6 + step, y + HERO_R);
  c.stroke();
  dot(c, x, y - 2, HERO_R, color);
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y - 2, HERO_R, 0, Math.PI * 2);
  c.stroke();
  for (const dx of [-5, 5]) {
    dot(c, x + dx, y - 5, 3.6, '#fff');
    dot(c, x + dx + 0.8, y - 4.4, 2, INK);
  }
  c.beginPath();
  if (mood === 'sad') c.arc(x, y + 7, 4, Math.PI * 1.15, Math.PI * 1.85);
  else c.arc(x, y + 1, mood === 'happy' ? 6 : 4, Math.PI * 0.15, Math.PI * 0.85);
  c.stroke();
}

function flag(c: Ctx, x: number, y: number, t: number): void {
  c.fillStyle = INK;
  c.fillRect(x + 8, y - 34, 4, 48);
  const wave = Math.sin(t / 12) * 3;
  c.beginPath();
  c.moveTo(x + 12, y - 34);
  c.lineTo(x - 16, y - 26 + wave);
  c.lineTo(x + 12, y - 16);
  c.fillStyle = '#ff4d7d';
  c.fill();
  dot(c, x + 10, y - 36, 4, '#ffd23f');
}

export function stroke(c: Ctx, points: Point[], color = INK, dash: number[] = []): void {
  if (!points.length) return;
  c.strokeStyle = color;
  c.lineWidth = LINE_W;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.beginPath();
  c.moveTo(points[0]![0], points[0]![1]);
  for (const p of points.slice(1)) c.lineTo(p[0], p[1]);
  if (points.length === 1) c.lineTo(points[0]![0] + 0.1, points[0]![1]);
  c.stroke();
  c.setLineDash([]);
}

export function scene(c: Ctx, level: Level, sim: Sim, color: string, t: number): void {
  const sky = c.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#9fd8ff');
  sky.addColorStop(1, '#e8f8ff');
  c.fillStyle = sky;
  c.fillRect(-200, -200, 760, 1040);
  dot(c, 305, 70, 30, '#fff3a6');
  for (const [x, y, s] of [[60, 120, 1], [230, 170, 0.7], [140, 60, 0.55]] as const) {
    const cx = ((x + t * 0.08 * s) % 440) - 40;
    for (const [dx, dy, r] of [[0, 0, 18], [20, -8, 22], [42, 0, 16]] as const) dot(c, cx + dx * s, y + dy * s, r * s, '#ffffffcc');
  }
  for (const [x, y, w, h] of level.lava ?? []) {
    c.fillStyle = '#ff6a2b';
    c.beginPath();
    c.moveTo(x, y + h + 200);
    for (let px = x; px <= x + w; px += 10) c.lineTo(px, y + Math.sin((px + t * 1.5) / 22) * 5);
    c.lineTo(x + w, y + h + 200);
    c.fill();
    for (let i = 0; i < 6; i++) dot(c, 30 + i * 62, y + 22 + Math.sin(t / 15 + i * 2) * 7, 5, '#ffd23f');
  }
  for (const [x, y, w, h] of level.ground) {
    c.fillStyle = '#8a5a3c';
    c.beginPath();
    c.roundRect(x, y, w, h + 200, 8);
    c.fill();
    c.fillStyle = '#5fcf66';
    c.beginPath();
    c.roundRect(x, y, w, Math.min(h, 13), 6);
    c.fill();
    for (let py = y + 34; py < 640; py += 46) for (let px = x + 18; px < x + w - 8; px += 44) dot(c, px + ((py / 46) % 2) * 12, py, 3.5, '#6f452c');
  }
  for (const [x, y, w, h] of level.spikes ?? []) {
    const n = Math.max(1, Math.round(w / 15));
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.moveTo(x + (i * w) / n, y + h);
      c.lineTo(x + ((i + 0.5) * w) / n, y - 2);
      c.lineTo(x + ((i + 1) * w) / n, y + h);
      c.fillStyle = '#5b5470';
      c.fill();
    }
  }
  flag(c, level.goal[0], level.goal[1], t);
  for (const [x, y] of level.nails ?? []) {
    dot(c, x, y, 9, '#fff');
    dot(c, x, y, 6, '#e0453f');
    dot(c, x - 2, y - 2, 2, '#ffd0cc');
  }
  if (sim.line) {
    for (const part of sim.line.parts.length > 1 ? sim.line.parts.slice(1) : sim.line.parts) {
      c.beginPath();
      part.vertices.forEach((v, i) => (i ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y)));
      c.closePath();
      c.fillStyle = sim.fixed ? '#5a3d9a' : INK;
      c.strokeStyle = c.fillStyle;
      c.lineJoin = 'round';
      c.lineWidth = 2;
      c.fill();
      c.stroke();
    }
  }
  const rocks = sim.state === 'draw'
    ? (level.rocks ?? []).map(([x, y, r]) => ({ x, y, r, a: 0 }))
    : sim.rocks.map((b) => ({ x: b.position.x, y: b.position.y, r: b.circleRadius!, a: b.angle }));
  for (const { x, y, r, a } of rocks) {
    dot(c, x, y, r, '#8b8799');
    dot(c, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.2, '#6f6a7f');
    dot(c, x - Math.cos(a + 1) * r * 0.5, y - Math.sin(a + 1) * r * 0.5, r * 0.14, '#6f6a7f');
  }
  const p = sim.state === 'draw' ? { x: level.hero[0], y: level.hero[1] } : sim.hero.position;
  hero(c, p.x, p.y, color, sim.state === 'won' ? 'happy' : sim.state === 'lost' ? 'sad' : 'calm', sim.state === 'run' ? sim.ticks : 0);
}
