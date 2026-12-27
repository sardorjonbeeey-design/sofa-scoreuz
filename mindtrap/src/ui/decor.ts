import { h } from './dom';

const svg = (cls: string, box: string, body: string): HTMLElement => {
  const el = h('span', { class: cls, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="${box}">${body}</svg>`;
  return el;
};

/** The Trap Core mark, tinted by the chosen accent. */
export function mascot(mood: 'happy' | 'sad' = 'happy', size = '', skin?: { main: string }): HTMLElement {
  const color = mood === 'sad' ? 'var(--signal)' : (skin?.main ?? 'var(--accent)');
  return svg(`mascot ${size}`, '0 0 100 100',
    `<g fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"><path d="M50 6 88 28v44L50 94 12 72V28Z"/><path d="M50 6v26M88 72 66 60M12 72l22-12"/></g><path d="M50 32 68 50 50 68 32 50Z" fill="${color}"/>`);
}

export type IconName = 'bolt' | 'calendar' | 'infinity' | 'target';
const ICONS: Record<IconName, string> = {
  bolt: '<path d="M28 4 10 28h11l-3 16 20-26H26Z" fill="currentColor"/>',
  calendar: '<path d="M8 11h32v30H8zM8 20h32M16 5v10M32 5v10" fill="none" stroke="currentColor" stroke-width="3"/>',
  infinity: '<path d="M14 16c-11 0-11 16 0 16 8 0 12-16 20-16 11 0 11 16 0 16-8 0-12-16-20-16Z" fill="none" stroke="currentColor" stroke-width="3"/>',
  target: '<g fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="9"/></g>',
};
export const icon = (name: IconName): HTMLElement => svg('icon-art', '0 0 48 48', ICONS[name]);

export function stars(count: number): HTMLElement {
  const star = (i: number) => svg(i < count ? 'star on' : 'star', '0 0 48 48',
    '<path d="m24 3 6.3 13 14.2 2-10.3 10 2.5 14.2L24 35.4 11.3 42.2 13.8 28 3.5 18l14.2-2Z" stroke-width="3" stroke-linejoin="round"/>');
  return h('div', { class: 'stars', role: 'img', 'aria-label': `${count}/3 ★` }, star(0), star(1), star(2));
}

/** Celebration is left to type and sound; kept as a single hairline sweep. */
export function confetti(): HTMLElement {
  return h('div', { class: 'sweep', 'aria-hidden': 'true' });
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
