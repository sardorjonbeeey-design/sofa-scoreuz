import { contentEn, type Content } from './content.en';
import { en, type TextKey } from './en';

const packs: Record<'en', { ui: typeof en; content: Content }> = { en: { ui: en, content: contentEn } };
let current: keyof typeof packs = 'en';

export function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  return packs[current].ui[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

export const content = (): Content => packs[current].content;
