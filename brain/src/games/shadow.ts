import { h } from '../dom';
import { rng } from '../rng';
import { stars, type Puzzle } from './types';

/** Shadow Bridges: light throws the planks' shadows onto the chasm, and shadows are solid. */
export const GROUND = 330;
export interface Plank { x: number; y: number; w: number }
export interface Lamp { x: number; y: number }
export interface ShadowLevel { a: number; b: number; lamp: Lamp; planks: Plank[]; answer: { lamp: Lamp; planks: Plank[] }; mode: 'lamp' | 'block' | 'both' }

export function shadowOf(lamp: Lamp, p: Plank): [number, number] {
  const k = (GROUND - lamp.y) / Math.max(8, p.y - lamp.y);
  return [lamp.x + (p.x - p.w / 2 - lamp.x) * k, lamp.x + (p.x + p.w / 2 - lamp.x) * k];
}

/** Where Pip would fall, or null when the chasm is covered. Cracks under 7 wide are stepped over. */
export function firstGap(a: number, b: number, lamp: Lamp, planks: Plank[]): number | null {
  let at = a;
  for (const [from, to] of planks.filter((p) => p.y > lamp.y + 8).map((p) => shadowOf(lamp, p)).sort((x, y) => x[0] - y[0])) {
    if (from > at + 7) break;
    at = Math.max(at, to);
  }
  return at >= b - 7 ? null : at;
}

/** Share of the chasm that lies in shadow. */
export function covered(a: number, b: number, lamp: Lamp, planks: Plank[]): number {
  let n = 0;
  const spans = planks.filter((p) => p.y > lamp.y + 8).map((p) => shadowOf(lamp, p));
  for (let x = a; x < b; x++) if (spans.some(([from, to]) => x >= from && x <= to)) n++;
  return n / (b - a);
}

export function makeShadow(level: number): ShadowLevel {
  const r = rng(6000 + level);
  const mode = level < 4 ? 'lamp' : level < 9 ? 'block' : level % 3 === 0 ? 'both' : level % 3 === 1 ? 'lamp' : 'block';
  const count = Math.min(4, 1 + Math.floor((level + 4) / 8));
  for (;;) {
    const a = r.int(66, 96), b = r.int(262, 296);
    const answer: Lamp = { x: r.int(70, 290), y: r.int(45, 115) };
    const step = (b - a) / count;
    const heights = r.shuffle([170, 205, 240, 275]).slice(0, count);
    const solved = heights.map((y, i) => {
      const k = (y - answer.y) / (GROUND - answer.y);
      const from = a + i * step - 6, to = a + (i + 1) * step + 6;
      return { x: Math.round(answer.x + ((from + to) / 2 - answer.x) * k), y, w: Math.round((to - from) * k) };
    });
    if (solved.some((p) => p.w < 22 || p.x - p.w / 2 < 4 || p.x + p.w / 2 > 356)) continue;
    if (firstGap(a, b, answer, solved) !== null) continue;
    const lamp = mode === 'block' ? answer : { x: r.int(30, 330), y: r.int(45, 125) };
    const planks = mode === 'lamp' ? solved : solved.map((p) => ({ ...p, x: r.int(Math.ceil(p.w / 2) + 6, 354 - Math.ceil(p.w / 2)) }));
    // Start clearly unsolved: most of the chasm in the light.
    if (covered(a, b, lamp, planks) > 0.5) continue;
    return { a, b, lamp, planks, answer: { lamp: answer, planks: solved }, mode };
  }
}

const NS = 'http://www.w3.org/2000/svg';
const s = (tag: string, attrs: Record<string, string | number> = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};
const FOX = '<g stroke="#2b1d4a" stroke-width="2" stroke-linejoin="round"><ellipse cx="-14" cy="-9" rx="11" ry="6" fill="#ff8a2a" transform="rotate(-28 -14 -9)"/><ellipse cx="-5" cy="-2" rx="5" ry="3" fill="#6b3b2a"/><ellipse cx="7" cy="-2" rx="5" ry="3" fill="#6b3b2a"/><ellipse cx="0" cy="-10" rx="9" ry="9" fill="#ff8a2a"/><path d="M-10-28L-13-43L-2-34ZM11-28L15-43L4-34Z" fill="#ff8a2a"/><ellipse cx="1" cy="-25" rx="13" ry="11" fill="#ff9a3d"/><ellipse cx="4" cy="-20" rx="8" ry="5.5" fill="#fff6ea" stroke="none"/><circle cx="-3" cy="-28" r="2.4" fill="#2b1d4a"/><circle cx="8" cy="-28" r="2.4" fill="#2b1d4a"/><circle cx="5" cy="-22" r="2" fill="#2b1d4a"/><path d="M-9-14h18" stroke="#2f86ff" stroke-width="5"/></g>';

export const shadow: Puzzle = {
  id: 'shadow', name: 'Shadow Bridges', icon: 'shadow', color: '#ffd76a', rule: 'Shadows are solid! Drag what glows, then press GO.',
  mount(level, host) {
    const data = makeShadow(level);
    const lamp = { ...data.lamp };
    const planks = data.planks.map((p) => ({ ...p }));
    let falls = 0;
    let walking = 0;
    const svg = s('svg', { viewBox: '0 0 360 420', class: 'lantern', role: 'img', 'aria-label': 'Lamp, planks and a chasm' }) as SVGSVGElement;
    svg.innerHTML = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff6bf" stop-opacity=".95"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs><rect width="360" height="420" fill="#1b2052"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 97) % 360}" cy="${(i * 53) % 260}" r="${i % 5 ? 0.9 : 1.8}" fill="#fff" opacity=".6"/>`).join('')}`;
    const rays = s('g');
    const shade = s('g');
    const boards = s('g');
    const light = s('g', { 'data-testid': 'lamp', class: data.mode === 'block' ? '' : 'drag' });
    light.innerHTML = '<circle r="46" fill="url(#glow)"/><circle r="13" fill="#fff3a0" stroke="#2b1d4a" stroke-width="3"/>';
    const fox = s('g');
    fox.innerHTML = FOX;
    svg.append(rays);
    for (const [x, w] of [[0, data.a], [data.b, 360 - data.b]]) {
      svg.append(s('rect', { x: x!, y: GROUND, width: w!, height: 90, fill: '#5b4a93' }), s('rect', { x: x!, y: GROUND - 2, width: w!, height: 11, rx: 4, fill: '#4fe3c1' }));
    }
    const flag = s('g', { transform: `translate(${data.b + 32} ${GROUND})` });
    flag.innerHTML = '<path d="M0 0v-44" stroke="#fff" stroke-width="4"/><path d="M0-44l-24 8 24 9z" fill="#ff5d8f"/>';
    svg.append(flag, shade, boards, light, fox);
    let pipX = data.a - 24, pipY = GROUND;
    const paint = () => {
      rays.replaceChildren();
      shade.replaceChildren();
      boards.replaceChildren();
      planks.forEach((p, i) => {
        if (p.y > lamp.y + 8) {
          const [from, to] = shadowOf(lamp, p);
          rays.append(s('path', { d: `M${lamp.x} ${lamp.y}L${from} ${GROUND}H${to}Z`, fill: '#fff3b0', opacity: 0.09 }));
          const left = Math.max(data.a, from), right = Math.min(data.b, to);
          if (right > left) shade.append(s('rect', { x: left, y: GROUND - 1, width: right - left, height: 12, rx: 3, fill: '#05060f', stroke: '#b9a8ff', 'stroke-width': 1.5 }));
        }
        const g = s('g', { 'data-testid': `p${i}`, class: data.mode === 'lamp' ? '' : 'drag', 'data-p': i });
        g.append(s('rect', { x: p.x - p.w / 2, y: p.y - 14, width: p.w, height: 28, fill: 'transparent' }), s('rect', { x: p.x - p.w / 2, y: p.y - 6, width: p.w, height: 12, rx: 5, fill: '#d99a5b', stroke: data.mode === 'lamp' ? '#2b1d4a' : '#fff', 'stroke-width': 2.5 }));
        boards.append(g);
      });
      light.setAttribute('transform', `translate(${lamp.x} ${lamp.y})`);
      fox.setAttribute('transform', `translate(${pipX} ${pipY})`);
    };
    let held: 'lamp' | number | null = null;
    const at = (e: PointerEvent) => {
      const m = svg.getScreenCTM()!.inverse();
      return new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    };
    svg.addEventListener('pointerdown', (e) => {
      if (walking) return;
      const el = (e.target as Element).closest('.drag');
      if (!el) return;
      held = el === light ? 'lamp' : Number(el.getAttribute('data-p'));
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      if (held === null) return;
      const { x, y } = at(e);
      if (held === 'lamp') Object.assign(lamp, { x: Math.min(344, Math.max(16, x)), y: Math.min(135, Math.max(35, y)) });
      else planks[held]!.x = Math.min(358 - planks[held]!.w / 2, Math.max(2 + planks[held]!.w / 2, x));
      paint();
    });
    const drop = () => { held = null; };
    svg.addEventListener('pointerup', drop);
    svg.addEventListener('pointercancel', drop);
    const go = h('button', { type: 'button', class: 'big', 'data-testid': 'go' }, 'GO ▶');
    const lives = h('p', { class: 'lives' }, '❤❤❤');
    go.addEventListener('click', () => {
      if (walking || falls >= 3) return;
      host.tone('draw');
      const gap = firstGap(data.a, data.b, lamp, planks);
      const stop = gap === null ? data.b + 24 : Math.max(data.a, gap) + 4;
      let drop = 0;
      const step = () => {
        if (pipX < stop) pipX = Math.min(stop, pipX + 3.4);
        else if (gap !== null) pipY += ++drop * 1.3;
        paint();
        if (pipX < stop || (gap !== null && pipY < 440)) walking = requestAnimationFrame(step);
        else if (gap === null) host.win(stars(falls));
        else {
          falls++;
          host.tone('lose');
          lives.textContent = '❤'.repeat(Math.max(0, 3 - falls));
          if (falls >= 3) return host.lose('Pip fell three times');
          walking = 0;
          pipX = data.a - 24;
          pipY = GROUND;
          paint();
        }
      };
      walking = requestAnimationFrame(step);
    });
    host.el.append(lives, svg, go);
    paint();
    const moves = () => [
      ...(data.mode === 'block' ? [] : [`drag:lamp:${data.answer.lamp.x}:${data.answer.lamp.y}`]),
      ...(data.mode === 'lamp' ? [] : data.answer.planks.map((p, i) => `drag:p${i}:${p.x}:${p.y}`)),
      'go',
    ];
    return {
      solution: moves,
      hint: () => {
        if (walking) return;
        const wrong = data.mode === 'lamp' ? -1 : planks.findIndex((p, i) => Math.abs(p.x - data.answer.planks[i]!.x) > 3);
        if (wrong >= 0) planks[wrong]!.x = data.answer.planks[wrong]!.x;
        else Object.assign(lamp, data.answer.lamp);
        paint();
      },
      dispose: () => cancelAnimationFrame(walking),
    };
  },
};
