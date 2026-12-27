type Child = Node | string;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (value === false) continue;
    else el.setAttribute(key === 'class' ? 'class' : key, value === true ? '' : String(value));
  }
  el.append(...children);
  return el;
}

export const button = (label: string, onclick: () => void, cls: string, extra: Record<string, unknown> = {}) =>
  h('button', { type: 'button', class: cls, onclick, ...extra }, label);
