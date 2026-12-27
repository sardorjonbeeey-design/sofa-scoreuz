import { h } from './dom';

const svg = (cls: string, box: string, body: string): HTMLElement => {
  const el = h('span', { class: cls, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="${box}">${body}</svg>`;
  return el;
};

/** Dot, the companion: an original gem-shaped sprite. */
export function mascot(mood: 'happy' | 'sad' = 'happy', size = '', skin: { main: string; dark: string } = { main: '#4fe0f2', dark: '#17a9c9' }): HTMLElement {
  const mouth = mood === 'happy'
    ? '<path d="M45 70q15 18 30 0z" fill="#2a1466"/><path d="M51 77q9 6 18 0" stroke="#ff6fae" stroke-width="5" fill="none" stroke-linecap="round"/>'
    : '<path d="M47 80q13-12 26 0" stroke="#2a1466" stroke-width="5" fill="none" stroke-linecap="round"/>';
  const eye = (x: number) => `<ellipse cx="${x}" cy="54" rx="10" ry="12" fill="#fff"/><circle cx="${x + 1}" cy="56" r="6" fill="#2a1466"/><circle cx="${x + 3}" cy="53" r="2.4" fill="#fff"/>`;
  return svg(`mascot ${mood} ${size}`, '0 0 120 120',
    '<ellipse cx="60" cy="114" rx="30" ry="5" fill="#0004"/>' +
    `<path d="M60 8 104 32v50L60 108 16 82V32Z" fill="${skin.dark}" stroke="#2a1466" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M60 8 104 32v42L60 99 16 74V32Z" fill="${skin.main}"/><path d="M60 14 96 34 60 44 24 34Z" fill="#fff" opacity=".45"/>` +
    eye(44) + eye(76) + mouth +
    '<circle cx="30" cy="70" r="5" fill="#ff6fae" opacity=".6"/><circle cx="90" cy="70" r="5" fill="#ff6fae" opacity=".6"/>');
}

export type IconName = 'bolt' | 'calendar' | 'infinity' | 'target';
const ICONS: Record<IconName, string> = {
  bolt: '<path d="M28 4 10 28h11l-3 16 20-26H26Z" fill="#fff"/>',
  calendar: '<rect x="7" y="10" width="34" height="32" rx="6" fill="#fff"/><path d="M7 20h34" stroke="#0003" stroke-width="4"/><path d="M15 5v9M33 5v9" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="m24 24 2.6 5.2 5.7.8-4.1 4 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.1-4 5.7-.8Z" fill="#ff7417"/>',
  infinity: '<path d="M14 16c-11 0-11 16 0 16 8 0 12-16 20-16 11 0 11 16 0 16-8 0-12-16-20-16Z" fill="none" stroke="#fff" stroke-width="7"/>',
  target: '<circle cx="24" cy="24" r="19" fill="#fff"/><circle cx="24" cy="24" r="12" fill="#ff3d7f"/><circle cx="24" cy="24" r="5" fill="#fff"/>',
};
export const icon = (name: IconName): HTMLElement => svg('icon-art', '0 0 48 48', ICONS[name]);

export function stars(count: number): HTMLElement {
  const star = (i: number) => svg(i < count ? 'star on' : 'star', '0 0 48 48',
    '<path d="m24 3 6.3 13 14.2 2-10.3 10 2.5 14.2L24 35.4 11.3 42.2 13.8 28 3.5 18l14.2-2Z" stroke-width="3" stroke-linejoin="round"/>');
  return h('div', { class: 'stars', role: 'img', 'aria-label': `${count}/3 ★` }, star(0), star(1), star(2));
}

export function confetti(): HTMLElement {
  const el = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const hues = ['#ffd23f', '#ff3d7f', '#4fe0f2', '#7ef29d', '#ffffff'];
  for (let i = 0; i < 32; i++) {
    el.append(h('i', { style: `left:${(i * 37) % 100}%;background:${hues[i % hues.length]};animation-delay:${(i % 8) * 0.05}s;--drift:${((i % 7) - 3) * 14}px` }));
  }
  return el;
}

/** Slow drifting shapes behind every menu. */
export function ambient(): HTMLElement {
  const el = h('div', { class: 'ambient', 'aria-hidden': 'true' });
  for (let i = 0; i < 6; i++) el.append(h('i', { class: `a${i}` }));
  return el;
}

export function countUp(value: number, instant: boolean): HTMLElement {
  const el = h('strong', {}, String(value));
  if (instant || !value || matchMedia('(prefers-reduced-motion: reduce)').matches) return el;
  const start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - start) / 700));
    el.textContent = String(Math.round(value * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = '0';
  requestAnimationFrame(step);
  return el;
}
