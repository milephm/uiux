/** Lower-case and strip diacritics; `đ` becomes `d`. */
export function foldChar(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

/** Lower-case, no diacritics, `đ → d`, trimmed, single spaces. */
export function normalise(text: string): string {
  return foldChar(text).replace(/\s+/g, ' ').trim();
}
