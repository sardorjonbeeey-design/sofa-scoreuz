import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Feedback } from '../audio/audio';
import { GameConfig } from '../config/game';
import { dailySeed, dateKey, msToReset } from '../data/daily';
import { DEFINITIONS, TITLES } from '../data/definitions';
import { Session } from '../engine/session';
import { FAMILIES, type Family, type Mode } from '../engine/types';
import { t } from '../i18n';
import { track } from '../services/analytics';
import { ACHIEVEMENTS, AVATARS, THEMES, levelOf, playtestReport, startDaily, themeFor, titleFor, type AchievementId, type SessionResult } from '../services/progress';
import { shareText } from '../services/share';
import { Storage } from '../services/storage';
import { button, h } from './dom';
import { ambient, confetti, countUp, icon, mascot, stars, type IconName } from './decor';
import { PlayController } from './play';

type Screen = 'home' | 'modes' | 'challenges' | 'records' | 'profile' | 'settings' | 'daily' | 'privacy' | 'terms' | 'results' | 'play';

const MODE_NAME: Record<Mode, () => string> = { quick: () => t('quick'), practice: () => t('practice'), endless: () => t('endless'), daily: () => t('daily') };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const randomSeed = () => (Math.random() * 2 ** 32) >>> 0;

const emblem = (cls = 'emblem') => {
  const el = h('div', { class: cls, role: 'img', 'aria-label': 'MINDTRAP' });
  el.innerHTML = '<svg viewBox="0 0 100 100"><path d="M50 6 88 28v44L50 94 12 72V28Z" fill="none" stroke="#C7F464" stroke-width="7" stroke-linejoin="round"/><path d="M50 6v24M88 72 66 60M12 72l22-12" stroke="#C7F464" stroke-width="7"/><path d="M50 32 68 50 50 68 32 50Z" fill="#55D6E8"/></svg>';
  return el;
};

export class App {
  private storage: Storage;
  private feedback = new Feedback();
  private play: PlayController | null = null;
  private screen: Screen = 'home';
  private refresh: ReturnType<typeof setInterval> | null = null;

  constructor(private root: HTMLElement) {
    let store: globalThis.Storage | null = null;
    try {
      store = window.localStorage;
    } catch { /* blocked: play without persistence */ }
    this.storage = new Storage(store);
    this.applySettings();
    if (Capacitor.isNativePlatform()) void CapApp.addListener('backButton', () => this.back());
  }

  start(): void {
    track('app_open');
    this.root.replaceChildren(h('section', { class: 'screen splash' }, emblem('emblem splash-mark'), h('h1', { class: 'logo' }, 'MINDTRAP')));
    setTimeout(() => this.go('home'), this.storage.data.settings.reducedMotion ? 200 : 700);
  }

  back(): void {
    if (this.screen === 'play') this.play?.pause();
    else if (this.screen === 'home') void CapApp.exitApp();
    else this.go(this.screen === 'privacy' || this.screen === 'terms' ? 'settings' : 'home');
  }

  private applySettings(): void {
    const s = this.storage.data.settings;
    this.feedback.sound = s.sound;
    this.feedback.haptics = s.haptics;
    document.documentElement.classList.toggle('reduced', s.reducedMotion);
    document.documentElement.dataset.theme = themeFor(this.storage.data.theme, levelOf(this.storage.data.xp));
  }

  private stopPlay(): void {
    this.play?.dispose();
    this.play = null;
    if (this.refresh) clearInterval(this.refresh);
    this.refresh = null;
  }

  private go(screen: Screen): void {
    this.stopPlay();
    this.screen = screen;
    const views: Partial<Record<Screen, () => void>> = {
      home: () => this.home(), modes: () => this.modes(), challenges: () => this.challenges(), records: () => this.records('all'),
      profile: () => this.profile(), settings: () => this.settings(), daily: () => this.daily(),
      privacy: () => this.page(t('privacy'), h('p', {}, t('privacyBody'))), terms: () => this.page(t('terms'), h('p', {}, t('termsBody'))),
    };
    views[screen]?.();
    window.scrollTo(0, 0);
  }

  private page(title: string, ...content: (Node | null)[]): void {
    const nav: [Screen, string, string][] = [['home', '⌂', t('home')], ['challenges', '▦', t('challenges')], ['records', '★', t('leaderboard')], ['profile', '◉', t('profile')]];
    const isTab = nav.some(([s]) => s === this.screen);
    this.root.replaceChildren(
      h('section', { class: `screen view-${this.screen}` },
        ambient(),
        h('header', { class: 'top' }, isTab ? h('span') : button('‹', () => this.back(), 'icon', { 'aria-label': t('back') }), h('h1', { class: this.screen === 'home' ? 'logo' : '' }, title), h('span')),
        h('main', { class: 'content' }, ...content.filter((c): c is Node => !!c)),
        h('nav', { class: 'tabs' }, ...nav.map(([s, icon, label]) =>
          h('button', { type: 'button', class: s === this.screen ? 'on' : '', 'aria-current': s === this.screen ? 'page' : undefined, onclick: () => this.go(s) }, h('span', { 'aria-hidden': 'true' }, icon), label)))),
    );
  }

  private card(title: string, sub: string, onclick: () => void, id: string): HTMLElement {
    const art: IconName = id === 'play' ? 'bolt' : id === 'daily' ? 'calendar' : id === 'endless' ? 'infinity' : 'target';
    return h('button', { type: 'button', class: `mode-card m-${id}`, onclick, 'data-testid': id }, icon(art), h('strong', {}, title), h('small', {}, sub));
  }

  private playButton(): HTMLElement {
    return h('button', { type: 'button', class: 'hero', onclick: () => this.startSession('quick'), 'data-testid': 'play' },
      h('span', { class: 'hero-title' }, `▶ ${t('play')}`), h('small', {}, t('playSub')));
  }

  private home(): void {
    const d = this.storage.data;
    const done = d.daily[dateKey()];
    const level = levelOf(d.xp);
    this.page('MINDTRAP',
      h('div', { class: 'status' },
        h('button', { type: 'button', class: 'hud', onclick: () => this.go('profile') },
          h('b', {}, String(level)),
          h('span', {}, d.name || t(titleFor(level)), h('span', { class: 'xp' }, h('i', { style: `width:${d.xp % GameConfig.xpPerLevel}%` })))),
        h('span', { class: 'chip flame', 'aria-label': `${t('streak')} ${d.streak.days}` }, `🔥 ${d.streak.days}`),
        button('⚙', () => this.go('settings'), 'chip', { 'aria-label': t('settings') })),
      h('div', { class: 'brand' },
        h('div', { class: 'orbit' }, mascot('happy', 'big')),
        d.onboarded ? h('p', { class: 'tagline' }, t('tagline')) : h('p', { class: 'bubble' }, t('onboarding'))),
      this.playButton(),
      h('div', { class: 'trio' },
        this.card(t('daily'), done ? `✓ ${done.score}` : t('new'), () => this.go('daily'), 'daily'),
        this.card(t('endless'), `${t('best')} ${d.best.endless}`, () => this.startSession('endless'), 'endless'),
        this.card(t('practice'), t('train'), () => this.go('challenges'), 'practice')),
      button(t('modes'), () => this.go('modes'), 'link'));
  }

  private modes(): void {
    this.page(t('modes'),
      this.card(t('quick'), t('playSub'), () => this.startSession('quick'), 'play'),
      this.card(t('endless'), `${t('endlessSub')} · ${t('endlessTime')}`, () => this.startSession('endless'), 'endless'),
      this.card(t('daily'), `${t('dailySub')} · ${t('dailyTime')}`, () => this.go('daily'), 'daily'),
      this.card(t('practice'), `${t('practiceSub')} · ${t('practiceTime')}`, () => this.go('challenges'), 'practice'));
  }

  private challenges(): void {
    this.page(t('challenges'), h('p', { class: 'muted' }, t('practiceSub')),
      ...FAMILIES.map((f: Family) =>
        h('section', {}, h('h2', { class: `family ${f}` }, t(f)),
          h('div', { class: 'chips' }, ...DEFINITIONS.filter((d) => d.family === f).map((d) =>
            button(`${TITLES[d.template]} ${d.difficulty === 2 ? '●●' : '●'}`, () => this.startSession('practice', d.id), 'chip', { 'data-testid': d.id }))))));
  }

  private startSession(mode: Mode, defId?: string, unranked = false): void {
    const d = this.storage.data;
    const date = dateKey();
    if (mode === 'daily' && !unranked) {
      if (!startDaily(d, date)) return this.go('daily');
      this.storage.save();
      track('daily_challenge_started');
    }
    track('mode_selected', { mode });
    this.stopPlay();
    this.screen = 'play';
    // An unranked daily replay uses the same puzzles but never records a session.
    const session = new Session({ mode, seed: mode === 'daily' ? dailySeed(date) : randomSeed(), level: levelOf(d.xp), recent: d.recent, defId });
    this.play = new PlayController({
      root: this.root,
      storage: unranked ? new Storage(null) : this.storage,
      feedback: this.feedback,
      onDone: (s, result, unlocked) => this.results(s, result, unlocked, unranked),
      onExit: () => this.go(mode === 'practice' ? 'challenges' : mode === 'daily' ? 'daily' : 'home'),
      onRetry: () => this.startSession(mode, defId),
    }, session);
  }

  private results(session: Session, result: SessionResult | null, unlocked: AchievementId[], unranked: boolean): void {
    this.play = null;
    this.screen = 'results';
    const s = session.summary();
    const d = this.storage.data;
    const mode = session.mode;
    const timeouts = session.outcomes.filter((o) => o.timedOut).length;
    const insight = s.correct === s.total ? t('insightClean') : timeouts > 1 ? t('insightTimeout') : t('insightWeak', { family: t(s.weakFamily ?? 'observe') });
    const stat = (label: string, value: string) => h('div', { class: 'stat' }, h('small', {}, label), h('strong', {}, value));
    const note = h('p', { class: 'muted', 'aria-live': 'polite' });
    const share = async () => {
      track('share_tapped');
      const r = await shareText(t('shareText', { mode: MODE_NAME[mode](), score: s.score, correct: s.correct, total: s.total }));
      note.textContent = r === 'copied' ? t('copied') : r === 'failed' ? t('shareFailed') : '';
    };
    const best = unranked ? d.best.daily : d.best[mode === 'practice' ? 'quick' : mode];
    this.page(MODE_NAME[mode](),
      unranked ? null : stars(s.accuracy >= 1 ? 3 : s.accuracy >= 0.7 ? 2 : s.accuracy >= 0.4 ? 1 : 0),
      s.accuracy >= 0.7 && !d.settings.reducedMotion ? confetti() : null,
      h('div', { class: 'score', 'data-testid': 'score' }, h('small', {}, t('score')), countUp(s.score, this.storage.data.settings.reducedMotion)),
      result?.newBest ? h('p', { class: 'badge' }, `★ ${t('newBest')}`) : null,
      h('div', { class: 'stats' },
        stat(t('accuracy'), pct(s.accuracy)), stat(t('correctCount'), `${s.correct}/${s.total}`),
        stat(t('avgTime'), s.correct ? `${(s.avgMs / 1000).toFixed(1)}s` : '–'), stat(t('bestFamily'), s.bestFamily ? t(s.bestFamily) : '–'),
        stat(t('streak'), String(d.streak.days)), stat(t('answerStreak'), String(s.longestStreak)),
        stat(t('personalBest'), String(best)), stat(t('level'), String(levelOf(d.xp)))),
      h('div', { class: 'dot-hint' }, mascot(s.accuracy >= 0.6 ? 'happy' : 'sad'), h('p', {}, h('b', {}, t(s.correct === s.total ? 'dotWin' : s.accuracy >= 0.6 ? 'dotGood' : 'dotTry')), ` ${insight}`)),
      ...unlocked.map((id) => h('p', { class: 'badge' }, `🏅 ${t('unlocked')}: ${t(ACHIEVEMENTS[id][0])}`)),
      mode === 'daily'
        ? button(t('dailyPractice'), () => this.startSession('daily', undefined, true), 'btn primary')
        : button(t('replay'), () => { track('replay_tapped'); this.startSession(mode); }, 'btn primary', { 'data-testid': 'replay' }),
      button(t('share'), () => void share()), note,
      button(t('home'), () => this.go('home'), 'link'));
  }

  private daily(): void {
    const date = dateKey();
    const record = this.storage.data.daily[date];
    const reset = h('p', { class: 'muted' });
    const update = () => {
      const m = Math.ceil(msToReset() / 60000);
      reset.textContent = t('resetsIn', { time: `${Math.floor(m / 60)}h ${m % 60}m` });
      if (dateKey() !== date) this.go('daily');
    };
    this.page(t('daily'),
      h('h2', {}, date),
      h('p', { 'data-testid': 'daily-status' }, !record ? t('dailyReady') : record.done ? t('dailyDone', { score: record.score, correct: record.correct, total: record.total }) : t('dailyQuit')),
      record
        ? button(t('dailyPractice'), () => this.startSession('daily', undefined, true), 'btn')
        : button(t('dailyStart'), () => this.startSession('daily'), 'btn primary', { 'data-testid': 'daily-start' }),
      reset);
    update();
    this.refresh = setInterval(update, 10_000);
  }

  private records(range: 'today' | 'week' | 'all'): void {
    const today = dateKey();
    const since = range === 'today' ? today : range === 'week' ? dateKey(new Date(Date.now() - 6 * 86_400_000)) : '';
    const rows = this.storage.data.history.filter((e) => e.date >= since).sort((a, b) => b.score - a.score).slice(0, 20);
    const tabs = (['today', 'week', 'all'] as const).map((r) =>
      button(t(r === 'all' ? 'allTime' : r), () => this.records(r), r === range ? 'chip on' : 'chip', { 'aria-pressed': String(r === range) }));
    this.page(t('leaderboard'), h('p', { class: 'muted' }, t('noRanking')), h('div', { class: 'chips' }, ...tabs),
      rows.length
        ? h('ol', { class: 'records' }, ...rows.map((e) => h('li', {}, h('strong', {}, String(e.score)), h('span', {}, `${MODE_NAME[e.mode]()} · ${e.correct}/${e.total}`), h('small', {}, e.date))))
        : h('p', {}, t('noRecords')));
  }

  private profile(): void {
    const d = this.storage.data;
    const level = levelOf(d.xp);
    const name = h('input', { type: 'text', maxlength: 20, value: d.name, 'aria-label': t('name'), placeholder: t('name') });
    name.addEventListener('change', () => { d.name = name.value.trim().slice(0, 20); this.storage.save(); });
    this.page(t('profile'),
      h('div', { class: `avatar frame-${level >= 31 ? 3 : level >= 16 ? 2 : level >= 6 ? 1 : 0}` }, AVATARS[d.avatar] ?? AVATARS[0]),
      h('p', { class: 'badge' }, t(titleFor(level))),
      h('p', {}, `${t('level')} ${level} · ${d.xp % GameConfig.xpPerLevel}/${GameConfig.xpPerLevel} ${t('xp')}`),
      h('div', { class: 'xp' }, h('i', { style: `width:${(d.xp % GameConfig.xpPerLevel)}%` })),
      name,
      h('div', { class: 'chips', role: 'group', 'aria-label': t('avatar') }, ...AVATARS.map((a, i) =>
        button(a, () => { d.avatar = i; this.storage.save(); this.profile(); }, i === d.avatar ? 'chip on' : 'chip', { 'aria-pressed': String(i === d.avatar) }))),
      h('p', {}, `${t('sessions')}: ${d.sessions} · ${t('best')}: ${Math.max(d.best.quick, d.best.daily)} · ${t('streak')}: ${d.streak.days}`),
      h('div', { class: 'chips', role: 'group', 'aria-label': t('theme') }, ...THEMES.map((th) =>
        button(level >= th.level ? t(th.name) : `🔒 ${t(th.name)} · ${t('atLevel', { level: th.level })}`,
          () => { if (level < th.level) return; d.theme = th.id; this.storage.save(); this.applySettings(); this.profile(); },
          themeFor(d.theme, level) === th.id ? 'chip on' : 'chip', { disabled: level < th.level, 'data-testid': `theme-${th.id}` }))),
      h('h2', {}, t('familyStats')),
      h('ul', { class: 'records' }, ...FAMILIES.map((f) => h('li', {}, h('strong', {}, t(f)), h('span', {}, `${d.family[f].correct}/${d.family[f].played}`), h('small', {}, d.family[f].played ? pct(d.family[f].correct / d.family[f].played) : '–')))),
      h('h2', {}, t('achievements')),
      h('ul', { class: 'records' }, ...Object.entries(ACHIEVEMENTS).map(([id, [title, how]]) =>
        h('li', { class: d.achievements[id] ? '' : 'locked' }, h('strong', {}, `${d.achievements[id] ? '✓' : '🔒'} ${t(title)}`), h('span', {}, t(how))))),
      h('h2', {}, t('account')), h('p', { class: 'muted' }, t('guest')), h('p', { class: 'muted id' }, `${t('playerId')}: ${d.id}`));
  }

  private settings(): void {
    const s = this.storage.data.settings;
    const toggle = (key: 'sound' | 'haptics' | 'reducedMotion') =>
      h('button', { type: 'button', class: 'row', role: 'switch', 'aria-checked': String(s[key]), 'data-testid': key,
        onclick: () => { s[key] = !s[key]; this.storage.save(); this.applySettings(); this.settings(); } },
        h('span', {}, t(key)), h('b', {}, s[key] ? `● ${t('on')}` : `○ ${t('off')}`));
    const note = h('p', { class: 'muted', 'aria-live': 'polite' });
    let armed = false;
    const remove = button(t('deleteData'), () => {
      if (!armed) {
        armed = true;
        remove.textContent = t('deleteConfirm');
        return;
      }
      this.storage.reset();
      this.applySettings();
      armed = false;
      remove.textContent = t('deleteData');
      note.textContent = t('deleted');
    }, 'btn danger');
    this.page(t('settings'), toggle('sound'), toggle('haptics'), toggle('reducedMotion'),
      h('div', { class: 'row' }, h('span', {}, t('language')), h('b', {}, t('english'))),
      button(t('privacy'), () => this.go('privacy'), 'row'), button(t('terms'), () => this.go('terms'), 'row'),
      button(t('report'), () => {
        const report = playtestReport(this.storage.data);
        if (!report) { note.textContent = t('reportEmpty'); return; }
        void shareText(report).then((r) => { note.textContent = r === 'copied' ? t('copied') : r === 'failed' ? t('shareFailed') : ''; });
      }, 'row'),
      remove, note, h('p', { class: 'muted' }, `v${GameConfig.version}`));
  }

  /** Exposed to the automated test build only. */
  debugView() {
    return this.play?.debug() ?? null;
  }
}
