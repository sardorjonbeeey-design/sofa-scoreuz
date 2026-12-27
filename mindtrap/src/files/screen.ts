import { h, button } from '../ui/dom';
import type { Feedback } from '../audio/audio';
import type { Storage } from '../services/storage';
import { track } from '../services/analytics';
import { FILES, flipH, flipV, normalise, shift, stack, type Evidence } from './cases';

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const hintsUsed = (s: Storage, i: number) => Number(s.data.files.hints[i] ?? 0);
export const rating = (hints: number) => Math.max(0, 3 - hints);

export function shelf(storage: Storage, open: (index: number) => void): HTMLElement[] {
  const solved = storage.data.files.solved;
  const next = Math.min(solved, FILES.length - 1);
  return [
    h('p', { class: 'tagline' }, 'A MAN VANISHED. EVERY FILE IS LOCKED.'),
    h('button', { type: 'button', class: 'hero', 'data-testid': 'open-next', onclick: () => open(next) },
      h('span', { class: 'hero-title' }, solved >= FILES.length ? 'CASE SOLVED' : `FILE ${ROMAN[next]}`), h('small', {}, FILES[next]!.title)),
    h('div', { class: 'shelf' }, ...FILES.map((f, i) => {
      const done = i < solved;
      const locked = i > solved;
      return h('button', { type: 'button', class: `folder${done ? ' done' : ''}`, disabled: locked, 'data-testid': `file-${i}`,
        'aria-label': `File ${ROMAN[i]}${locked ? ', locked' : `, ${f.title}${done ? ', solved' : ''}`}`, onclick: () => open(i) },
        h('b', {}, ROMAN[i]!), h('span', {}, locked ? 'Sealed' : f.title), h('small', {}, done ? '●'.repeat(rating(hintsUsed(storage, i))) || '✓' : ''));
    })),
  ];
}

function clockFace(hour: number, minute: number): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0 -44V-${i % 3 ? 39 : 35}" transform="rotate(${i * 30})"/>`).join('');
  svg.innerHTML = `<g fill="none" stroke="currentColor"><circle r="46" stroke-width="2"/><g stroke-width="2">${ticks}</g>` +
    `<path d="M0 0V-24" stroke-width="6" transform="rotate(${hour * 30})"/><path d="M0 0V-38" stroke-width="2" transform="rotate(${minute * 6})"/></g>`;
  return svg;
}

const pixels = (rows: string[]) =>
  h('div', { class: 'plate', style: `--w:${rows[0]!.length}`, role: 'img', 'aria-label': rows.map((r) => r.replace(/1/g, '#').replace(/0/g, '.')).join(' / ') },
    ...[...rows.join('')].map((v) => h('i', { class: v === '1' ? 'on' : '' })));

/** Each widget keeps its own throwaway state and redraws itself. */
function widget(e: Evidence): HTMLElement {
  const box = h('div', { class: 'exhibit' });
  const draw = (...nodes: (Node | string)[]) => box.replaceChildren(h('h2', {}, e.title), ...nodes);
  switch (e.kind) {
    case 'note':
      draw(...e.lines.map((l) => h('p', {}, l)));
      break;
    case 'halves': {
      const joined: string[] = [];
      let held = -1;
      const render = () => {
        const used = new Set(joined.join('+').split('+'));
        draw(
          h('div', { class: 'chips' }, ...e.pieces.filter((p) => !used.has(p)).map((p) => {
            const i = e.pieces.indexOf(p);
            return button(p, () => {
              if (held < 0 || held === i) held = held === i ? -1 : i;
              else {
                joined.push(`${e.pieces[held]}+${p}`);
                held = -1;
              }
              render();
            }, i === held ? 'chip on' : 'chip');
          })),
          h('p', { class: 'muted' }, 'Tap two scraps to join them. Tap a joined word to split it.'),
          h('div', { class: 'chips' }, ...joined.map((w, k) => button(w.replace('+', ''), () => { joined.splice(k, 1); render(); }, 'chip joined'))),
        );
      };
      render();
      break;
    }
    case 'clocks':
      draw(h('div', { class: 'clocks' }, ...e.clocks.map((c) =>
        h('figure', { 'aria-label': `${c.room} clock, ${c.hour}:${String(c.minute).padStart(2, '0')}` }, clockFace(c.hour, c.minute), h('figcaption', {}, c.room)))));
      break;
    case 'plates': {
      let over = false;
      let mirrored = false;
      let flipped = false;
      const render = () => {
        let b = e.b;
        if (mirrored) b = flipH(b);
        if (flipped) b = flipV(b);
        draw(
          ...(over ? [h('small', {}, 'B laid over A'), pixels(stack(e.a, b))] : [h('small', {}, 'Plate A'), pixels(e.a), h('small', {}, 'Plate B'), pixels(b)]),
          h('div', { class: 'tools' },
            button(over ? 'Separate' : 'Overlay', () => { over = !over; render(); }, 'btn', { 'data-testid': 'overlay' }),
            button('Mirror B', () => { mirrored = !mirrored; render(); }, 'btn', { 'data-testid': 'mirror' }),
            button('Flip B', () => { flipped = !flipped; render(); }, 'btn', { 'data-testid': 'flip' })),
        );
      };
      render();
      break;
    }
    case 'route': {
      let path: number[] = [];
      const size = e.grid.length;
      const letters = e.grid.join('');
      const render = () => draw(
        h('div', { class: 'streets', style: `--n:${size}` }, ...[...letters].map((ch, i) =>
          button(i === e.start ? '◉' : ch, () => { path = path.includes(i) ? path.filter((x) => x !== i) : [...path, i]; render(); },
            `gc${path.includes(i) ? ' trap' : ''}${i === e.start ? ' raven' : ''}`,
            { 'aria-label': i === e.start ? 'The raven, start' : `Row ${Math.floor(i / size) + 1} column ${(i % size) + 1}: ${ch}` }))),
        h('p', { class: 'muted' }, 'North is up. Tap lamps to note their letters.'),
        h('p', { class: 'collected' }, path.map((i) => letters[i]).join(' ') || '—'),
      );
      render();
      break;
    }
    case 'wheel': {
      let by = 0;
      const render = () => draw(
        h('p', { class: 'cipher' }, shift(e.cipher, -by)),
        h('div', { class: 'tools' },
          button('⟲ Back', () => { by = (by + 1) % 26; render(); }, 'btn', { 'data-testid': 'wheel-back' }),
          h('span', { class: 'chip' }, `Turned ${by}`),
          button('Forward ⟳', () => { by = (by + 25) % 26; render(); }, 'btn')),
      );
      render();
      break;
    }
    case 'glyphs':
      draw(h('p', { class: 'glyphs' }, e.message.join(' ')));
      break;
    case 'switches': {
      const on = e.labels.map(() => false);
      const render = () => {
        const lamps = Array.from({ length: 6 }, (_, l) => e.wires.filter((w, s) => on[s] && w.includes(l)).length % 2 === 1);
        draw(
          h('div', { class: 'lamps', role: 'img', 'aria-label': `${lamps.filter(Boolean).length} of 6 lamps lit` }, ...lamps.map((lit, l) => h('i', { class: lit ? 'on' : '' }, String(l + 1)))),
          h('div', { class: 'switches' }, ...e.labels.map((label, s) =>
            h('button', { type: 'button', class: `switch${on[s] ? ' on' : ''}`, 'aria-pressed': String(on[s]), 'data-testid': `switch-${s}`, onclick: () => { on[s] = !on[s]; render(); } },
              h('b', {}, label), h('small', {}, e.wires[s]!.map((l) => l + 1).join('·'))))),
        );
      };
      render();
      break;
    }
  }
  return box;
}

export class FileScreen {
  private overlay = h('div', { class: 'overlay', hidden: true });
  private note = h('p', { class: 'muted', 'aria-live': 'polite' });
  private hintBox = h('div', { class: 'hints' });

  constructor(private deps: { root: HTMLElement; storage: Storage; feedback: Feedback; onBack(): void; open(i: number): void }, readonly index: number) {
    const file = FILES[index]!;
    const input = h('input', { type: 'text', class: 'password', placeholder: 'PASSWORD', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 12, 'aria-label': 'Password', 'data-testid': 'password' });
    const form = h('form', { class: 'lock' }, input, h('button', { type: 'submit', class: 'btn primary', 'data-testid': 'unlock' }, 'Unlock'));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      this.attempt(input);
    });
    const tabs = h('div', { class: 'chips', role: 'tablist' });
    const stage = h('div', {});
    // Exhibits are built once so half-finished work survives switching between them.
    const exhibits = file.evidence.map(widget);
    const show = (k: number) => {
      tabs.replaceChildren(...file.evidence.map((e, i) => button(e.title, () => show(i), i === k ? 'chip on' : 'chip', { role: 'tab', 'aria-selected': String(i === k), 'data-testid': `exhibit-${i}` })));
      stage.replaceChildren(exhibits[k]!);
    };
    show(0);
    this.drawHints();
    deps.root.replaceChildren(h('section', { class: 'screen' },
      h('header', { class: 'top' }, button('‹', () => deps.onBack(), 'icon', { 'aria-label': 'Back' }), h('h1', {}, `File ${ROMAN[index]}`), h('span')),
      h('main', { class: 'content file' },
        h('h2', {}, file.title), h('p', { class: 'muted' }, file.brief), tabs, stage, form, this.note, this.hintBox),
      this.overlay));
    track('challenge_started', { id: `file-${index + 1}`, mode: 'files' });
  }

  private drawHints(): void {
    const file = FILES[this.index]!;
    const used = hintsUsed(this.deps.storage, this.index);
    this.hintBox.replaceChildren(
      ...file.hints.slice(0, used).map((t) => h('p', { class: 'dot-hint' }, t)),
      ...(used < 3 ? [button(used === 2 ? 'Reveal the password' : `Hint ${used + 1} of 3`, () => {
        const h2 = this.deps.storage.data.files.hints.padEnd(FILES.length, '0');
        this.deps.storage.data.files.hints = h2.slice(0, this.index) + (used + 1) + h2.slice(this.index + 1);
        this.deps.storage.save();
        this.drawHints();
      }, 'link', { 'data-testid': 'file-hint' })] : []),
    );
  }

  private attempt(input: HTMLInputElement): void {
    const file = FILES[this.index]!;
    const guess = normalise(input.value);
    if (!guess) return;
    if (guess !== file.answer) {
      this.note.textContent = 'The lock does not move.';
      input.classList.remove('wrong');
      void input.offsetWidth;
      input.classList.add('wrong');
      this.deps.feedback.play('bad');
      return;
    }
    const data = this.deps.storage.data.files;
    if (this.index === data.solved) data.solved++;
    this.deps.storage.save();
    this.deps.feedback.play('good');
    track('challenge_completed', { id: `file-${this.index + 1}` });
    input.blur();
    const last = this.index === FILES.length - 1;
    this.overlay.replaceChildren(h('div', { class: 'sheet', role: 'dialog' },
      h('h1', {}, last ? 'The truth' : 'Unlocked'),
      h('p', { class: 'cipher' }, file.answer),
      h('p', { class: 'muted' }, last ? 'He did not vanish. He went to light the one lamp nobody else would: the one over the vault where the harbour’s records were buried.' : `${FILES[this.index + 1]!.title} is now open.`),
      last ? button('Back to the files', () => this.deps.onBack(), 'btn primary', { 'data-testid': 'next-file' })
        : button('Next file', () => this.deps.open(this.index + 1), 'btn primary', { 'data-testid': 'next-file' }),
      button('Home', () => this.deps.onBack(), 'link')));
    this.overlay.hidden = false;
  }
}
