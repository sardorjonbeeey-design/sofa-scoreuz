import { ChallengeRunner, type View } from '../engine/runner';
import { Session } from '../engine/session';
import type { Color, Family, Item, Scene, Step } from '../engine/types';
import { TITLES } from '../data/definitions';
import { dateKey } from '../data/daily';
import { t } from '../i18n';
import { track } from '../services/analytics';
import { applyOutcome, applySession, type AchievementId, type SessionResult } from '../services/progress';
import { getStage } from '../rendering/stageRenderer';
import type { Feedback } from '../audio/audio';
import type { Storage } from '../services/storage';
import { button, h } from './dom';
import { confetti, mascot } from './decor';
import { itemContent, paintGlyphs } from './visuals';

export interface PlayDeps {
  root: HTMLElement;
  storage: Storage;
  feedback: Feedback;
  onDone(session: Session, result: SessionResult | null, unlocked: AchievementId[]): void;
  onExit(): void;
  onRetry(): void;
}

/** Family tint: identity only, never needed to find an answer. */
const ACCENT: Record<Family, Color> = { observe: 'cyan', react: 'amber', remember: 'lime', adapt: 'white', think: 'cyan' };

const INPUT_LOCK_MS = 160;
const SWIPE_PX = 40;

export class PlayController {
  private runner: ChallengeRunner | null = null;
  private unlocked: AchievementId[] = [];
  private advance: ReturnType<typeof setTimeout> | null = null;
  private ticker: ReturnType<typeof setInterval>;
  private stageEl = h('div', { class: 'stage-inner' });
  private head = h('header', { class: 'play-head' });
  private bar = h('i');
  private clock = h('span', { class: 'clock' });
  private overlay = h('div', { class: 'overlay', hidden: true });
  private lockedUntil = 0;
  private renderKey = '';
  private screenEl!: HTMLElement;
  private lastPainted = '';
  private swipeFrom: { x: number; y: number; index: number } | null = null;
  private disposed = false;
  private date = dateKey();

  constructor(private deps: PlayDeps, readonly session: Session) {
    const stage = h('main', { class: 'stage' }, this.stageEl);
    stage.addEventListener('pointerdown', (e) => this.swipeStart(e));
    stage.addEventListener('pointerup', (e) => this.swipeEnd(e));
    deps.root.replaceChildren(
      (this.screenEl = h('section', { class: 'screen play' }, this.head, h('div', { class: 'timer' }, h('div', { class: 'track' }, this.bar), this.clock), stage, this.overlay)),
    );
    this.ticker = setInterval(() => this.tick(), 50);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('resize', this.repaint);
    window.addEventListener('keydown', this.onKey);
    this.nextRound();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    clearInterval(this.ticker);
    if (this.advance) clearTimeout(this.advance);
    this.runner?.exit();
    this.runner = null;
    getStage().clear();
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('resize', this.repaint);
    window.removeEventListener('keydown', this.onKey);
  }

  pause(): void {
    this.runner?.pause();
  }

  private onVisibility = () => {
    if (!document.hidden) return;
    track('app_backgrounded');
    this.pause();
    getStage().setPaused(true);
  };

  private repaint = () => paintGlyphs(this.stageEl, this.runner ? ACCENT[this.runner.def.family] : 'cyan');

  private onKey = (e: KeyboardEvent) => {
    const dir = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' }[e.key];
    if (!dir || !this.runner) return;
    const index = this.runner.step.items.findIndex((i) => i.dir === dir);
    if (index >= 0) this.tap(index);
  };

  private swipeStart(e: PointerEvent): void {
    if (!this.runner?.step.items.some((i) => i.dir)) return;
    const tile = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
    this.swipeFrom = { x: e.clientX, y: e.clientY, index: tile ? Number(tile.dataset.index) : -1 };
  }

  private swipeEnd(e: PointerEvent): void {
    const from = this.swipeFrom;
    this.swipeFrom = null;
    if (!from || !this.runner) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) >= SWIPE_PX) {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.tap(this.runner.step.items.findIndex((i) => i.dir === dir));
    } else if (from.index >= 0) this.tap(from.index);
  }

  private tap(index: number): void {
    const runner = this.runner;
    if (!runner || runner.state !== 'active' || index < 0 || performance.now() < this.lockedUntil) return;
    this.deps.feedback.play('tap');
    runner.tap(index);
  }

  private nextRound(): void {
    if (this.advance) clearTimeout(this.advance);
    this.advance = null;
    const round = this.session.next();
    if (!round) {
      this.complete();
      return;
    }
    this.renderKey = '';
    this.screenEl.dataset.family = round.def.family;
    this.runner = new ChallengeRunner(round.def, round.puzzle, (v) => this.render(v));
    track('challenge_started', { id: round.def.id, mode: this.session.mode });
    if (this.deps.storage.data.answered === 0) track('first_challenge_started');
    this.render(this.runner.view());
  }

  private complete(): void {
    let result: SessionResult | null = null;
    const mode = this.session.mode;
    if (mode !== 'practice') {
      const first = this.deps.storage.data.sessions === 0;
      result = applySession(this.deps.storage.data, mode, this.session.summary(), this.date);
      this.deps.storage.save();
      this.unlocked.push(...result.achievements);
      track('session_completed', { mode, score: this.session.score });
      if (first) {
        track('first_session_completed');
        track('onboarding_completed');
      }
      if (mode === 'daily') track('daily_challenge_completed');
    }
    this.dispose();
    this.deps.onDone(this.session, result, this.unlocked);
  }

  private tick(): void {
    const runner = this.runner;
    if (!runner) return;
    const left = Math.max(0, runner.limitMs - runner.elapsedMs);
    this.bar.style.transform = `scaleX(${left / runner.limitMs})`;
    this.bar.classList.toggle('low', left < 3000 && runner.state === 'active');
    this.clock.textContent = `${(left / 1000).toFixed(1)}s`;
  }

  private header(): void {
    const s = this.session;
    const status =
      s.mode === 'endless'
        ? `#${s.roundNumber} · ${'♥'.repeat(s.mistakesLeft)}${'♡'.repeat(3 - s.mistakesLeft)}`
        : s.mode === 'practice'
          ? t('practice')
          : `${s.roundNumber}/${s.length}`;
    const right = s.mode === 'practice' ? '' : `${s.score} · ×${s.streak}`;
    this.head.replaceChildren(
      button('✕', () => this.deps.onExit(), 'icon', { 'aria-label': t('exit') }),
      h('div', { class: 'progress' }, h('strong', {}, status), h('small', {}, right),
        s.length && s.length > 1 ? h('span', { class: 'pips', 'aria-hidden': 'true' },
          ...Array.from({ length: s.length }, (_, i) => h('i', { class: s.outcomes[i] ? (s.outcomes[i]!.correct ? 'ok' : 'no') : i === s.outcomes.length ? 'now' : '' }))) : null),
      button('❚❚', () => this.pause(), 'icon', { 'aria-label': t('pause') }),
    );
  }

  private tile(item: Item, index: number, view: View): HTMLElement {
    const step = view.step;
    const picked = view.taps.includes(index) && !(step.mode === 'order' && step.answer.filter((a) => a === index).length > 1);
    const repeats = step.mode === 'order' && new Set(step.answer).size < step.answer.length;
    const done = picked && !repeats;
    const el = h('button', { type: 'button', class: `tile${done ? ' picked' : ''}${item.dir ? ' dir' : ''}`, 'data-index': index, 'aria-label': item.label, 'aria-pressed': done ? 'true' : undefined }, itemContent(item));
    if (done) el.append(h('b', { class: 'mark' }, step.mode === 'order' ? String(view.taps.indexOf(index) + 1) : '✓'));
    // Pointer down for reaction accuracy; click with detail 0 covers keyboards and screen readers.
    if (!item.dir) el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(index); });
    el.addEventListener('click', (e) => { if (e.detail === 0) this.tap(index); });
    return el;
  }

  private scene(scene: Scene): HTMLElement {
    const texts = scene.cells.every((c) => c.text && c.text.length > 8);
    const grid = h('div', { class: texts ? 'scene clues' : 'scene', style: `--cols:${scene.cols}` });
    for (const c of scene.cells) grid.append(h('div', { class: `cell${c.empty ? ' empty' : ''}`, role: 'img', 'aria-label': c.label }, itemContent(c)));
    return grid;
  }

  private items(view: View): HTMLElement {
    const step = view.step;
    if (step.mode === 'signal') {
      const el = h('button', { type: 'button', class: `signal${view.signalOn ? ' on' : ''}`, 'data-index': 0, 'aria-label': view.signalOn ? t('tapNow') : t('waitSignal') },
        h('span', { class: 'big' }, view.signalOn ? '★' : '●'), h('span', {}, view.signalOn ? t('tapNow') : t('waitSignal')));
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(0); });
      el.addEventListener('click', (e) => { if (e.detail === 0) this.tap(0); });
      return el;
    }
    const grid = h('div', { class: 'items', style: `--cols:${step.cols}` });
    step.items.forEach((item, i) => grid.append(this.tile(item, i, view)));
    return grid;
  }

  private body(view: View): (HTMLElement | null)[] {
    const def = this.runner!.def;
    const step: Step = view.step;
    const state = view.state === 'paused' ? null : view.state;
    if (state === 'intro') {
      return [h('div', { class: 'card intro' },
        h('small', { class: `family ${def.family}` }, `${t(def.family)} · ${TITLES[def.template]}`),
        h('h1', {}, def.instruction),
        button(t('go'), () => this.runner?.start(), 'btn primary', { 'data-testid': 'go' }))];
    }
    if (view.ready === 'announce') {
      return [h('div', { class: 'card announce', role: 'alert' },
        h('small', {}, `⚠ ${t('ruleChange')}`),
        h('h1', {}, step.announce!),
        button(t('gotIt'), () => this.runner?.acknowledge(), 'btn primary', { 'data-testid': 'ack' }))];
    }
    if (view.ready === 'show') return [h('h2', {}, step.show!.caption), this.scene(step.show!.scene)];
    if (view.ready === 'blank') return [h('h2', { class: 'muted' }, t('lookAway'))];
    return [h('h2', { 'aria-live': 'polite' }, step.prompt), step.scene ? this.scene(step.scene) : null, this.items(view)];
  }

  private render(view: View): void {
    const runner = this.runner;
    if (!runner) return;
    this.header();
    this.tick();
    if (view.state === 'paused') {
      // Content is covered so pausing cannot be used to study the puzzle.
      this.showOverlay(h('h1', {}, t('paused')),
        button(t('resume'), () => { this.overlay.hidden = true; getStage().setPaused(false); runner.resume(); }, 'btn primary'),
        button(t('quit'), () => this.deps.onExit()));
      return;
    }
    if (view.state === 'feedback') {
      this.resolved();
      return;
    }
    if (view.state === 'complete' || view.state === 'exited') return;
    this.overlay.hidden = true;
    const key = `${view.state}:${view.ready}:${view.stepIndex}`;
    if (key !== this.renderKey) {
      this.lockedUntil = performance.now() + INPUT_LOCK_MS;
      if (view.signalOn) this.lockedUntil = 0;
      this.renderKey = key;
    }
    const signalKey = view.step.mode === 'signal' && view.signalOn;
    if (signalKey) {
      this.lockedUntil = 0;
      this.deps.feedback.play('signal');
    }
    const fresh = key !== this.lastPainted;
    this.lastPainted = key;
    this.stageEl.replaceChildren(...this.body(view).filter((e): e is HTMLElement => !!e));
    // Entrance uses translate and opacity only, so glyph positions measured below stay exact.
    this.stageEl.dataset.family = runner.def.family;
    if (fresh && !signalKey) {
      this.stageEl.classList.remove('enter');
      void this.stageEl.offsetWidth;
      this.stageEl.classList.add('enter');
    }
    this.repaint();
  }

  private resolved(): void {
    const runner = this.runner!;
    const outcome = runner.outcome!;
    const points = this.session.record(outcome);
    if (points === null) return;
    this.unlocked.push(...applyOutcome(this.deps.storage.data, outcome, this.date));
    this.deps.storage.save();
    track(outcome.correct ? 'challenge_completed' : 'challenge_failed', { id: outcome.defId });
    this.header();
    this.deps.feedback.play(outcome.correct ? 'good' : 'bad');
    if (outcome.correct && !this.deps.storage.data.settings.reducedMotion) {
      const r = this.stageEl.getBoundingClientRect();
      getStage().burst(r.width / 2, r.height / 2);
    }
    const practice = this.session.mode === 'practice';
    const title = outcome.correct ? t('correct') : outcome.timedOut ? t('timeUp') : t('wrong');
    const icon = outcome.correct ? '✓' : outcome.timedOut ? '⏱' : '✕';
    const go = () => {
      runner.finish();
      this.nextRound();
    };
    const nodes: HTMLElement[] = [
      ...(outcome.correct && !this.deps.storage.data.settings.reducedMotion ? [confetti()] : []),
      mascot(outcome.correct ? 'happy' : 'sad'),
      h('div', { class: `verdict ${outcome.correct ? 'good' : 'bad'}` }, h('span', { 'aria-hidden': 'true' }, icon), h('h1', {}, title)),
    ];
    if (points) nodes.push(h('p', { class: 'points' }, `+${points}`));
    if (this.session.streak >= 2) nodes.push(h('p', { class: 'combo' }, `🔥 ${t('combo', { n: this.session.streak })}`));
    if (!outcome.correct || practice) {
      nodes.push(h('p', {}, runner.puzzle.explanation), h('p', { class: 'muted' }, `${t('explain')}: ${runner.def.explanation}`));
    }
    if (practice) {
      nodes.push(button(t('retry'), () => this.deps.onRetry(), 'btn primary', { 'data-testid': 'next' }), button(t('back'), () => this.deps.onExit()));
    } else {
      nodes.push(button(this.session.finished ? t('results') : t('next'), go, 'btn primary', { 'data-testid': 'next' }));
      // Correct answers flow on by themselves; mistakes wait until read.
      if (outcome.correct) this.advance = setTimeout(go, 1300);
    }
    this.showOverlay(...nodes);
  }

  private showOverlay(...nodes: HTMLElement[]): void {
    this.overlay.replaceChildren(h('div', { class: 'sheet', role: 'dialog' }, ...nodes));
    this.overlay.dataset.family = this.runner?.def.family;
    this.overlay.hidden = false;
  }

  /** Exposed to the automated test build only. */
  debug() {
    return this.runner?.view() ?? null;
  }
}
