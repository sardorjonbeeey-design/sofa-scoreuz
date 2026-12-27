/** Full-screen particle layer drawn on a 2D canvas. */
interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; spin: number }

export class Fx {
  readonly canvas = document.createElement('canvas');
  private bits: Bit[] = [];
  private ctx: CanvasRenderingContext2D | null;

  constructor(private calm: boolean) {
    this.canvas.className = 'fx';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');
  }

  burst(x: number, y: number, count: number, colors: readonly string[]): void {
    if (this.calm) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 120 + Math.random() * 420;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, life: 0.7 + Math.random() * 0.4, size: 4 + Math.random() * 7, color: colors[i % colors.length]!, spin: Math.random() * 6 });
    }
    if (this.bits.length > 240) this.bits.splice(0, this.bits.length - 240);
  }

  update(dt: number): void {
    const c = this.ctx;
    if (!c) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    c.clearRect(0, 0, w, h);
    const s = dt / 1000;
    this.bits = this.bits.filter((b) => (b.life -= s) > 0);
    for (const b of this.bits) {
      b.vy += 900 * s;
      b.x += b.vx * s;
      b.y += b.vy * s;
      b.spin += s * 8;
      c.globalAlpha = Math.min(1, b.life * 2);
      c.fillStyle = b.color;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.spin);
      c.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.6);
      c.restore();
    }
    c.globalAlpha = 1;
  }
}
