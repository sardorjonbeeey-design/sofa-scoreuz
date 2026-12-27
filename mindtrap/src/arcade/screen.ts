import { h, button } from '../ui/dom';
import { confetti, mascot, stars } from '../ui/decor';
import { OUTLINES } from '../rendering/shapes';
import type { Feedback } from '../audio/audio';
import type { Storage } from '../services/storage';
import { track } from '../services/analytics';
import { ArcadeGame, FEVER_AT, levelConfig, rushConfig, LEVEL_COUNT, type Event } from './game';
import { advanceMissions, finishLevel, skinOf, starsFor } from './meta';
import { Fx } from './fx';
import { Music } from './music';
import { INFO, KINDS, type Art, type Choice, type Kind } from './tasks';

const PARTY = ['#ece8df', '#8f8b84'];
const PRAISE = ['CLEAN', 'SHARP', 'RUTHLESS', 'FLAWLESS'];
export const REVIVE_COST = 30;

function shape(a: Art): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-1.25 -1.25 2.5 2.5');
  const d = `M${OUTLINES[a.shape].map((p) => p.join(',')).join('L')}Z`;
  const ink = a.color === 'amber' ? 'var(--signal)' : 'var(--ink)';
  const k = (a.size ?? 1) * (a.hollow ? 0.9 : 1);
  svg.innerHTML = `<g transform="rotate(${a.rot ?? 0}) scale(${k})"><path d="${d}" fill="${a.hollow ? 'none' : ink}" stroke="${ink}" stroke-width="${a.hollow ? 0.17 : 0}" stroke-linejoin="miter"/></g>`;
  return svg;
}

function face(c: Choice): HTMLElement {
  const box = h('span', { class: 'face' });
  if (c.art) box.append(...c.art.map(shape));
  if (c.text) box.append(h('b', { style: `--k:${c.textScale ?? 1}` }, c.text));
  return box;
}

export interface ArcadeDeps {
  root: HTMLElement;
  storage: Storage;
  feedback: Feedback;
  onHome(): void;
  onPlay(level: number | null): void;
}

export class ArcadeScreen {
  private game!: ArcadeGame;
  private fx: Fx;
  private music = new Music();
  private frame = 0;
  private last = 0;
  private paused = false;
  private gone = false;
  private countdown = 1100;
  private el: HTMLElement;
  private board = h('main', { class: 'board' });
  private hud = h('header', { class: 'a-head' });
  private fuse = h('i');
  private goal = h('div', { class: 'goal' });
  private banner = h('div', { class: 'banner', 'aria-live': 'polite' });
  private overlay = h('div', { class: 'overlay', hidden: true });
  private tiles: HTMLElement[] = [];
  private press: { x: number; y: number; index: number } | null = null;
  private revived = false;
  private banked = { solved: 0, freezes: 0, fevers: 0 };
  private bestBefore: number;

  constructor(private deps: ArcadeDeps, readonly level: number | null) {
    const save = deps.storage.data;
    this.bestBefore = save.arcade.rushBest;
    this.fx = new Fx(save.settings.reducedMotion);
    this.el = h('section', { class: 'screen arcade', 'data-world': level === null ? 'rush' : String(Math.floor((level - 1) / 10)) },
      this.hud, this.goal, h('div', { class: 'fuse' }, this.fuse), this.board, this.banner, this.fx.canvas, this.overlay);
    deps.root.replaceChildren(this.el);
    this.board.addEventListener('pointerdown', (e) => this.down(e));
    this.board.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('keydown', this.key);
    document.addEventListener('visibilitychange', this.hidden);
    this.create();
    this.shout(level === null ? 'RUSH' : levelConfig(level).boss ? `TRIAL ${level}` : `LEVEL ${level}`, 'big');
    if (deps.feedback.sound) this.music.start();
    this.frame = requestAnimationFrame(this.loop);
  }

  private create(): void {
    const save = this.deps.storage.data;
    const config = this.level === null ? rushConfig() : levelConfig(this.level);
    const seen = new Set(save.arcade.seen.filter((k): k is Kind => (KINDS as readonly string[]).includes(k)));
    this.game = new ArcadeGame(config, (Math.random() * 2 ** 32) >>> 0, seen, (e) => this.on(e));
    this.music.tempo = 108 + Math.min(40, (this.level ?? 8) * 1.5);
    track('challenge_started', { id: this.level === null ? 'rush' : `level-${this.level}`, mode: 'arcade' });
    this.status();
  }

  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.music.stop();
    window.removeEventListener('keydown', this.key);
    document.removeEventListener('visibilitychange', this.hidden);
  }

  pause(): void {
    if (this.paused || this.game.phase === 'won' || this.game.phase === 'lost') return;
    this.paused = true;
    this.music.stop();
    this.show(h('h1', {}, 'PAUSED'),
      button('Resume', () => { this.paused = false; this.overlay.hidden = true; if (this.deps.feedback.sound) this.music.start(); }, 'btn primary'),
      button('Quit', () => this.deps.onHome()));
  }

  private hidden = () => {
    if (document.hidden) {
      track('app_backgrounded');
      this.pause();
    }
  };

  private key = (e: KeyboardEvent) => {
    const dir = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' }[e.key];
    if (dir && !this.paused) this.game.tap(this.game.task?.choices.findIndex((c) => c.dir === dir) ?? -1);
  };

  private down(e: PointerEvent): void {
    if (this.paused) return;
    const tile = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
    const index = tile ? Number(tile.dataset.index) : -1;
    // Arrow tasks wait for release so a swipe can start anywhere.
    if (this.game.task?.kind === 'arrow') this.press = { x: e.clientX, y: e.clientY, index };
    else if (index >= 0) this.game.tap(index);
  }

  private up(e: PointerEvent): void {
    const from = this.press;
    this.press = null;
    if (!from || this.paused) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 40) this.game.tap(from.index);
    else {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.game.tap(this.game.task.choices.findIndex((c) => c.dir === dir));
    }
  }

  private loop = (now: number) => {
    if (this.gone) return;
    const dt = this.last ? Math.min(100, Math.max(0, now - this.last)) : 0;
    this.last = now;
    if (!this.paused) {
      if (this.countdown > 0) {
        this.countdown -= dt;
        if (this.countdown <= 0) this.game.start();
      } else this.game.update(dt);
      this.fx.update(dt);
      const ratio = this.game.phase === 'play' || this.game.phase === 'intro' ? this.game.left / this.game.total : this.game.phase === 'gap' ? 0 : 1;
      this.fuse.style.transform = `scaleX(${this.countdown > 0 ? 1 : ratio})`;
      this.fuse.classList.toggle('low', ratio < 0.3 && this.game.phase === 'play');
    }
    this.frame = requestAnimationFrame(this.loop);
  };

  private status(): void {
    const g = this.game;
    this.hud.replaceChildren(
      button('❚❚', () => this.pause(), 'icon', { 'aria-label': 'Pause' }),
      h('div', { class: 'a-score' }, h('strong', {}, String(g.score)), h('small', { class: g.multiplier > 1 ? 'mult' : '' }, g.multiplier > 1 ? `×${g.multiplier}` : this.level === null ? `BEST ${this.bestBefore}` : `LEVEL ${this.level}`)),
      h('div', { class: 'hearts', role: 'img', 'aria-label': `${g.lives} lives` }, ...[0, 1, 2].map((i) => h('span', { class: i < g.lives ? 'on' : '' }, '♥'))),
    );
    const target = g.config.goal;
    const fill = target ? g.solved / target : Math.min(1, g.combo / FEVER_AT);
    this.goal.replaceChildren(
      h('i', { style: `width:${fill * 100}%` }),
      h('span', {}, target ? `${g.solved}/${target}` : g.fever ? 'FLOW ×2' : `FLOW ${g.combo}/${FEVER_AT}`),
    );
    this.el.classList.toggle('fever', g.fever);
    this.music.fever = g.fever;
  }

  private draw(): void {
    const t = this.game.task;
    this.tiles = t.choices.map((c, i) => h('button', { type: 'button', class: 'a-tile', 'data-index': i, 'aria-label': c.label, style: `--d:${i * 22}ms`, onclick: (e: MouseEvent) => { if (e.detail === 0) this.game.tap(i); } }, face(c)));
    this.board.replaceChildren(
      h('h2', { class: `ask${t.trap ? ' trap' : ''}` }, t.prompt),
      ...(t.stimulus ? [h('div', { class: `stim${t.kind === 'count' ? ' many' : ''}`, role: 'img', 'aria-label': t.stimulus.label }, face(t.stimulus))] : []),
      h('div', { class: `a-grid k-${t.kind}`, style: `--cols:${t.cols}` }, ...this.tiles),
    );
  }

  private on(e: Event): void {
    switch (e.type) {
      case 'task':
        this.draw();
        this.status();
        break;
      case 'intro':
        this.deps.storage.data.arcade.seen.push(e.kind);
        this.deps.storage.save();
        this.show(h('small', { class: 'newtag' }, 'NEW PROTOCOL'), h('h1', {}, INFO[e.kind].title), h('p', {}, INFO[e.kind].how),
          button('CONTINUE', () => { this.overlay.hidden = true; this.game.ready(); }, 'btn primary', { 'data-testid': 'trap-ok' }));
        break;
      case 'good': {
        const tile = e.index === null ? this.board : this.tiles[e.index]!;
        const r = tile.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        this.fx.burst(x, y, e.fever ? 34 : 18, PARTY);
        if (e.index !== null) tile.classList.add('hit');
        this.float(`+${e.points}`, x, y);
        if (e.index === null) this.shout('HELD', 'good');
        else if (e.combo % 4 === 0) this.shout(PRAISE[Math.min(3, e.combo / 4 - 1)]!, 'good');
        else if (e.quick && e.combo % 4 === 2) this.shout('FAST', 'good');
        this.music.hit(e.combo);
        this.buzz(12);
        this.status();
        break;
      }
      case 'bad':
        if (e.index !== null) this.tiles[e.index]?.classList.add('miss');
        for (const i of this.game.task.answer) this.tiles[i]?.classList.add('answer');
        this.shout(e.index === null ? 'TOO SLOW' : this.game.task.answer.length ? 'TRAPPED' : 'BAITED', 'bad');
        this.replay(this.el, 'shake');
        this.music.miss();
        this.buzz([60, 40, 60]);
        this.status();
        break;
      case 'fever':
        this.shout('FLOW STATE', 'big');
        this.fx.burst(window.innerWidth / 2, window.innerHeight / 3, 90, PARTY);
        this.music.fanfare();
        break;
      case 'won':
      case 'lost':
        this.end(e.type === 'won');
    }
  }

  private buzz(pattern: number | number[]): void {
    if (this.deps.feedback.haptics && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  }

  private replay(el: HTMLElement, cls: string): void {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  private shout(text: string, kind: 'good' | 'bad' | 'big'): void {
    this.banner.textContent = text;
    this.banner.className = `banner ${kind}`;
    this.replay(this.banner, 'go');
  }

  private float(text: string, x: number, y: number): void {
    const el = h('div', { class: 'float', style: `left:${x}px;top:${y}px` }, text);
    this.el.append(el);
    setTimeout(() => el.remove(), 700);
  }

  private end(won: boolean): void {
    const g = this.game;
    const save = this.deps.storage.data;
    const a = save.arcade;
    this.music.stop();
    let coins = 0;
    if (won && this.level !== null) coins = finishLevel(save, this.level, g.lives);
    if (this.level === null) {
      coins = Math.floor(g.score / 40);
      a.coins += coins;
      a.rushBest = Math.max(a.rushBest, g.score);
      if (this.revived) coins = 0;
    }
    // Count only what is new since the last end card, so a revive is not counted twice.
    const done = advanceMissions(save, {
      solved: g.solved - this.banked.solved, freezes: g.freezes - this.banked.freezes, fevers: g.fevers - this.banked.fevers,
      maxCombo: g.maxCombo, score: g.score, rush: this.level === null, won,
    });
    this.banked = { solved: g.solved, freezes: g.freezes, fevers: g.fevers };
    this.deps.storage.save();
    track(won ? 'challenge_completed' : 'challenge_failed', { id: this.level === null ? 'rush' : `level-${this.level}` });

    const skin = skinOf(a.skin);
    const nodes: (HTMLElement | null)[] = [];
    if (won) {
      this.music.fanfare();
      if (!save.settings.reducedMotion) nodes.push(confetti());
      nodes.push(h('h1', { class: 'end-title win' }, this.level! % 5 === 0 ? 'TRIAL PASSED' : 'CLEARED'), stars(starsFor(g.lives)), mascot('happy', 'mid', skin));
    } else if (this.level !== null) {
      nodes.push(mascot('sad', 'mid', skin), h('h1', { class: 'end-title' }, 'NOT YET'),
        h('p', { class: 'near' }, `${g.config.goal! - g.solved} short of level ${this.level}`));
    } else {
      const gap = this.bestBefore - g.score;
      nodes.push(mascot(gap < 0 ? 'happy' : 'sad', 'mid', skin), h('h1', { class: `end-title${gap < 0 ? ' win' : ''}` }, gap < 0 ? 'NEW RECORD' : 'TRAPPED'),
        h('div', { class: 'score' }, h('strong', {}, String(g.score))),
        h('p', { class: 'near' }, gap < 0 ? `You beat your best by ${-gap}` : gap === 0 ? 'Tied your best!' : `Only ${gap} points from your best`));
    }
    const metric = (label: string, value: string) => h('div', { class: 'stat' }, h('small', {}, label), h('strong', {}, value));
    nodes.push(h('div', { class: 'stats' },
      metric('Avg reaction', g.avgReactionMs ? `${(g.avgReactionMs / 1000).toFixed(2)}s` : '–'),
      metric('Accuracy', `${Math.round(g.accuracy * 100)}%`)));
    nodes.push(coins ? h('p', { class: 'points' }, `+${coins} ◈`) : null, ...done.map((d) => h('p', { class: 'mission-done' }, `✔ ${d}`)));
    if (won) {
      const next = Math.min(LEVEL_COUNT, this.level! + 1);
      nodes.push(button('NEXT LEVEL', () => this.deps.onPlay(next), 'btn primary', { 'data-testid': 'next-level' }));
    } else {
      if (!this.revived && a.coins >= REVIVE_COST && g.solved >= 3) {
        nodes.push(button(`CONTINUE  ·  ${REVIVE_COST} ◈`, () => {
          a.coins -= REVIVE_COST;
          this.deps.storage.save();
          this.revived = true;
          this.overlay.hidden = true;
          g.revive();
          if (this.deps.feedback.sound) this.music.start();
          this.status();
        }, 'btn gold', { 'data-testid': 'revive' }));
      }
      nodes.push(button('TRY AGAIN', () => this.deps.onPlay(this.level), 'btn primary', { 'data-testid': 'again' }));
    }
    nodes.push(button('Home', () => this.deps.onHome(), 'link', { 'data-testid': 'arcade-home' }));
    // Short beat so the last hit or miss is seen.
    setTimeout(() => { if (!this.gone) this.show(...nodes.filter((n): n is HTMLElement => !!n)); }, 650);
  }

  private show(...nodes: HTMLElement[]): void {
    this.overlay.replaceChildren(h('div', { class: 'sheet', role: 'dialog' }, ...nodes));
    this.overlay.hidden = false;
  }

  debug() {
    return { phase: this.game.phase, task: this.countdown > 0 ? null : this.game.task, solved: this.game.solved, score: this.game.score };
  }
}
