/** Original line icons for the five games. */
const PATHS: Record<string, string> = {
  shadow: '<circle cx="7" cy="6" r="3" fill="currentColor"/><path d="M11 12h8M9 19h12"/><path d="M9 9l4 3M5 9.5L9 19" opacity=".55"/>',
  line: '<path d="M5 6h14v6H5v6h14"/><circle cx="5" cy="6" r="2.2" fill="currentColor"/>',
  arrow: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12h8M12.5 8l4 4-4 4"/>',
  beam: '<path d="M3 17h9V7h9"/><path d="M8.5 20.5l7-7M8.5 10.5l7-7" opacity=".55"/>',
  tube: '<path d="M8 3h8M9 3v14a3 3 0 0 0 6 0V3"/><path d="M9 11h6M9 15h6"/>',
  memory: '<rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor"/>',
};

/** Filled icons for the interface, so it looks the same on every phone. */
const INK = '#2b2350';
const solid = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
const UI: Record<string, string> = {
  heart: solid('M12 21C5 16 3 12.5 3 9a4.6 4.6 0 0 1 9-1.6A4.6 4.6 0 0 1 21 9c0 3.5-2 7-9 12Z', '#ff4d6d'),
  coin: '<circle cx="12" cy="12" r="9.5" fill="#ffc93c" stroke="#2b2350" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" fill="#ffe27a" stroke="#d98b00" stroke-width="1.6"/>',
  bulb: solid('M12 2.500a6.5 6.5 0 0 1 3.5 12v3h-7v-3A6.5 6.5 0 0 1 12 2.500Z', '#ffe14d') + '<path d="M9.5 21h5" stroke="#2b2350" stroke-width="2.2" stroke-linecap="round"/>',
  gift: solid('M4 11h16v10H4Z', '#ff5d8f') + solid('M3 7h18v4H3Z', '#ff85ab') + solid('M10.5 7h3v14h-3Z', '#ffd23f') + solid('M12 7C5 8 6 1 12 6c6-5 7 2 0 1Z', '#ffd23f'),
  wheel: '<circle cx="12" cy="12" r="9.5" fill="#ffd23f" stroke="#2b2350" stroke-width="1.8"/><path d="M12 12V2.500A9.5 9.5 0 0 1 21.5 12Z" fill="#ff5d8f"/><path d="M12 12v9.500A9.5 9.5 0 0 1 2.5 12Z" fill="#4fd8c4"/><circle cx="12" cy="12" r="2.5" fill="#fff" stroke="#2b2350" stroke-width="1.6"/>',
  home: solid('M3 11 12 3l9 8v10h-6v-6H9v6H3Z', '#ff9f43'),
  trophy: solid('M7 3h10v6a5 5 0 0 1-10 0Z', '#ffc93c') + '<path d="M7 5H4c0 3 1.5 4.5 3.5 4.500M17 5h3c0 3-1.5 4.5-3.5 4.500M12 14v4M8 21h8" fill="none" stroke="#2b2350" stroke-width="2" stroke-linecap="round"/>',
  play: solid('M7 4l13 8-13 8Z', '#fff'),
  lock: solid('M5 11h14v10H5Z', '#c9c4e4') + '<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#2b2350" stroke-width="2.2"/>',
  star: solid('M12 2.500l2.9 6 6.6.900-4.8 4.6 1.2 6.500L12 17.400l-5.9 3.1 1.2-6.500L2.5 9.400l6.6-.900Z', '#ffd23f'),
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="#2b2350" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
  restart: '<path d="M19 12a7 7 0 1 1-2.2-5.100M18 3v5h-5" fill="none" stroke="#2b2350" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  sound: solid('M4 9h4l5-4v14l-5-4H4Z', '#6c5ce7') + '<path d="M16.5 8.500a5 5 0 0 1 0 7" fill="none" stroke="#2b2350" stroke-width="2" stroke-linecap="round"/>',
  mute: solid('M4 9h4l5-4v14l-5-4H4Z', '#b7b2d0') + '<path d="M16 9.500l5 5M21 9.500l-5 5" fill="none" stroke="#2b2350" stroke-width="2" stroke-linecap="round"/>',
};

export function ui(name: string, size = 26): HTMLElement {
  const el = document.createElement('i');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}">${UI[name]}</svg>`;
  return el;
}

export function icon(name: string): HTMLElement {
  const el = document.createElement('i');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
  return el;
}
