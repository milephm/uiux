import type { Lang } from '../domain/types';

export function formatPrice(price: { min: number; max: number }): string {
  return price.min === price.max ? `${price.min}k` : `${price.min}–${price.max}k`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 'YYYY-MM-DD' to "12 Nov 2026" (en) or "12/11/2026" (vi). No time zone involved. */
export function formatDate(lang: Lang, ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (lang === 'vi') return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
