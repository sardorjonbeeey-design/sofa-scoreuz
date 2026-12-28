/** Small animated canvases: Pip and confetti. */
import { h } from './dom';
import { hero, type Mood } from './pip';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function animate(canvas: HTMLCanvasElement, paint: (t: number) => boolean): void {
  let t = 0;
  let shown = false;
  const frame = () => {
    shown ||= canvas.isConnected;
    // Stops by itself once the screen it was on has gone.
    if ((shown && !canvas.isConnected) || t > 100000) return;
    if (paint(t++) && !still()) requestAnimationFrame(frame);
  };
  frame();
}

export function pip(color: string, size: number, mood: Mood): HTMLCanvasElement {
  const c = h('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, class: 'pip', 'aria-hidden': 'true' });
  const ctx = c.getContext('2d')!;
  animate(c, (t) => {
    ctx.setTransform((size * 2) / 54, 0, 0, (size * 2) / 54, 0, 0);
    ctx.clearRect(0, 0, 54, 54);
    hero(ctx, 26, mood === 'happy' ? 35 - Math.abs(Math.sin(t / 10)) * 3 : 35, color, mood, 0);
    return true;
  });
  return c;
}

export function confetti(): HTMLCanvasElement {
  const c = h('canvas', { class: 'confetti', width: 360, height: 640, 'aria-hidden': 'true' });
  const ctx = c.getContext('2d')!;
  const bits = Array.from({ length: still() ? 0 : 90 }, (_, i) => ({ x: 180, y: 260, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 2, color: ['#4fe3c1', '#ffb547', '#ff5d8f', '#5aa9ff', '#b88cff'][i % 5]! }));
  animate(c, (t) => {
    ctx.clearRect(0, 0, 360, 640);
    for (const b of bits) {
      b.vy += 0.25;
      b.vx *= 0.99;
      b.x += b.vx;
      b.y += b.vy;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, 7, 4 + Math.abs(Math.sin(t / 5 + b.x)) * 4);
    }
    return t < 110;
  });
  return c;
}
