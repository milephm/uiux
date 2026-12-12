import { roundDistance } from '../domain/geo';
import type { Lang } from '../domain/types';
import { t } from '../i18n';
import type { TKey } from '../i18n';

/** Thousands of đồng in full: 12 → "12,000₫" (the locale only changes the grouping mark). */
export function formatVnd(thousands: number, locale = 'en-US'): string {
  return `${(thousands * 1000).toLocaleString(locale)}₫`;
}

/** A price range in full: "12,000₫" or "35,000–50,000₫". */
export function formatPrice(price: { min: number; max: number }): string {
  return price.min === price.max ? formatVnd(price.min) : `${(price.min * 1000).toLocaleString('en-US')}–${formatVnd(price.max)}`;
}

/** The same range in the short form for tight spots: "12k" or "35–50k". */
export function formatPriceShort(price: { min: number; max: number }): string {
  return price.min === price.max ? `${price.min}k` : `${price.min}–${price.max}k`;
}

/** 'YYYY-MM-DD' to "02 Dec" (en) or "02/12" (vi): the day and month only. */
export function formatDayMonth(lang: Lang, ymd: string): string {
  const [, m, d] = ymd.split('-').map(Number);
  const dd = String(d).padStart(2, '0');
  return lang === 'vi' ? `${dd}/${String(m).padStart(2, '0')}` : `${dd} ${MONTHS[(m ?? 1) - 1]}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 'YYYY-MM-DD' to "12 Nov 2026" (en) or "12/11/2026" (vi). No time zone involved. */
export function formatDate(lang: Lang, ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (lang === 'vi') return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** A price date at the precision its source gives: the day (as `formatDate`), "Jul 2026" / "tháng 7/2026", or "2026". */
export function formatPriceDate(lang: Lang, ymd: string, precision?: 'month' | 'year'): string {
  if (precision === undefined) return formatDate(lang, ymd);
  const [y, m] = ymd.split('-').map(Number);
  if (precision === 'year') return String(y);
  return lang === 'vi' ? `tháng ${m}/${y}` : `${MONTHS[m - 1]} ${y}`;
}

/** "1 person" / "{n} people". */
export const peopleKey = (n: number): TKey => (n === 1 ? 'tour.request.person' : 'tour.request.people');

/** "about 350 m" / "khoảng 1,2 km": the distance rounded as `roundDistance` does, in the visitor's language. */
export function formatDistanceIn(lang: Lang, m: number): string {
  const { value, unit } = roundDistance(m);
  const n = lang === 'vi' ? String(value).replace('.', ',') : String(value);
  return t(lang, unit === 'km' ? 'distance.km' : 'distance.m', { n });
}
