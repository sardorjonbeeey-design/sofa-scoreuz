import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import './styles.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { adLog, betweenLevels, initAds, rewarded } from './ads';
import { button, h } from './dom';
import { arrows } from './games/arrows';
import { laser } from './games/laser';
import { line } from './games/line';
import { memory } from './games/memory';
import { LEVELS_PER_GAME, type Board, type Puzzle } from './games/types';
import { water } from './games/water';
import { finishDaily, load, mixNext, nextLevel, record, store } from './save';
import { music, sound } from './sound';

const GAMES: Puzzle[] = [line, arrows, laser, water, memory];
const byId = (id: string) => GAMES.find((g) => g.id === id)!;
const root = document.getElementById('app')!;
const save = load();
let board: Board | null = null;
let playing = false;

const today = () => new Date().toISOString().slice(0, 10);
/** Three different games, the same for everyone on a given day. */
export function dailySet(day: string): [Puzzle, number][] {
  const n = Math.floor(Date.parse(day) / 86_400_000);
  return [0, 1, 2].map((k) => [GAMES[(n + k * 2) % GAMES.length]!, 4 + ((n * 7 + k * 5) % 24)]);
}

function leave(): void {
  board?.dispose?.();
  board = null;
}

function menu(): void {
  leave();
  playing = false;
  const next = byId(mixNext(save, GAMES.map((g) => g.id)));
  const done = save.daily === today();
  root.replaceChildren(h('section', { class: 'menu' },
    h('header', {}, h('span', { class: 'chip', 'data-testid': 'coins' }, `◈ ${save.coins}`), h('span', { class: 'chip' }, `🔥 ${save.streak}`),
      button(save.sound ? '🔊' : '🔇', () => { save.sound = !save.sound; store(save); music(save.sound); menu(); }, 'chip', { 'aria-label': 'Sound' })),
    h('h1', {}, 'Brain', h('em', {}, 'Mix')),
    button(`▶  Play: ${next.name}`, () => start(next, nextLevel(save, next.id)), 'big', { 'data-testid': 'play' }),
    button(done ? 'Daily workout done ✓' : 'Daily workout · 3 puzzles', () => daily(0), 'daily', { 'data-testid': 'daily' }),
    h('div', { class: 'games' }, ...GAMES.map((g) => {
      const list = save.stars[g.id] ?? [];
      return h('button', { type: 'button', class: 'card', style: `--c:${g.color}`, 'data-testid': `game-${g.id}`, onclick: () => levels(g) },
        h('i', {}, g.icon), h('b', {}, g.name), h('small', {}, `${list.length}/${LEVELS_PER_GAME} · ★${list.reduce((a, b) => a + (b ?? 0), 0)}`));
    })),
  ));
}

function levels(g: Puzzle): void {
  leave();
  playing = true;
  const open = nextLevel(save, g.id);
  root.replaceChildren(h('section', { class: 'menu', style: `--c:${g.color}` },
    h('header', {}, button('‹', menu, 'chip', { 'aria-label': 'Back' }), h('b', {}, g.name), h('span', {})),
    h('div', { class: 'levels' }, ...Array.from({ length: LEVELS_PER_GAME }, (_, i) => h('button', { type: 'button', class: 'lv', disabled: i > open, 'data-testid': `level-${i + 1}`, onclick: () => start(g, i) },
      h('b', {}, String(i + 1)), h('small', {}, '★'.repeat(save.stars[g.id]?.[i] ?? 0))))),
  ));
  window.scrollTo(0, 0);
}

function daily(step: number): void {
  const [g, level] = dailySet(today())[step]!;
  start(g, level, step);
}

function start(g: Puzzle, level: number, step = -1): void {
  leave();
  playing = true;
  const area = h('div', { class: 'area' });
  const overlay = h('div', { class: 'overlay', hidden: true });
  let ended = false;
  let asking = false;
  const hintLabel = () => (save.hints > 0 ? `💡${save.hints}` : '💡▶');
  const hintButton = button(hintLabel(), () => void askHint(), 'chip', { 'aria-label': 'Hint', 'data-testid': 'hint' });
  async function askHint(): Promise<void> {
    if (asking || ended) return;
    if (save.hints > 0) save.hints--;
    else {
      asking = true;
      const got = await rewarded('hint');
      asking = false;
      if (got === 'closed') return;
    }
    store(save);
    board?.hint();
    hintButton.textContent = hintLabel();
  }
  const end = (nodes: HTMLElement[]) => setTimeout(() => {
    overlay.replaceChildren(h('div', { class: 'sheet', role: 'dialog' }, ...nodes));
    overlay.hidden = false;
  }, 550);
  const leaveLevel = async (go: () => void) => {
    if (asking) return;
    asking = true;
    await betweenLevels(save.noAds);
    go();
  };
  root.replaceChildren(h('section', { class: 'play', style: `--c:${g.color}` },
    h('header', {}, button('‹', menu, 'chip', { 'aria-label': 'Back', 'data-testid': 'back' }),
      h('b', {}, step >= 0 ? `Daily ${step + 1}/3 · ${g.name}` : `${g.name} · ${level + 1}`),
      h('span', { class: 'tools' }, hintButton, button('↻', () => start(g, level, step), 'chip', { 'aria-label': 'Restart' }))),
    h('p', { class: 'rule' }, g.rule), area, overlay));
  board = g.mount(level, {
    el: area,
    tone: (k) => sound(k, save.sound),
    win: (earned) => {
      if (ended) return;
      ended = true;
      sound('win', save.sound);
      navigator.vibrate?.(30);
      let coins: number;
      let go: () => void;
      let label = 'Next ▶';
      if (step >= 0) {
        coins = step === 2 ? finishDaily(save, today()) : 0;
        go = step < 2 ? () => daily(step + 1) : menu;
        if (step === 2) label = 'Done';
      } else {
        coins = record(save, g.id, level, earned);
        // Keep it fresh: the next puzzle is from a different game.
        const other = byId(mixNext(save, GAMES.map((x) => x.id)));
        go = () => start(other, nextLevel(save, other.id));
        label = `Next: ${other.name} ▶`;
      }
      store(save);
      const double = button(`▶ Double: +${coins} ◈`, () => void rewarded('double').then((got) => {
        if (got !== 'rewarded' || double.disabled) return;
        double.disabled = true;
        save.coins += coins;
        store(save);
        double.textContent = `+${coins * 2} ◈ ✓`;
      }), 'soft');
      end([
        h('p', { class: 'stars', 'aria-label': `${earned} of 3 stars` }, '★'.repeat(earned) + '☆'.repeat(3 - earned)),
        h('h2', {}, earned === 3 ? 'Brilliant!' : 'Solved!'),
        ...(coins ? [double] : []),
        button(label, () => void leaveLevel(go), 'big', { 'data-testid': 'next' }),
        button('Menu', () => void leaveLevel(menu), 'soft'),
      ]);
    },
    lose: (reason) => {
      if (ended) return;
      ended = true;
      sound('lose', save.sound);
      end([h('h2', {}, reason), button('Try again ↻', () => start(g, level, step), 'big', { 'data-testid': 'again' }), button('Menu', menu, 'soft')]);
    },
  });
}

addEventListener('pointerdown', () => music(save.sound));
document.addEventListener('visibilitychange', () => music(!document.hidden && save.sound));
if (Capacitor.isNativePlatform()) void CapApp.addListener('backButton', () => (playing ? menu() : void CapApp.exitApp()));
if (import.meta.env.MODE === 'test') Object.assign(window, { __solve: () => board?.solution() ?? [], __ads: adLog });
menu();
void initAds();
