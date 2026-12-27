import { en, type TextKey } from './en';

const packs = { en };
let current: keyof typeof packs = 'en';

export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  return packs[current][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
