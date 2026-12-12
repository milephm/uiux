/** Lower-case and strip diacritics; `đ` becomes `d`. */
export function foldChar(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

/** Lower-case, no diacritics, `đ → d`, trimmed, single spaces. */
export function normalise(text: string): string {
  return foldChar(text).replace(/\s+/g, ' ').trim();
}

/**
 * The text without Vietnamese marks, case kept ("Đã ghi" → "Da ghi"). An SMS without marks fits 160 characters a part
 * and shows on every basic phone; with marks a part holds only 70 (note B4).
 */
export function unaccent(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}
