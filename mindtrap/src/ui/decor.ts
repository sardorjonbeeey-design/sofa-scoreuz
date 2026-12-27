import { h } from './dom';

/** Dot, the companion: an original round sprite used in onboarding and results only. */
export function dot(mood: 'happy' | 'think' = 'happy'): HTMLElement {
  const el = h('span', { class: `mascot ${mood}`, 'aria-hidden': 'true' });
  const mouth = mood === 'happy' ? 'M17 28q7 7 14 0' : 'M18 31h12';
  el.innerHTML = `<svg viewBox="0 0 48 48"><path d="M24 3 43 14v20L24 45 5 34V14Z" fill="#55D6E8"/><circle cx="17" cy="21" r="3.5" fill="#0B1020"/><circle cx="31" cy="21" r="3.5" fill="#0B1020"/><path d="${mouth}" stroke="#0B1020" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  return el;
}

/** Slow drifting outlines behind the home screen. */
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
