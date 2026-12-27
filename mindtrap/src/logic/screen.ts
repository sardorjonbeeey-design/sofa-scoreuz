import { h, button } from '../ui/dom';
import { dateKey, daysBetween } from '../data/daily';
import { hashString } from '../engine/rng';
import type { Feedback } from '../audio/audio';
import type { Storage, SaveData } from '../services/storage';
import { track } from '../services/analytics';
import { Case, MAX_MISTAKES, type CaseSnapshot } from './case';
import { TIERS, type Tier } from './puzzle';

export const dailyCaseSeed = (day: string): number => hashString(`mindtrap-liar-grid:${day}`);
export const clock = (ms: number): string => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export function savedCase(save: SaveData): CaseSnapshot | null {
  try {
    const s = JSON.parse(save.logic.current) as CaseSnapshot;
    return s.tier in TIERS ? s : null;
  } catch {
    return null;
  }
}

/** Book a solved case: best time per tier and the daily streak. */
export function recordSolve(save: SaveData, c: Case): boolean {
  const l = save.logic;
  l.solved[c.tier]++;
  const best = l.best[c.tier];
  const record = c.hints === 0 && (!best || c.ms < best);
  if (record) l.best[c.tier] = Math.round(c.ms);
  if (c.daily && l.dailyDay !== c.daily) {
    l.streak = l.dailyDay && daysBetween(l.dailyDay, c.daily) === 1 ? l.streak + 1 : 1;
    l.dailyDay = c.daily;
  }
  return record;
}

export function lobby(storage: Storage, actions: { open(c: Case): void; arcade(): void; settings(): void; how(): void }): HTMLElement[] {
  const save = storage.data;
  const l = save.logic;
  const today = dateKey();
  const current = savedCase(save);
  const fresh = (tier: Tier) => actions.open(new Case(tier, (Math.random() * 2 ** 32) >>> 0));
  return [
    h('p', { class: 'tagline' }, 'ONE SENSOR IS LYING. FIND IT.'),
    ...(current
      ? [h('button', { type: 'button', class: 'hero', 'data-testid': 'resume', onclick: () => actions.open(Case.restore(current)) },
          h('span', { class: 'hero-title' }, 'CONTINUE'), h('small', {}, `${TIERS[current.tier].name} · ${clock(current.ms)}`))]
      : []),
    h('button', { type: 'button', class: current ? 'case-row' : 'hero', 'data-testid': 'daily-case', onclick: () => actions.open(new Case('expert', dailyCaseSeed(today), today)) },
      h('span', { class: current ? '' : 'hero-title' }, 'DAILY CASE'),
      h('small', {}, l.dailyDay === today ? `Solved · ${l.streak} day streak` : l.streak && daysBetween(l.dailyDay, today) === 1 ? `Keep your ${l.streak} day streak` : today)),
    ...(Object.keys(TIERS) as Tier[]).map((tier) => {
      const t = TIERS[tier];
      return h('button', { type: 'button', class: 'case-row', 'data-testid': `tier-${tier}`, onclick: () => fresh(tier) },
        h('span', {}, t.name),
        h('small', {}, `${t.size}×${t.size}${tier === 'master' ? ' · fewest clues' : ''} · ${l.solved[tier]} solved${l.best[tier] ? ` · best ${clock(l.best[tier])}` : ''}`));
    }),
    h('div', { class: 'duo' }, button('How it works', actions.how, 'btn'), button('Settings', actions.settings, 'btn', { 'aria-label': 'Settings' })),
    button('Arcade & classic modes', actions.arcade, 'link', { 'data-testid': 'arcade' }),
  ];
}

export const rules = (): HTMLElement[] => [
  h('h1', {}, 'The rules'),
  h('p', {}, 'Traps are hidden in the grid. Every row and every column holds the same number of them.'),
  h('p', {}, 'A numbered sensor counts the traps touching it, diagonals included. A sensor is never a trap.'),
  h('p', {}, 'Exactly one sensor shows a false number.'),
  h('p', { class: 'muted' }, 'Tap an empty cell: trap, then safe, then clear. Tap a sensor to accuse it. Mark every trap, accuse the liar, then submit. There is exactly one solution.'),
];

export class CaseScreen {
  private timer: ReturnType<typeof setInterval>;
  private last = Date.now();
  private note = h('p', { class: 'muted', 'aria-live': 'polite' });
  private time = h('span', { class: 'chip' });
  private body = h('main', { class: 'content case' });
  private overlay = h('div', { class: 'overlay', hidden: true });

  constructor(private deps: { root: HTMLElement; storage: Storage; feedback: Feedback; onBack(): void; onNext(tier: Tier): void }, readonly game: Case) {
    deps.root.replaceChildren(h('section', { class: 'screen case-screen' },
      h('header', { class: 'top' }, button('‹', () => deps.onBack(), 'icon', { 'aria-label': 'Back' }),
        h('h1', {}, game.daily ? 'Daily case' : TIERS[game.tier].name), button('?', () => this.sheet(...rules(), button('Continue', () => this.close(), 'btn primary', { 'data-testid': 'rules-ok' })), 'icon', { 'aria-label': 'Rules' })),
      this.body, this.overlay));
    this.draw();
    this.persist();
    this.timer = setInterval(() => this.tick(), 500);
    document.addEventListener('visibilitychange', this.hidden);
    if (!deps.storage.data.logic.seenRules) {
      deps.storage.data.logic.seenRules = true;
      deps.storage.save();
      this.sheet(...rules(), button('Start', () => this.close(), 'btn primary', { 'data-testid': 'rules-ok' }));
    }
    track('challenge_started', { id: `liar-${game.tier}`, mode: 'logic' });
  }

  dispose(): void {
    this.tick();
    this.persist();
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.hidden);
  }

  private hidden = () => {
    this.tick();
    this.persist();
  };

  private tick(): void {
    const now = Date.now();
    // Time does not count while the app is in the background or a sheet covers the board.
    if (!document.hidden && !this.game.done && this.overlay.hidden) this.game.ms += Math.min(2000, now - this.last);
    this.last = now;
    this.time.textContent = clock(this.game.ms);
  }

  private persist(): void {
    this.deps.storage.data.logic.current = this.game.done ? '' : JSON.stringify(this.game.snapshot());
    this.deps.storage.save();
  }

  private act(change: () => void): void {
    this.tick();
    change();
    this.note.textContent = '';
    this.deps.feedback.play('tap');
    this.persist();
    this.draw();
  }

  private draw(): void {
    const g = this.game;
    const { size, perLine, sensors, traps } = g.puzzle;
    const line = (cells: number[], label: string) => {
      const n = cells.filter((i) => g.marks[i] === 1).length;
      return h('span', { class: `line${n === perLine ? ' full' : n > perLine ? ' over' : ''}`, 'aria-label': `${label}: ${n} of ${perLine} traps marked` }, `${n}/${perLine}`);
    };
    const range = Array.from({ length: size }, (_, i) => i);
    const cells: HTMLElement[] = [];
    for (const r of range) {
      for (const c of range) {
        const i = r * size + c;
        const sensor = sensors.find((s) => s.cell === i);
        const mark = g.marks[i]!;
        const accused = g.accused === i;
        const what = sensor ? `sensor ${sensor.value}${accused ? ', accused of lying' : ''}` : mark === 1 ? 'marked trap' : mark === 2 ? 'marked safe' : 'empty';
        cells.push(h('button', {
          type: 'button', 'data-cell': i, disabled: !!g.done,
          class: `gc${sensor ? ' sensor' : ''}${accused ? ' accused' : ''}${mark === 1 ? ' trap' : ''}${mark === 2 ? ' safe' : ''}`,
          'aria-label': `Row ${r + 1} column ${c + 1}: ${what}`,
          onclick: () => this.act(() => g.tap(i)),
        }, sensor ? String(sensor.value) : mark === 1 ? '◆' : mark === 2 ? '·' : ''));
      }
      cells.push(line(range.map((c) => r * size + c), `Row ${r + 1}`));
    }
    for (const c of range) cells.push(line(range.map((r) => r * size + c), `Column ${c + 1}`));
    this.time.textContent = clock(g.ms);
    this.body.replaceChildren(
      h('div', { class: 'status' }, this.time, h('span', { class: 'chip' }, `Traps ${g.placed}/${traps.length}`), h('span', { class: 'chip' }, `Strikes ${g.mistakes}/${MAX_MISTAKES}`)),
      h('p', { class: 'muted' }, `${perLine} trap${perLine > 1 ? 's' : ''} in every row and column. One sensor lies.`),
      h('div', { class: 'grid', style: `--n:${size}` }, ...cells),
      this.note,
      h('div', { class: 'tools' },
        button('Undo', () => this.act(() => g.undo()), 'btn', { 'data-testid': 'undo' }),
        button('Clear', () => this.act(() => g.clear()), 'btn'),
        button('Hint', () => this.act(() => void g.hint()), 'btn', { 'data-testid': 'hint' })),
      button('Submit verdict', () => this.submit(), 'btn primary', { 'data-testid': 'submit' }),
    );
  }

  private submit(): void {
    const g = this.game;
    this.tick();
    const verdict = g.submit();
    if (verdict === 'count' || verdict === 'accuse') {
      this.note.textContent = verdict === 'count' ? `Mark exactly ${g.puzzle.traps.length} traps first.` : 'Accuse one sensor first.';
      return;
    }
    if (verdict === 'over') return;
    let record = false;
    if (verdict === 'solved') record = recordSolve(this.deps.storage.data, g);
    this.deps.feedback.play(verdict === 'solved' ? 'good' : 'bad');
    this.persist();
    this.draw();
    if (verdict === 'wrong') {
      this.note.textContent = 'The evidence contradicts that. Check it again.';
      return;
    }
    track(verdict === 'solved' ? 'challenge_completed' : 'challenge_failed', { id: `liar-${g.tier}` });
    const stat = (label: string, value: string) => h('div', { class: 'stat' }, h('small', {}, label), h('strong', {}, value));
    this.sheet(
      h('h1', {}, verdict === 'solved' ? 'Case closed' : 'Case lost'),
      h('div', { class: 'stats' }, stat('Time', clock(g.ms)), stat('Strikes', String(g.mistakes)), stat('Hints', String(g.hints)),
        g.daily ? stat('Streak', `${this.deps.storage.data.logic.streak} d`) : stat('Level', TIERS[g.tier].name)),
      ...(record ? [h('p', { class: 'points' }, 'New best time')] : []),
      button('New case', () => this.deps.onNext(g.tier), 'btn primary', { 'data-testid': 'next-case' }),
      button('See the board', () => this.close(), 'btn'),
      button('Home', () => this.deps.onBack(), 'link'));
  }

  private sheet(...nodes: HTMLElement[]): void {
    this.tick();
    this.overlay.replaceChildren(h('div', { class: 'sheet', role: 'dialog' }, ...nodes));
    this.overlay.hidden = false;
  }

  private close(): void {
    this.overlay.hidden = true;
    this.last = Date.now();
  }

  debug() {
    return { traps: this.game.puzzle.traps, liar: this.game.puzzle.liar, done: this.game.done, marks: this.game.marks.join(''), seed: this.game.seed };
  }
}
