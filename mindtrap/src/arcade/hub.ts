import { h, button } from '../ui/dom';
import { mascot, icon } from '../ui/decor';
import { dateKey } from '../data/daily';
import type { Storage } from '../services/storage';
import { LEVEL_COUNT, UNLOCK, WORLD_NAMES, levelConfig } from './game';
import { claimGift, giftReady, MISSIONS, reward, skinOf, SKINS, buySkin, target, type MissionId } from './meta';
import { INFO, KINDS } from './tasks';

export interface HubDeps {
  storage: Storage;
  onPlay(level: number | null): void;
  onClassic(): void;
  onShop(): void;
  onSettings(): void;
  refresh(): void;
}

export const coinChip = (coins: number) => h('span', { class: 'chip coin', 'data-testid': 'coins' }, `🪙 ${coins}`);

export function hub(deps: HubDeps): HTMLElement[] {
  const save = deps.storage.data;
  const a = save.arcade;
  const today = dateKey();
  const level = a.level;
  const world = Math.floor((level - 1) / 10);
  const total = Object.values(a.stars).reduce((n, s) => n + s, 0);
  const nextTrap = KINDS.find((k) => UNLOCK[k] > level);

  const node = (n: number) => {
    const done = a.stars[n] ?? 0;
    const locked = n > level;
    const boss = n % 5 === 0;
    return h('button', { type: 'button', class: `node${locked ? ' locked' : ''}${n === level ? ' here' : ''}${boss ? ' boss' : ''}`, style: `--x:${Math.round(Math.sin(n * 1.1) * 90)}px`, disabled: locked, 'aria-label': `Level ${n}${boss ? ', boss' : ''}${locked ? ', locked' : `, ${done} stars`}`, onclick: () => deps.onPlay(n) },
      h('b', {}, locked ? '🔒' : boss ? '👑' : String(n)), h('small', {}, locked ? '' : '★'.repeat(done) + '☆'.repeat(3 - done)));
  };
  const from = Math.max(1, level - 1);
  const path = Array.from({ length: 5 }, (_, i) => from + i).filter((n) => n <= LEVEL_COUNT).reverse();

  const gift = giftReady(save, today)
    ? button(`🎁 Daily gift — tap to open`, () => {
        const got = claimGift(save, today);
        deps.storage.save();
        gift!.textContent = `+${got} 🪙  ·  day ${a.giftRun} streak!`;
        gift!.classList.add('open');
        setTimeout(() => deps.refresh(), 900);
      }, 'gift', { 'data-testid': 'gift' })
    : null;

  return [
    h('div', { class: 'status' }, coinChip(a.coins), h('span', { class: 'chip' }, `★ ${total}`),
      button('🛍 Looks', () => deps.onShop(), 'chip', { 'data-testid': 'shop' }), button('⚙', () => deps.onSettings(), 'chip', { 'aria-label': 'Settings' })),
    ...(gift ? [gift] : []),
    h('button', { type: 'button', class: 'hero', 'data-testid': 'play', onclick: () => deps.onPlay(level) },
      h('span', { class: 'hero-title' }, `▶ LEVEL ${level}`), h('small', {}, levelConfig(level).boss ? '👑 BOSS FIGHT' : `Beat ${levelConfig(level).goal} traps`)),
    h('div', { class: 'duo' },
      h('button', { type: 'button', class: 'mode-card m-rush', 'data-testid': 'rush', onclick: () => deps.onPlay(null) }, icon('bolt'), h('strong', {}, 'RUSH'), h('small', {}, `Best ${a.rushBest}`)),
      h('button', { type: 'button', class: 'mode-card m-practice', 'data-testid': 'classic', onclick: () => deps.onClassic() }, icon('target'), h('strong', {}, 'Classic'), h('small', {}, 'Puzzles · Daily'))),
    h('div', { class: 'map', 'data-world': String(world) },
      h('p', { class: 'world' }, `WORLD ${world + 1} · ${WORLD_NAMES[world % WORLD_NAMES.length]}`),
      h('div', { class: 'guide' }, mascot('happy', '', skinOf(a.skin)), h('p', { class: 'bubble' },
        nextTrap ? `${INFO[nextTrap].title} unlocks at level ${UNLOCK[nextTrap]}!` : levelConfig(level).boss ? 'Boss ahead. Focus!' : 'All traps unlocked. Survive!')),
      ...path.map(node)),
    h('div', { class: 'missions' }, h('h2', {}, 'Missions'), ...a.missions.map((m) => {
      const id = (m.id in MISSIONS ? m.id : 'solve') as MissionId;
      const goal = target(id, m.tier);
      return h('div', { class: 'mission' }, h('span', {}, MISSIONS[id].text(goal)), h('b', {}, `+${reward(m.tier)} 🪙`),
        h('span', { class: 'xp' }, h('i', { style: `width:${Math.min(100, (m.progress / goal) * 100)}%` })));
    })),
  ];
}

export function shop(deps: HubDeps): HTMLElement[] {
  const a = deps.storage.data.arcade;
  return [
    h('div', { class: 'status' }, coinChip(a.coins)),
    h('p', { class: 'muted' }, 'Coins come from playing. Looks are cosmetic only.'),
    h('div', { class: 'skins' }, ...SKINS.map((s) => {
      const owned = a.owned.includes(s.id);
      const on = a.skin === s.id;
      return h('button', { type: 'button', class: `skin${on ? ' on' : ''}`, 'data-testid': `skin-${s.id}`, disabled: !owned && a.coins < s.cost,
        onclick: () => { if (buySkin(deps.storage.data, s.id)) { deps.storage.save(); deps.refresh(); } } },
        mascot('happy', '', s), h('strong', {}, s.name), h('small', {}, on ? '✓ Equipped' : owned ? 'Equip' : `🪙 ${s.cost}`));
    })),
  ];
}
