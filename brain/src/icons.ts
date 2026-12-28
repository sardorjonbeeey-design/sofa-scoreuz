/** Original line icons for the five games. */
const PATHS: Record<string, string> = {
  shadow: '<circle cx="7" cy="6" r="3" fill="currentColor"/><path d="M11 12h8M9 19h12"/><path d="M9 9l4 3M5 9.5L9 19" opacity=".55"/>',
  line: '<path d="M5 6h14v6H5v6h14"/><circle cx="5" cy="6" r="2.2" fill="currentColor"/>',
  arrow: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12h8M12.5 8l4 4-4 4"/>',
  beam: '<path d="M3 17h9V7h9"/><path d="M8.5 20.5l7-7M8.5 10.5l7-7" opacity=".55"/>',
  tube: '<path d="M8 3h8M9 3v14a3 3 0 0 0 6 0V3"/><path d="M9 11h6M9 15h6"/>',
  memory: '<rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor"/>',
};

export function icon(name: string): HTMLElement {
  const el = document.createElement('i');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
  return el;
}
