import {
  BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, OrthographicCamera, Path, Points,
  PointsMaterial, Scene, Shape as ThreeShape, ShapeGeometry, Vector2, WebGLRenderer,
} from 'three';
import type { Glyph, Shape } from '../engine/types';
import { COLORS, HOLE_SCALE, OUTLINES } from './shapes';

/** A glyph to draw, centred on a DOM box measured relative to the stage. */
export interface Placement {
  glyph: Glyph;
  x: number;
  y: number;
  radius: number;
}

const PARTICLES = 28;

export interface StageRenderer {
  readonly canvas: HTMLCanvasElement | null;
  draw(width: number, height: number, placements: Placement[]): void;
  burst(x: number, y: number): void;
  clear(): void;
  setPaused(paused: boolean): void;
}

class ThreeStage implements StageRenderer {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(0, 1, 0, -1, -10, 10);
  private geometries = new Map<string, ShapeGeometry>();
  private materials = new Map<string, MeshBasicMaterial>();
  private spinning: { mesh: Mesh; base: number; speed: number }[] = [];
  private particles: Points;
  private velocity = new Float32Array(PARTICLES * 2);
  private burstStart = 0;
  private burstAt = { x: 0, y: 0 };
  private frame = 0;
  private paused = false;
  private spun = 0;
  private lastTime = 0;

  constructor() {
    this.renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'stage-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(PARTICLES * 3), 3));
    this.particles = new Points(geo, new PointsMaterial({ color: COLORS.lime, size: 6, sizeAttenuation: false }));
    this.particles.visible = false;
    this.particles.frustumCulled = false;
    this.scene.add(this.particles);
  }

  private geometry(shape: Shape, hollow: boolean): ShapeGeometry {
    const key = `${shape}:${hollow}`;
    let geo = this.geometries.get(key);
    if (!geo) {
      // Flip y: outlines are stored for screen coordinates.
      const points = OUTLINES[shape].map(([x, y]) => new Vector2(x, -y));
      const s = new ThreeShape(points);
      if (hollow) s.holes.push(new Path(points.map((p) => p.clone().multiplyScalar(HOLE_SCALE[shape]))));
      geo = new ShapeGeometry(s);
      this.geometries.set(key, geo);
    }
    return geo;
  }

  private material(color: string): MeshBasicMaterial {
    let mat = this.materials.get(color);
    if (!mat) {
      mat = new MeshBasicMaterial({ color });
      this.materials.set(color, mat);
    }
    return mat;
  }

  private add(shape: Shape, hollow: boolean, color: string, p: Placement, radius: number): Mesh {
    const mesh = new Mesh(this.geometry(shape, hollow), this.material(color));
    mesh.position.set(p.x, -p.y, 0);
    mesh.scale.set(radius, radius, 1);
    mesh.rotation.z = -((p.glyph.rot ?? 0) * Math.PI) / 180;
    this.scene.add(mesh);
    return mesh;
  }

  draw(width: number, height: number, placements: Placement[]): void {
    this.clear();
    this.renderer.setSize(width, height, false);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.camera.right = width;
    this.camera.bottom = -height;
    this.camera.updateProjectionMatrix();
    for (const p of placements) {
      const fill = p.glyph.fill ?? 'solid';
      const color = COLORS[p.glyph.color ?? 'cyan'];
      const radius = p.radius * (p.glyph.size ?? 1);
      const mesh = this.add(p.glyph.shape, fill !== 'solid', color, p, radius);
      if (fill === 'dot') this.add('circle', false, color, p, radius * 0.24);
      if (p.glyph.spin) this.spinning.push({ mesh, base: mesh.rotation.z, speed: (p.glyph.spin * Math.PI) / 180 });
    }
    this.spun = 0;
    this.lastTime = 0;
    this.render();
    if (this.spinning.length) this.loop();
  }

  burst(x: number, y: number): void {
    this.burstAt = { x, y: -y };
    for (let i = 0; i < PARTICLES; i++) {
      const a = (i / PARTICLES) * Math.PI * 2;
      const v = 90 + (i % 5) * 35;
      this.velocity[i * 2] = Math.cos(a) * v;
      this.velocity[i * 2 + 1] = Math.sin(a) * v;
    }
    this.burstStart = performance.now();
    this.particles.visible = true;
    this.loop();
  }

  clear(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.spinning = [];
    this.particles.visible = false;
    for (const child of this.scene.children.slice()) if (child !== this.particles) this.scene.remove(child);
    this.render();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastTime = 0;
    if (!paused && (this.spinning.length || this.particles.visible)) this.loop();
  }

  private render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private loop(): void {
    if (this.frame || this.paused) return;
    const tick = (now: number) => {
      this.frame = 0;
      // Time based, so speed does not depend on frame rate.
      if (this.lastTime) this.spun += Math.max(0, now - this.lastTime) / 1000;
      this.lastTime = now;
      for (const s of this.spinning) s.mesh.rotation.z = s.base - s.speed * this.spun;
      if (this.particles.visible) {
        const t = Math.max(0, now - this.burstStart) / 1000;
        const pos = this.particles.geometry.getAttribute('position');
        for (let i = 0; i < PARTICLES; i++) {
          pos.setXYZ(i, this.burstAt.x + this.velocity[i * 2]! * t, this.burstAt.y + this.velocity[i * 2 + 1]! * t, 1);
        }
        pos.needsUpdate = true;
        if (t > 0.5) this.particles.visible = false;
      }
      this.render();
      if (!this.paused && (this.spinning.length || this.particles.visible)) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}

/** Used when WebGL is unavailable: the same outlines drawn as SVG by the UI. */
const noStage: StageRenderer = { canvas: null, draw() {}, burst() {}, clear() {}, setPaused() {} };

let shared: StageRenderer | null = null;

export function getStage(): StageRenderer {
  if (!shared) {
    try {
      shared = new ThreeStage();
    } catch {
      shared = noStage;
    }
  }
  return shared;
}
