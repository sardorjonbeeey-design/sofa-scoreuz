/** Pip's den: coins buy furniture, and the room fills up. All art is drawn in code. */
import type { Save } from './save';
import { hero } from './pip';

type Ctx = CanvasRenderingContext2D;
const INK = '#2b1d4a';
export const DEN_W = 360;
export const DEN_H = 300;

const shape = (c: Ctx, fill: string, path: () => void, line = 2) => {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => shape(c, fill, () => c.roundRect(x, y, w, h, r));
const disc = (c: Ctx, x: number, y: number, r: number, fill: string, line = 2) => shape(c, fill, () => c.arc(x, y, r, 0, Math.PI * 2), line);
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, line = 2) => shape(c, fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);

export interface Item { id: string; name: string; cost: number; /** unlocked only by watching this many videos */ videos?: number; draw(c: Ctx, t: number): void }

/** Listed back to front, which is also the painting order. */
export const ITEMS: Item[] = [
  { id: 'window', name: 'Window', cost: 60, draw: (c, t) => {
    disc(c, 180, 88, 38, '#8fd6ff', 6);
    disc(c, 195 + Math.sin(t / 60) * 4, 76, 9, '#fff3a0', 0);
    c.fillStyle = INK;
    c.fillRect(177, 50, 5, 76);
    c.fillRect(142, 85, 76, 5);
  } },
  { id: 'lights', name: 'Fairy lights', cost: 150, draw: (c, t) => {
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(10, 26);
    c.quadraticCurveTo(95, 68, 180, 30);
    c.quadraticCurveTo(265, 68, 350, 26);
    c.stroke();
    for (let i = 1; i < 12; i++) {
      const x = 10 + i * 28.3;
      const y = 30 + Math.abs(Math.sin((i / 12) * Math.PI * 2)) * 18 + 6;
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t / 12 + i);
      disc(c, x, y, 5, ['#ffd23f', '#ff6fa5', '#6fe0ff'][i % 3]!, 1.2);
      c.globalAlpha = 1;
    }
  } },
  { id: 'shelf', name: 'Bookshelf', cost: 120, draw: (c) => {
    box(c, 22, 92, 72, 104, 6, '#b97b46');
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) box(c, 29 + i * 10, 100 + row * 32 + (i % 3) * 3, 8, 24 - (i % 3) * 3, 1, ['#ff6f6f', '#5aa9ff', '#ffd23f', '#35c9a0', '#a678ff'][(i + row) % 5]!);
      box(c, 24, 124 + row * 32, 68, 5, 1, '#8d5a30');
    }
  } },
  { id: 'picture', name: 'Portrait', cost: 80, draw: (c) => {
    box(c, 250, 62, 62, 52, 5, '#ffd23f');
    box(c, 256, 68, 50, 40, 2, '#bfeaff');
    oval(c, 281, 92, 12, 10, '#ff8a2a');
    for (const s of [-1, 1]) shape(c, '#ff8a2a', () => { c.moveTo(281 + s * 3, 84); c.lineTo(281 + s * 12, 74); c.lineTo(281 + s * 11, 89); c.closePath(); });
  } },
  { id: 'fireplace', name: 'Fireplace', cost: 300, draw: (c, t) => {
    box(c, 262, 138, 86, 66, 8, '#c4604f');
    box(c, 256, 130, 98, 12, 4, '#8d3f38');
    box(c, 278, 160, 54, 44, 20, '#3a2238');
    for (let i = 0; i < 4; i++) {
      const h = 18 + Math.sin(t / 5 + i * 1.7) * 6;
      shape(c, i % 2 ? '#ffd23f' : '#ff7a2a', () => { c.moveTo(283 + i * 11, 202); c.quadraticCurveTo(281 + i * 11, 192, 290 + i * 11, 202 - h); c.quadraticCurveTo(299 + i * 11, 192, 297 + i * 11, 202); }, 0);
    }
  } },
  { id: 'rug', name: 'Rug', cost: 40, draw: (c) => {
    oval(c, 180, 250, 112, 30, '#ff6fa5');
    oval(c, 180, 250, 80, 20, '#ffd23f');
    oval(c, 180, 250, 46, 11, '#6fd6c0');
  } },
  { id: 'bed', name: 'Cosy bed', cost: 200, draw: (c) => {
    box(c, 14, 196, 108, 46, 14, '#8d5a30');
    box(c, 20, 200, 96, 26, 12, '#5aa9ff');
    box(c, 24, 192, 34, 20, 9, '#ffffff');
  } },
  { id: 'lamp', name: 'Lamp', cost: 100, draw: (c, t) => {
    c.fillStyle = `rgba(255,230,140,${0.28 + Math.sin(t / 25) * 0.05})`;
    c.beginPath();
    c.arc(238, 152, 42, 0, Math.PI * 2);
    c.fill();
    box(c, 235, 160, 6, 68, 2, '#6b4a8f');
    oval(c, 238, 230, 15, 5, '#6b4a8f');
    shape(c, '#ffd23f', () => { c.moveTo(227, 142); c.lineTo(249, 142); c.lineTo(257, 164); c.lineTo(219, 164); c.closePath(); });
  } },
  { id: 'plant', name: 'Plant', cost: 70, draw: (c, t) => {
    for (let i = -2; i <= 2; i++) oval(c, 336 + i * 9 + Math.sin(t / 30 + i) * 1.5, 222 - (2 - Math.abs(i)) * 14, 7, 18, i % 2 ? '#35c46a' : '#66d84f');
    shape(c, '#e8754a', () => { c.moveTo(318, 232); c.lineTo(354, 232); c.lineTo(347, 262); c.lineTo(325, 262); c.closePath(); });
  } },
  { id: 'cake', name: 'Tea table', cost: 250, draw: (c) => {
    box(c, 276, 256, 8, 30, 2, '#8d5a30');
    oval(c, 280, 256, 34, 9, '#c98d55');
    box(c, 265, 234, 30, 20, 4, '#ffb3cf');
    box(c, 265, 234, 30, 7, 3, '#fff3e0');
    disc(c, 280, 229, 5, '#ff4d6d');
  } },
  { id: 'telescope', name: 'Telescope', cost: 400, draw: (c) => {
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(110, 186);
    c.lineTo(100, 232);
    c.moveTo(110, 186);
    c.lineTo(126, 232);
    c.stroke();
    c.save();
    c.translate(110, 180);
    c.rotate(-0.55);
    box(c, -22, -8, 48, 16, 5, '#a678ff');
    box(c, 24, -11, 12, 22, 4, '#ffd23f');
    c.restore();
  } },
  { id: 'trophy', name: 'Golden acorn', cost: 600, draw: (c, t) => {
    box(c, 40, 84, 36, 8, 2, '#8d5a30');
    oval(c, 58, 72, 11, 13, '#ffd23f');
    oval(c, 58, 62, 13, 6, '#c98d1f');
    disc(c, 53, 72, 2.5, '#fff', 0);
    c.globalAlpha = Math.abs(Math.sin(t / 20));
    c.fillStyle = '#fff';
    c.font = '14px sans-serif';
    c.fillText('✦', 72, 60);
    c.globalAlpha = 1;
  } },
  { id: 'dragon', name: 'Baby dragon', cost: 0, videos: 5, draw: (c, t) => {
    const y = 150 + Math.sin(t / 18) * 9;
    for (const s of [-1, 1]) shape(c, '#9b6bff', () => { c.moveTo(150, y); c.quadraticCurveTo(150 + s * 30, y - 34 + Math.sin(t / 5) * 8, 150 + s * 34, y + 4); c.closePath(); });
    oval(c, 150, y + 6, 14, 15, '#5fe0a0');
    disc(c, 150, y - 12, 13, '#5fe0a0');
    for (const s of [-1, 1]) disc(c, 150 + s * 5, y - 14, 2.6, INK, 0);
    oval(c, 150, y + 9, 7, 9, '#fff3b0', 0);
  } },
  { id: 'crown', name: 'Star crown', cost: 0, videos: 15, draw: (c) => {
    shape(c, '#ffd23f', () => { c.moveTo(232, 40); c.lineTo(232, 18); c.lineTo(245, 30); c.lineTo(256, 12); c.lineTo(267, 30); c.lineTo(280, 18); c.lineTo(280, 40); c.closePath(); });
    disc(c, 256, 31, 4, '#ff5d8f', 1.2);
  } },
];

export function buy(save: Save, id: string): boolean {
  const item = ITEMS.find((i) => i.id === id);
  if (!item || save.den.includes(id) || save.coins < item.cost || (item.videos ?? 0) > save.videos) return false;
  save.coins -= item.cost;
  save.den.push(id);
  return true;
}

export const affordable = (save: Save): boolean => ITEMS.some((i) => !save.den.includes(i.id) && save.coins >= i.cost && (i.videos ?? 0) <= save.videos);

export function paintDen(c: Ctx, owned: string[], color: string, t: number): void {
  const wall = c.createLinearGradient(0, 0, 0, 200);
  wall.addColorStop(0, '#8a5a8f');
  wall.addColorStop(1, '#d99a8a');
  c.fillStyle = wall;
  c.fillRect(0, 0, DEN_W, DEN_H);
  for (let x = 24; x < DEN_W; x += 48) {
    c.fillStyle = '#ffffff12';
    c.fillRect(x, 0, 22, 205);
  }
  c.fillStyle = '#a86b43';
  c.fillRect(0, 205, DEN_W, DEN_H - 205);
  c.fillStyle = '#00000022';
  c.fillRect(0, 205, DEN_W, 7);
  for (let y = 234; y < DEN_H; y += 26) c.fillRect(0, y, DEN_W, 2);
  for (const item of ITEMS) if (owned.includes(item.id)) item.draw(c, t);
  // Pip strolls about the room.
  const x = 180 + Math.sin(t / 110) * 55;
  c.save();
  c.translate(x, 240);
  c.scale(1.7, 1.7);
  hero(c, 0, -8, color, Math.abs(Math.cos(t / 110)) < 0.25 ? 'happy' : 'calm', Math.abs(Math.cos(t / 110)) < 0.25 ? 0 : t, Math.sign(Math.cos(t / 110)) || 1);
  c.restore();
}
