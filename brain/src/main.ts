import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import './styles.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { adLog, betweenLevels, initAds, rewarded } from './ads';
import { affordable, buy, DEN_H, DEN_W, ITEMS, paintDen } from './den';
import { button, h } from './dom';
import { chestsReady, CHEST_EVERY, loseHeart, MAX_HEARTS, openChest, PRIZES, regen, spin, spinsUsed, SPINS_PER_DAY, waitText } from './economy';
import type { Board } from './games/types';
import { icon, ui } from './icons';
import { BOSS_SECONDS, modifier, STEPS, stepAt, worldOf } from './journey';
import { comeback, load, nextStep, record, store } from './save';
import { confetti, pip } from './scenes';
import { music, sound } from './sound';

const PIP = '#ff8a2a';
const root = document.getElementById('app')!;
const save = load();
let board: Board | null = null;
let screen: 'map' | 'play' | 'den' = 'map';
let clock: ReturnType<typeof setInterval> | undefined;

const today = () => new Date().toISOString().slice(0, 10);

function leave(): void {
  board?.dispose?.();
  board = null;
  clearInterval(clock);
}

/** A video the player chose to watch. Counts toward the video-only treasures. */
async function video(place: string): Promise<boolean> {
  const got = await rewarded(place);
  if (got === 'closed') return false;
  save.videos++;
  store(save);
  return true;
}

function sheet(...nodes: HTMLElement[]): HTMLElement {
  const el = h('div', { class: 'overlay' }, h('div', { class: 'sheet', role: 'dialog' }, ...nodes));
  root.append(el);
  return el;
}

/** A button or pill made of an icon and an optional short label. */
function art(el: HTMLElement, name: string, label = '', size = 26): HTMLElement {
  el.replaceChildren(ui(name, size), ...(label ? [h('span', {}, label)] : []));
  return el;
}

function hud(): HTMLElement {
  regen(save, Date.now());
  return h('header', { class: 'hud' },
    art(button('', () => heartsSheet(), 'pill', { 'data-testid': 'hearts', 'aria-label': `${save.hearts} hearts` }), 'heart', String(save.hearts)),
    art(h('span', { class: 'pill', 'data-testid': 'coins' }), 'coin', String(save.coins)),
    h('span', { class: 'grow' }),
    art(button('', () => { save.sound = !save.sound; store(save); music(save.sound); map(); }, 'pill round', { 'aria-label': 'Sound' }), save.sound ? 'sound' : 'mute'));
}

function heartsSheet(then?: () => void): void {
  regen(save, Date.now());
  const full = save.hearts >= MAX_HEARTS;
  const el = sheet(
    pip(PIP, 100, save.hearts ? 'happy' : 'sad'),
    h('h2', {}, save.hearts ? `${save.hearts} of ${MAX_HEARTS} hearts` : 'Out of hearts'),
    h('p', {}, full ? 'You are ready to go.' : `Next heart in ${waitText(save, Date.now())}`),
    ...(full ? [] : [button('▶ Watch: fill all hearts', () => void video('hearts').then((ok) => {
      if (!ok) return;
      save.hearts = MAX_HEARTS;
      store(save);
      el.remove();
      (then ?? map)();
    }), 'big', { 'data-testid': 'refill' })]),
    button('Close', () => el.remove(), 'soft'));
}

function chestSheet(): void {
  const open = (golden: boolean) => {
    const coins = openChest(save, golden);
    store(save);
    sound('win', save.sound);
    el.remove();
    const done = sheet(h('p', { class: 'huge' }, ui(golden ? 'trophy' : 'gift', 96)), h('h2', {}, `+${coins} ◈${golden ? ' and a 💡' : ''}`), button('Great!', map, 'big', { 'data-testid': 'ok' }));
    done.append(confetti());
  };
  const el = sheet(h('p', { class: 'huge' }, ui('gift', 96)), h('h2', {}, 'Treasure chest!'),
    button('▶ Golden: 200 ◈ + 💡', () => void video('chest').then((ok) => ok && open(true)), 'big', { 'data-testid': 'golden' }),
    button('Open small: 40 ◈', () => open(false), 'soft', { 'data-testid': 'small' }));
}

function wheelSheet(): void {
  const used = spinsUsed(save, today());
  const colors = ['#ff5d8f', '#ffb547', '#4fe3c1', '#5aa9ff', '#b88cff', '#ff8a2a', '#35c46a', '#ffd23f'];
  const wheel = h('div', { class: 'wheel', style: `background:conic-gradient(${colors.map((c, i) => `${c} ${i * 45}deg ${(i + 1) * 45}deg`).join(',')})` },
    ...PRIZES.map((p, i) => h('span', { style: `transform:rotate(${i * 45 + 22.5}deg)` }, p.label)));
  const result = h('h2', {}, used ? `${SPINS_PER_DAY - used} spins left today` : 'Daily free spin!');
  let busy = false;
  const turn = async () => {
    const taken = spinsUsed(save, today());
    if (busy || taken >= SPINS_PER_DAY || (taken > 0 && !(await video('wheel')))) return;
    busy = true;
    const index = spin(save, today(), Math.random());
    store(save);
    sound('draw', save.sound);
    wheel.style.transform = `rotate(${360 * 5 * (taken + 1) - (index * 45 + 22.5)}deg)`;
    setTimeout(() => {
      busy = false;
      sound('win', save.sound);
      result.textContent = `You won ${PRIZES[index]!.label}!`;
      go.textContent = taken + 1 >= SPINS_PER_DAY ? 'Come back tomorrow' : '▶ Watch: spin again';
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2600);
  };
  const go = button(used >= SPINS_PER_DAY ? 'Come back tomorrow' : used ? '▶ Watch: spin again' : 'SPIN', () => void turn(), 'big', { 'data-testid': 'spin' });
  sheet(result, h('div', { class: 'wheelbox' }, h('b', {}, '▼'), wheel), go, button('Close', map, 'soft', { 'data-testid': 'close' }));
}

function map(): void {
  leave();
  screen = 'map';
  const current = nextStep(save);
  const done = save.stars.journey?.length ?? 0;
  const bonus = comeback(save, today());
  if (bonus) store(save);
  const first = Math.max(0, current - 4);
  const nodes: HTMLElement[] = [];
  for (let i = Math.min(STEPS - 1, current + 8); i >= first; i--) {
    const { game } = stepAt(i);
    const mod = modifier(i);
    const locked = i > current;
    const got = save.stars.journey?.[i] ?? 0;
    const x = Math.round(Math.sin(i * 0.9) * 90);
    if ((i + 1) % CHEST_EVERY === 0) {
      const ready = done >= i + 1 && save.chests < Math.floor((i + 1) / CHEST_EVERY);
      const chest = art(button('', () => ready && chestSheet(), `chest${ready ? ' ready' : ''}${!ready && done >= i + 1 ? ' opened' : ''}`, { style: `left:${-x}px`, 'aria-label': ready ? 'Open chest' : 'Chest', ...(ready ? { 'data-testid': 'chest' } : {}) }), 'gift', '', 40);
      nodes.push(h('div', { class: 'row chestrow' }, chest));
    }
    const node = h('button', { type: 'button', class: `node${locked ? ' locked' : ''}${i === current ? ' here' : ''}${mod ? ` ${mod}` : ''}`, style: `left:${x}px;--c:${game.color}`, disabled: locked, 'data-testid': `step-${i + 1}`, 'aria-label': `Step ${i + 1}, ${game.name}${locked ? ', locked' : ''}`, onclick: () => play(i) },
      locked ? ui('lock', 30) : h('b', {}, String(i + 1)),
      h('span', { class: 'badge' }, mod === 'boss' ? ui('trophy', 28) : icon(game.icon)),
      ...(got ? [h('small', {}, ...Array.from({ length: got }, () => ui('star', 18)))] : []));
    nodes.push(h('div', { class: 'row' }, node, ...(i === current ? [h('div', { class: 'guide', style: `left:${x + (x > 0 ? -78 : 78)}px` }, pip(PIP, 70, 'happy'))] : [])));
  }
  const world = worldOf(current);
  const next = stepAt(current);
  root.replaceChildren(h('section', { class: 'map', style: `--a:${world.sky[0]};--b:${world.sky[1]};--h:${world.hill}` },
    hud(),
    h('div', { class: 'banner' }, h('b', {}, world.name), ...(bonus ? [h('small', {}, `Day ${save.streak} · +${bonus}`)] : [])),
    h('div', { class: 'path' }, ...nodes),
    h('nav', {},
      art(button('', den, `tab${affordable(save) ? ' dot' : ''}`, { 'data-testid': 'den', 'aria-label': 'Den' }), 'home', 'Den', 32),
      art(button('', () => play(current), 'big', { 'data-testid': 'play', 'aria-label': `Play ${next.game.name}` }), 'play', 'PLAY'),
      art(button('', wheelSheet, `tab${spinsUsed(save, today()) ? '' : ' dot'}`, { 'data-testid': 'wheel', 'aria-label': 'Lucky wheel' }), 'wheel', 'Spin', 32)),
  ));
  root.querySelector('.here')?.scrollIntoView({ block: 'center' });
}

function den(): void {
  leave();
  screen = 'den';
  const room = h('canvas', { class: 'room', width: DEN_W * 2, height: DEN_H * 2, role: 'img', 'aria-label': `Pip’s den with ${save.den.length} of ${ITEMS.length} things` });
  const ctx = room.getContext('2d')!;
  let t = 0;
  let shown = false;
  const paint = () => {
    shown ||= room.isConnected;
    if (shown && !room.isConnected) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paintDen(ctx, save.den, PIP, t++);
    requestAnimationFrame(paint);
  };
  root.replaceChildren(h('section', { class: 'denview' },
    h('header', { class: 'hud' }, art(button('', map, 'pill round', { 'aria-label': 'Back', 'data-testid': 'back' }), 'back'), h('b', { class: 'title' }, `Den ${save.den.length}/${ITEMS.length}`), art(h('span', { class: 'pill' }), 'coin', String(save.coins))),
    room,
    h('div', { class: 'shop' }, ...ITEMS.slice().sort((a, b) => (a.videos ?? 0) - (b.videos ?? 0) || a.cost - b.cost).reverse().sort((a, b) => Number(!!b.videos) - Number(!!a.videos) || a.cost - b.cost).map((item) => {
      const owned = save.den.includes(item.id);
      const needs = !owned && (item.videos ?? 0) > save.videos;
      return h('button', { type: 'button', class: `item${owned ? ' owned' : ''}${item.videos ? ' special' : ''}`, disabled: owned || (!needs && save.coins < item.cost), 'data-testid': `item-${item.id}`,
        onclick: () => {
          if (needs) {
            void video('den').then((ok) => ok && den());
            return;
          }
          if (!buy(save, item.id)) return;
          store(save);
          sound('win', save.sound);
          den();
        } }, h('b', {}, item.name), h('small', {}, owned ? '✓' : needs ? `▶ ${save.videos}/${item.videos} videos` : item.videos ? 'Claim!' : `◈ ${item.cost}`));
    })),
  ));
  paint();
  window.scrollTo(0, 0);
}

function play(step: number): void {
  if (regen(save, Date.now()) <= 0) return heartsSheet(() => play(step));
  leave();
  screen = 'play';
  const { game, level } = stepAt(step);
  const mod = modifier(step);
  const world = worldOf(step);
  const area = h('div', { class: 'area' });
  const timer = h('span', { class: 'timer', hidden: mod !== 'boss' }, `⏱ ${BOSS_SECONDS}`);
  let ended = false;
  let asking = false;
  const hintLabel = () => (save.hints > 0 ? String(save.hints) : '▶');
  const hintButton = art(button('', () => void askHint(), 'pill', { 'aria-label': 'Hint', 'data-testid': 'hint' }), 'bulb', hintLabel());
  async function askHint(): Promise<void> {
    if (asking || ended) return;
    if (save.hints > 0) save.hints--;
    else {
      asking = true;
      const ok = await video('hint');
      asking = false;
      if (!ok) return;
    }
    store(save);
    board?.hint();
    art(hintButton, 'bulb', hintLabel());
  }
  const end = (mood: 'happy' | 'sad', nodes: HTMLElement[], party: boolean) => {
    setTimeout(() => {
      if (!area.isConnected) return;
      const el = sheet(pip(PIP, 100, mood), ...nodes);
      if (party) el.append(confetti());
    }, 550);
  };
  const leaveLevel = async (go: () => void) => {
    if (asking) return;
    asking = true;
    await betweenLevels(save.noAds);
    go();
  };
  const fail = (reason: string) => {
    if (ended) return;
    ended = true;
    clearInterval(clock);
    sound('lose', save.sound);
    loseHeart(save, Date.now());
    store(save);
    end('sad', [
      h('h2', {}, reason),
      h('p', {}, `−1 ❤  (${save.hearts} left)`),
      // Watching keeps the heart and gives a hint for the retry.
      button('▶ Keep my heart + hint', () => void video('revive').then((ok) => {
        if (!ok) return;
        save.hearts = Math.min(MAX_HEARTS, save.hearts + 1);
        save.hints++;
        store(save);
        play(step);
      }), 'big', { 'data-testid': 'revive' }),
      button('Try again ↻', () => play(step), 'soft', { 'data-testid': 'again' }),
      button('Map', map, 'soft'),
    ], false);
  };
  root.replaceChildren(h('section', { class: `play ${game.id}`, style: `--c:${game.color};--a:${world.sky[0]};--b:${world.sky[1]};--h:${world.hill}` },
    h('header', { class: 'hud' }, art(button('', map, 'pill round', { 'aria-label': 'Back', 'data-testid': 'back' }), 'back'),
      h('b', { class: 'title' }, `${mod === 'boss' ? 'BOSS' : mod === 'gold' ? 'GOLD' : 'Level'} ${step + 1}`),
      hintButton, art(button('', () => play(step), 'pill round', { 'aria-label': 'Restart' }), 'restart')),
    h('p', { class: 'rule' }, game.rule), timer, h('div', { class: 'frame' }, area)));
  board = game.mount(level, {
    el: area,
    tone: (k) => sound(k, save.sound),
    lose: fail,
    win: (earned) => {
      if (ended) return;
      ended = true;
      clearInterval(clock);
      sound('win', save.sound);
      navigator.vibrate?.(30);
      let coins = record(save, 'journey', step, earned);
      if (mod) {
        const extra = coins * (mod === 'boss' ? 2 : 1);
        save.coins += extra;
        coins += extra;
      }
      store(save);
      const double = button(`▶ Watch: +${coins} ◈ more`, () => void video('double').then((ok) => {
        if (!ok || double.disabled) return;
        double.disabled = true;
        save.coins += coins;
        store(save);
        double.textContent = `+${coins * 2} ◈ ✓`;
      }), 'gold');
      const last = step + 1 >= STEPS;
      const chest = chestsReady(save, save.stars.journey?.length ?? 0) > 0;
      end('happy', [
        h('p', { class: 'stars', 'aria-label': `${earned} of 3 stars` }, ...[0, 1, 2].map((i) => { const star = ui('star', i === 1 ? 72 : 56); if (i >= earned) star.className = 'empty'; return star; })),
        h('h2', {}, mod === 'boss' ? 'Boss beaten!' : earned === 3 ? 'Brilliant!' : 'Solved!'),
        ...(coins ? [double] : []),
        button(chest ? '🎁 Open chest' : last ? 'Map' : `Next: ${stepAt(step + 1).game.name} ▶`, () => void leaveLevel(chest ? () => { map(); chestSheet(); } : last ? map : () => play(step + 1)), 'big', { 'data-testid': 'next' }),
        button('Map', () => void leaveLevel(map), 'soft', { 'data-testid': 'tomap' }),
      ], true);
    },
  });
  if (mod === 'boss') {
    let left = BOSS_SECONDS;
    clock = setInterval(() => {
      timer.textContent = `⏱ ${--left}`;
      if (left <= 0) fail('Time is up');
    }, 1000);
  }
  // First visit to a game: point at the first move.
  if (level === 0 && game.id !== 'memory' && game.id !== 'shadow' && !save.stars.journey?.[step]) {
    const [a, b] = board.solution();
    for (const id of game.id === 'water' ? [a, b] : [a]) area.querySelector(`[data-testid="${id}"]`)?.classList.add('hinted');
    area.addEventListener('pointerup', () => area.querySelectorAll('.hinted').forEach((el) => el.classList.remove('hinted')), { once: true });
  }
}

addEventListener('pointerdown', () => music(save.sound));
document.addEventListener('visibilitychange', () => music(!document.hidden && save.sound));
if (Capacitor.isNativePlatform()) void CapApp.addListener('backButton', () => (screen === 'map' ? void CapApp.exitApp() : map()));
if (import.meta.env.MODE === 'test') Object.assign(window, { __solve: () => board?.solution() ?? [], __ads: adLog });
map();
void initAds();
