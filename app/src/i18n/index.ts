import { en } from './en';
import { vi } from './vi';

export type Lang = 'en' | 'vi';
export type TKey = keyof typeof en;
export type TVars = Record<string, string | number>;

const dictionaries: Record<Lang, Record<TKey, string>> = { en, vi };

export function t(lang: Lang, key: TKey, vars?: TVars): string {
  const text = dictionaries[lang][key];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

// Reads the language from the settings store once it exists; English until then.
export function useT(): (key: TKey, vars?: TVars) => string {
  const lang: Lang = 'en';
  return (key, vars) => t(lang, key, vars);
}
