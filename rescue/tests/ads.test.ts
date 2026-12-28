import { expect, it } from 'vitest';
import { interstitialDue } from '../src/ads';
import { comeback, fresh } from '../src/save';

it('keeps full-screen ads rare', () => {
  const shown = Array.from({ length: 20 }, (_, i) => i + 1).filter((n) => interstitialDue(n, 1000));
  expect(shown).toEqual([8, 11, 14, 17, 20]);
  expect(interstitialDue(8, 30)).toBe(false);
});

it('pays a growing bonus once a day', () => {
  const save = fresh();
  expect(comeback(save, '2026-12-28')).toBe(10);
  expect(comeback(save, '2026-12-28')).toBe(0);
  expect(comeback(save, '2026-12-29')).toBe(20);
  expect(comeback(save, '2027-01-05')).toBe(10);
});
