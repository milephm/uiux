import { en } from './en';
import { vi } from './vi';
import { useSettings } from '../state/stores';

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

/** The text before and after `{name}` in a dictionary entry, so a component can put its own element in between. */
export function tParts(lang: Lang, key: TKey, name: string): [string, string] {
  const text = dictionaries[lang][key];
  const at = text.indexOf(`{${name}}`);
  if (at < 0) return [text, ''];
  return [text.slice(0, at), text.slice(at + name.length + 2)];
}

export function useTParts(): (key: TKey, name: string) => [string, string] {
  const lang = useSettings((s) => s.lang);
  return (key, name) => tParts(lang, key, name);
}

export function useT(): (key: TKey, vars?: TVars) => string {
  const lang = useSettings((s) => s.lang);
  return (key, vars) => t(lang, key, vars);
}
