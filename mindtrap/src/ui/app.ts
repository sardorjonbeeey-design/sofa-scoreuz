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
import { ArcadeScreen } from '../arcade/screen';
import { hub, shop, type HubDeps } from '../arcade/hub';
import { skinOf } from '../arcade/meta';
import { CaseScreen, lobby, rules } from '../logic/screen';
import { Case } from '../logic/case';
import { FileScreen, shelf } from '../files/screen';

type Screen = 'home' | 'modes' | 'challenges' | 'records' | 'profile' | 'settings' | 'daily' | 'privacy' | 'terms' | 'results' | 'play' | 'shop' | 'arcade' | 'lab' | 'how' | 'case' | 'grid' | 'file';

const MODE_NAME: Record<Mode, () => string> = { quick: () => t('quick'), practice: () => t('practice'), endless: () => t('endless'), daily: () => t('daily') };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const randomSeed = () => (Math.random() * 2 ** 32) >>> 0;

const emblem = (cls = 'emblem') => {
  const el = mascot('happy', cls);
  el.setAttribute('aria-label', 'MINDTRAP');
  return el;
};

export class App {
  private storage: Storage;
  private feedback = new Feedback();
  private play: PlayController | null = null;
  private arcade: ArcadeScreen | null = null;
  private caseScreen: CaseScreen | null = null;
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
    if (this.screen === 'arcade') this.arcade?.pause();
    else if (this.screen === 'case') this.go('grid');
    else if (this.screen === 'file') this.go('home');
    else if (this.screen === 'play') this.play?.pause();
    else if (this.screen === 'home') void CapApp.exitApp();
    else this.go(this.screen === 'privacy' || this.screen === 'terms' ? 'settings' : 'home');
  }

  private applySettings(): void {
    const s = this.storage.data.settings;
    this.feedback.sound = s.sound;
    this.feedback.haptics = s.haptics;
    document.documentElement.classList.toggle('reduced', s.reducedMotion);
    document.documentElement.dataset.theme = themeFor(this.storage.data.theme, levelOf(this.storage.data.xp));
    const accent = skinOf(this.storage.data.arcade.skin).main;
    document.documentElement.style.setProperty('--accent', accent);
  }

  private stopPlay(): void {
    this.caseScreen?.dispose();
    this.caseScreen = null;
    this.arcade?.dispose();
    this.arcade = null;
    this.play?.dispose();
    this.play = null;
    if (this.refresh) clearInterval(this.refresh);
    this.refresh = null;
  }

  private go(screen: Screen): void {
    this.stopPlay();
    this.applySettings();
    this.screen = screen;
    const views: Partial<Record<Screen, () => void>> = {
      home: () => this.home(), grid: () => this.page('Liar Grid', ...lobby(this.storage, {
        open: (c) => this.openCase(c), settings: () => this.go('settings'), how: () => this.go('how'),
      })), lab: () => this.page('Arcade', ...hub(this.hubDeps())), how: () => this.page('How it works', ...rules()), shop: () => this.page('Accent', ...shop(this.hubDeps())), modes: () => this.modes(), challenges: () => this.challenges(), records: () => this.records('all'),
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
    const art: IconName = id === 'quick' ? 'bolt' : id === 'daily' ? 'calendar' : id === 'endless' ? 'infinity' : 'target';
    return h('button', { type: 'button', class: `mode-card m-${id}`, onclick, 'data-testid': id }, icon(art), h('strong', {}, title), h('small', {}, sub));
  }

  private home(): void {
    this.page('MINDTRAP', ...shelf(this.storage, (i) => this.openFile(i)),
      h('div', { class: 'duo' }, button('Liar Grid', () => this.go('grid'), 'btn', { 'data-testid': 'liargrid' }), button('Settings', () => this.go('settings'), 'btn', { 'aria-label': 'Settings' })),
      button('Arcade & classic modes', () => this.go('lab'), 'link', { 'data-testid': 'arcade' }));
  }

  private openFile(index: number): void {
    this.stopPlay();
    this.screen = 'file';
    new FileScreen({ root: this.root, storage: this.storage, feedback: this.feedback, onBack: () => this.go('home'), open: (i) => this.openFile(i) }, index);
    window.scrollTo(0, 0);
  }

  private openCase(c: Case): void {
    this.stopPlay();
    this.screen = 'case';
    this.caseScreen = new CaseScreen({
      root: this.root, storage: this.storage, feedback: this.feedback,
      onBack: () => this.go('grid'),
      onNext: (tier) => this.openCase(new Case(tier, randomSeed())),
    }, c);
  }

  debugLogic() {
    return this.caseScreen?.debug() ?? null;
  }

  private modes(): void {
    this.page('Classic',
      this.card(t('quick'), t('playSub'), () => this.startSession('quick'), 'quick'),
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

  private hubDeps(): HubDeps {
    return {
      storage: this.storage,
      onPlay: (level) => this.startArcade(level),
      onClassic: () => this.go('modes'),
      onShop: () => this.go('shop'),
      onSettings: () => this.go('settings'),
      refresh: () => { if (this.screen === 'lab' || this.screen === 'shop') this.go(this.screen); },
    };
  }

  private startArcade(level: number | null): void {
    this.stopPlay();
    this.screen = 'arcade';
    track('mode_selected', { mode: level === null ? 'rush' : 'level' });
    this.arcade = new ArcadeScreen({
      root: this.root, storage: this.storage, feedback: this.feedback,
      onHome: () => this.go('lab'), onPlay: (n) => this.startArcade(n),
    }, level);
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
      ...unlocked.map((id) => h('p', { class: 'badge' }, `${t('unlocked')}: ${t(ACHIEVEMENTS[id][0])}`)),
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

  debugArcade() {
    return this.arcade?.debug() ?? null;
  }

  /** Exposed to the automated test build only. */
  debugView() {
    return this.play?.debug() ?? null;
  }
}
