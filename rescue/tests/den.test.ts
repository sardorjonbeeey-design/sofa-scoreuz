import { expect, it } from 'vitest';
import { affordable, buy, ITEMS } from '../src/den';
import { fresh } from '../src/save';

it('sells each thing once, only when there are enough coins', () => {
  const save = fresh();
  expect(affordable(save)).toBe(false);
  expect(buy(save, 'rug')).toBe(false);
  save.coins = 100;
  expect(affordable(save)).toBe(true);
  expect(buy(save, 'rug')).toBe(true);
  expect(buy(save, 'rug')).toBe(false);
  expect(save.coins).toBe(60);
  expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
});
