import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import './styles.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { LEVELS } from './levels';
import { Game } from './game';
import { dailyIndex, load, SKINS, store } from './save';
import { hero } from './draw';
import { button, h } from './dom';

const root = document.getElementById('app')!;
const save = load();
let game: Game | null = null;

function face(color: string, size: number, mood: 'calm' | 'happy' = 'happy'): HTMLCanvasElement {
  const c = h('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });
  const ctx = c.getContext('2d')!;
  ctx.scale((size * 2) / 36, (size * 2) / 36);
  hero(ctx, 18, 20, color, mood, 0);
  return c;
}

function play(index: number, daily = ''): void {
  game?.dispose();
  game = new Game({ root, save, daily, onMenu: menu, onPlay: (i) => play(i) }, index);
}

function menu(): void {
  game?.dispose();
  game = null;
  const today = new Date().toISOString().slice(0, 10);
  const color = SKINS.find((s) => s.id === save.skin)?.color ?? SKINS[0].color;
  const stars = save.stars.reduce((n, s) => n + (s ?? 0), 0);
  root.replaceChildren(h('section', { class: 'menu' },
    h('div', { class: 'bar' }, h('span', { class: 'chip', 'data-testid': 'coins' }, `🪙 ${save.coins}`), h('span', { class: 'chip' }, `★ ${stars}`),
      button(save.sound ? '🔊' : '🔇', () => { save.sound = !save.sound; store(save); menu(); }, 'chip', { 'aria-label': 'Sound', 'aria-pressed': String(save.sound) })),
    h('h1', { class: 'logo' }, 'Pip’s Line'),
    h('div', { class: 'mascot' }, face(color, 120)),
    button(`▶ Level ${save.level + 1}`, () => play(save.level), 'big', { 'data-testid': 'play' }),
    button(save.daily === today ? '📅 Daily ✓' : '📅 Daily  +50 🪙', () => play(dailyIndex(today), today), 'soft', { 'data-testid': 'daily' }),
    h('div', { class: 'levels' }, ...LEVELS.map((_, i) => h('button', { type: 'button', class: `lv${i === save.level ? ' here' : ''}`, disabled: i > save.level, 'data-testid': `level-${i + 1}`, onclick: () => play(i) },
      h('b', {}, i > save.level ? '🔒' : String(i + 1)), h('small', {}, '★'.repeat(save.stars[i] ?? 0))))),
    h('h2', {}, 'Friends'),
    h('div', { class: 'skins' }, ...SKINS.map((s) => {
      const owned = save.owned.includes(s.id);
      return h('button', { type: 'button', class: `skin${save.skin === s.id ? ' on' : ''}`, disabled: !owned && save.coins < s.cost, 'data-testid': `skin-${s.id}`, 'aria-label': `${s.id} friend`,
        onclick: () => {
          if (!owned) {
            save.coins -= s.cost;
            save.owned.push(s.id);
          }
          save.skin = s.id;
          store(save);
          menu();
        } }, face(s.color, 44), h('small', {}, owned ? (save.skin === s.id ? '✓' : ' ') : `🪙${s.cost}`));
    })),
  ));
}

if (Capacitor.isNativePlatform()) void CapApp.addListener('backButton', () => (game ? menu() : void CapApp.exitApp()));
if (import.meta.env.MODE === 'test') Object.assign(window, { __pip: () => game?.debug() ?? null });
menu();
