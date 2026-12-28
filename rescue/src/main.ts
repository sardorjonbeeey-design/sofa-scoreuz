import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import './styles.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { LEVELS } from './levels';
import { Game } from './game';
import { comeback, dailyIndex, load, SKINS, store } from './save';
import { hero, menuScene, PER_WORLD, worldOf } from './draw';
import { music, sound } from './sound';
import { adLog, initAds } from './ads';
import { button, h } from './dom';
import { affordable, buy, DEN_H, DEN_W, ITEMS, paintDen } from './den';

const root = document.getElementById('app')!;
const save = load();
let game: Game | null = null;

function face(color: string, size: number, mood: 'calm' | 'happy' = 'happy'): HTMLCanvasElement {
  const c = h('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });
  const ctx = c.getContext('2d')!;
  ctx.scale((size * 2) / 50, (size * 2) / 50);
  hero(ctx, 25, 32, color, mood, 0);
  return c;
}

function play(index: number, daily = ''): void {
  inDen = false;
  game?.dispose();
  game = new Game({ root, save, daily, onMenu: menu, onPlay: (i) => play(i) }, index);
}

let loop = 0;

/** Animated scene behind the title. */
function banner(color: string): HTMLCanvasElement {
  const c = h('canvas', { class: 'banner', width: 720, height: 560, 'aria-hidden': 'true' });
  const ctx = c.getContext('2d')!;
  let t = 0;
  const paint = () => {
    if (game || !c.isConnected) return;
    ctx.setTransform(2, 0, 0, 2, 0, -660);
    menuScene(ctx, color, t++, Math.floor(save.level / PER_WORLD) * PER_WORLD);
    loop = requestAnimationFrame(paint);
  };
  cancelAnimationFrame(loop);
  requestAnimationFrame(paint);
  return c;
}

let inDen = false;

function den(): void {
  game?.dispose();
  game = null;
  inDen = true;
  const color = SKINS.find((s) => s.id === save.skin)?.color ?? SKINS[0].color;
  const room = h('canvas', { class: 'room', width: DEN_W * 2, height: DEN_H * 2, role: 'img', 'aria-label': `Pip’s den with ${save.den.length} of ${ITEMS.length} things` });
  const ctx = room.getContext('2d')!;
  let t = 0;
  const paint = () => {
    if (!inDen || !room.isConnected) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paintDen(ctx, save.den, color, t++);
    loop = requestAnimationFrame(paint);
  };
  cancelAnimationFrame(loop);
  requestAnimationFrame(paint);
  root.replaceChildren(h('section', { class: 'menu den' },
    h('div', { class: 'stage' }, room,
      h('div', { class: 'bar' }, button('‹', menu, 'chip', { 'aria-label': 'Menu', 'data-testid': 'back' }), h('span', { class: 'chip', 'data-testid': 'coins' }, `🪙 ${save.coins}`))),
    h('h2', { class: 'count' }, save.den.length === ITEMS.length ? 'Den complete! 🎉' : `Pip’s den  ${save.den.length}/${ITEMS.length}`),
    h('div', { class: 'shop' }, ...ITEMS.slice().sort((a, b) => a.cost - b.cost).map((item) => {
      const owned = save.den.includes(item.id);
      return h('button', { type: 'button', class: `item${owned ? ' owned' : ''}`, disabled: owned || save.coins < item.cost, 'data-testid': `item-${item.id}`,
        onclick: () => {
          if (buy(save, item.id)) {
            store(save);
            sound('win', save.sound);
            den();
          }
        } }, h('b', {}, item.name), h('small', {}, owned ? '✓' : `🪙 ${item.cost}`));
    })),
  ));
  window.scrollTo(0, 0);
}

function menu(): void {
  inDen = false;
  game?.dispose();
  game = null;
  const today = new Date().toISOString().slice(0, 10);
  const bonus = comeback(save, today);
  if (bonus) store(save);
  const color = SKINS.find((s) => s.id === save.skin)?.color ?? SKINS[0].color;
  const stars = save.stars.reduce((n, s) => n + (s ?? 0), 0);
  const node = (i: number) => h('button', { type: 'button', class: `lv${i === save.level ? ' here' : ''}${save.stars[i] ? ' done' : ''}`, style: `--x:${Math.round(Math.sin(i * 1.25) * 34)}%`, disabled: i > save.level, 'data-testid': `level-${i + 1}`, 'aria-label': `Level ${i + 1}${i > save.level ? ', locked' : ''}`, onclick: () => play(i) },
    h('b', {}, i > save.level ? '🔒' : String(i + 1)), h('small', {}, '★'.repeat(save.stars[i] ?? 0)));
  root.replaceChildren(h('section', { class: 'menu' },
    h('div', { class: 'stage' }, banner(color),
      h('div', { class: 'bar' }, h('span', { class: 'chip', 'data-testid': 'coins' }, `🪙 ${save.coins}`), h('span', { class: 'chip' }, `⭐ ${stars}/${LEVELS.length * 3}`),
        button(save.sound ? '🔊' : '🔇', () => { save.sound = !save.sound; store(save); music(save.sound); menu(); }, 'chip', { 'aria-label': 'Sound', 'aria-pressed': String(save.sound) })),
      h('h1', { class: 'logo' }, h('span', {}, 'Pip’s'), h('span', {}, 'Line'))),
    h('div', { class: 'actions' },
      ...(bonus ? [h('p', { class: 'chip', 'data-testid': 'bonus' }, `🔥 Day ${save.streak}: +${bonus} 🪙`)] : []),
      button(`▶  Level ${save.level + 1}`, () => play(save.level), 'big', { 'data-testid': 'play' }),
      button(`🏠 Pip’s den ${save.den.length}/${ITEMS.length}${affordable(save) ? '  • NEW' : ''}`, den, 'soft home', { 'data-testid': 'den' }),
      button(save.daily === today ? '📅 Daily done ✓' : '🎁 Daily mirror  +50 🪙', () => play(dailyIndex(today), today), 'daily', { 'data-testid': 'daily' })),
    ...Array.from({ length: Math.ceil(LEVELS.length / PER_WORLD) }, (_, k) => {
      const w = worldOf(k * PER_WORLD);
      return h('div', { class: 'world', style: `--a:${w.sky[0]};--b:${w.sky[1]}` },
        h('h2', {}, w.name), ...Array.from({ length: PER_WORLD }, (_, n) => node(k * PER_WORLD + n)));
    }),
    h('div', { class: 'friends' }, h('h2', {}, 'Friends'),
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
          } }, face(s.color, 48), h('small', {}, owned ? (save.skin === s.id ? '✓' : ' ') : `🪙${s.cost}`));
      }))),
  ));
  if (save.level > 2) requestAnimationFrame(() => root.querySelector('.lv.here')?.scrollIntoView({ block: 'center' }));
}

// Audio may only start after a touch, and stays quiet in the background.
addEventListener('pointerdown', () => music(save.sound));
document.addEventListener('visibilitychange', () => music(!document.hidden && save.sound));
if (Capacitor.isNativePlatform()) void CapApp.addListener('backButton', () => (game || inDen ? menu() : void CapApp.exitApp()));
if (import.meta.env.MODE === 'test') Object.assign(window, { __pip: () => game?.debug() ?? null, __ads: adLog });
menu();
void initAds();
