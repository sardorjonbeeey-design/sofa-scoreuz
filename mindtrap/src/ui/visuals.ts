import type { Color, Glyph, Item } from '../engine/types';
import { getStage, type Placement } from '../rendering/stageRenderer';
import { COLORS, HOLE_SCALE, OUTLINES } from '../rendering/shapes';
import { h } from './dom';

const NS = 'http://www.w3.org/2000/svg';

function svgGlyph(g: Glyph): SVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-1.15 -1.15 2.3 2.3');
  const path = document.createElementNS(NS, 'path');
  const fill = g.fill ?? 'solid';
  const poly = (k: number) => `M${OUTLINES[g.shape].map(([x, y]) => `${x * k},${y * k}`).join('L')}Z`;
  path.setAttribute('d', fill === 'solid' ? poly(1) : `${poly(1)}${poly(HOLE_SCALE[g.shape])}`);
  path.setAttribute('fill-rule', 'evenodd');
  path.setAttribute('fill', COLORS[g.color ?? 'cyan']);
  const group = document.createElementNS(NS, 'g');
  group.setAttribute('transform', `rotate(${g.rot ?? 0}) scale(${g.size ?? 1})`);
  group.append(path);
  if (fill === 'dot') {
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '0.24');
    dot.setAttribute('fill', COLORS[g.color ?? 'cyan']);
    group.append(dot);
  }
  svg.append(group);
  if (g.spin) {
    const anim = document.createElementNS(NS, 'animateTransform');
    anim.setAttribute('attributeName', 'transform');
    anim.setAttribute('type', 'rotate');
    anim.setAttribute('from', `${g.rot ?? 0}`);
    anim.setAttribute('to', `${(g.rot ?? 0) + Math.sign(g.spin) * 360}`);
    anim.setAttribute('dur', `${360 / Math.abs(g.spin)}s`);
    anim.setAttribute('repeatCount', 'indefinite');
    group.append(anim);
  }
  return svg;
}

/** The inner drawing of a tile: glyph slot, text or mini grid. */
export function itemContent(item: Item): HTMLElement {
  const box = h('span', { class: 'art' });
  if (item.grid) {
    const { n, on } = item.grid;
    // A 7-wide grid holds two 3x3 pieces side by side.
    const rows = n === 7 ? 3 : n;
    const grid = h('span', { class: `mini${n === 7 ? ' pair' : ''}`, style: `--n:${n}` });
    for (let i = 0; i < n * rows; i++) grid.append(h('i', { class: on.includes(i) ? 'on' : n === 7 && i % 7 === 3 ? 'gap' : '' }));
    box.append(grid);
  } else if (item.glyphs?.length) {
    const slot = h('span', { class: 'glyph', 'data-glyph': JSON.stringify(item.glyphs[0]) });
    box.append(slot);
  } else if (item.text) {
    box.append(h('span', { class: item.text.length > 8 ? 'text long' : item.text.length > 4 ? 'text word' : 'text' }, item.text));
  }
  if (item.caption) box.append(h('span', { class: 'caption' }, item.caption));
  return box;
}

/** Fill every glyph slot under `root`, using the Three.js canvas when available. */
export function paintGlyphs(root: HTMLElement, accent: Color = 'cyan'): void {
  const stage = getStage();
  const slots = [...root.querySelectorAll<HTMLElement>('[data-glyph]')];
  if (!stage.canvas) {
    for (const s of slots) if (!s.firstChild) s.append(svgGlyph({ color: accent, ...(JSON.parse(s.dataset.glyph!) as Glyph) }));
    return;
  }
  if (stage.canvas.parentElement !== root) root.append(stage.canvas);
  const base = root.getBoundingClientRect();
  const placements: Placement[] = slots.map((s) => {
    const r = s.getBoundingClientRect();
    return {
      glyph: { color: accent, ...(JSON.parse(s.dataset.glyph!) as Glyph) },
      x: r.left - base.left + r.width / 2,
      y: r.top - base.top + r.height / 2,
      radius: Math.min(r.width, r.height) / 2.2,
    };
  });
  stage.draw(Math.ceil(base.width), Math.ceil(base.height), placements);
}
