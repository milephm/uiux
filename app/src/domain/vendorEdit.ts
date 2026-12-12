import { hmToMinutes } from './time';
import { normalise } from './text';
import type { Correction, Dish, Stall } from './types';
import { validateDish, validateStall, type Validated } from './validate';

// What a vendor may change alone and what goes to the association first (note B5).
// Price and hours are the vendor's own facts and change often: they go live at once, and the association
// sees each change in its log. Ingredients and diet decide what an allergic visitor eats: they wait for review.

export const VENDOR_PRICE_SOURCE = 'Chủ quán tự sửa';
const PRICE_MIN = 1;
const PRICE_MAX = 2000;

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const fail = <T>(field: string, message: string): Validated<T> => ({ ok: false, errors: { [field]: message } });

/** The dish with the vendor's new price (thousand đồng; one price when `max` is absent), dated `today`. */
export function vendorPriceEdit(dish: Dish, input: unknown, today: string): Validated<Dish> {
  if (!isRec(input)) return fail('price.min', 'Nhập giá.');
  const min = input.min;
  const max = input.max ?? input.min;
  const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= PRICE_MIN && v <= PRICE_MAX;
  if (!whole(min)) return fail('price.min', `Giá là số nghìn đồng, từ ${String(PRICE_MIN)} đến ${String(PRICE_MAX)}.`);
  if (!whole(max)) return fail('price.max', `Giá là số nghìn đồng, từ ${String(PRICE_MIN)} đến ${String(PRICE_MAX)}.`);
  if (min > max) return fail('price.max', 'Giá cao nhất phải không nhỏ hơn giá thấp nhất.');
  return validateDish({ ...dish, price: { min, max, confirmedOn: today, source: VENDOR_PRICE_SOURCE } });
}

/** The stall with the vendor's usual hours; it must open before it usually ends, on the same day. */
export function vendorHoursEdit(stall: Stall, input: unknown): Validated<Stall> {
  if (!isRec(input)) return fail('pattern.opens', 'Nhập giờ mở và giờ thường hết.');
  const next = validateStall({ ...stall, pattern: { ...stall.pattern, opens: input.opens, usuallyEndsBy: input.usuallyEndsBy } });
  if (!next.ok) return next;
  if (hmToMinutes(next.value.pattern.opens) >= hmToMinutes(next.value.pattern.usuallyEndsBy)) {
    return fail('pattern.usuallyEndsBy', 'Giờ hết phải sau giờ mở.');
  }
  return next;
}

/**
 * The vendor says the ingredients visitors see are right (Phase 5: vendor-confirmed data). Both the vendor's
 * confirmation date and the stall's own mark move to `today`; the association's check stays as it was, since the
 * facts it checked did not change.
 */
export function vendorConfirm(dish: Dish, today: string): Validated<Dish> {
  return validateDish({ ...dish, vendorConfirmedOn: today, stallConfirmedOn: today });
}

export const confirmText = (dish: Dish): string => `Chủ quán xác nhận thành phần ${dish.nameVi} là đúng`;

/** Whether two versions of a dish say the same about what is in it. */
export function sameFacts(a: Dish, b: Dish): boolean {
  const key = (d: Dish) => JSON.stringify([d.ingredients, d.contains, d.mayContain, d.removable, d.availability]);
  return key(a) === key(b);
}

/**
 * The dish as the association saves it: the stall's own confirmation stays only while the facts are the ones the
 * stall confirmed. Changed facts need the stall to confirm them again.
 */
export function withoutStaleStallConfirmation(previous: Dish | undefined, next: Dish): Dish {
  if (next.stallConfirmedOn === undefined || (previous !== undefined && sameFacts(previous, next))) return next;
  const { stallConfirmedOn: _dropped, ...rest } = next;
  return rest;
}

/** One line for the association's log: what changed, from what to what. */
export function priceChangeText(dish: Dish, next: Dish): string {
  const show = (p: Dish['price']) => (p.min === p.max ? `${String(p.min)}k` : `${String(p.min)}–${String(p.max)}k`);
  return `Giá ${dish.nameVi}: ${show(dish.price)} → ${show(next.price)}`;
}

export function hoursChangeText(stall: Stall, next: Stall): string {
  return `Giờ bán: ${stall.pattern.opens}–${stall.pattern.usuallyEndsBy} → ${next.pattern.opens}–${next.pattern.usuallyEndsBy}`;
}

const words = (text: string): string[] => normalise(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w !== '');

/**
 * The dish a vendor's free-text message is about (note D10): the dish whose whole name is in the text (the longest
 * such name), else the one dish sharing the most words with it. None when no dish or more than one fits equally.
 */
export function guessDish(text: string, dishes: Pick<Dish, 'id' | 'nameVi'>[]): string | undefined {
  const said = ` ${words(text).join(' ')} `;
  const whole = dishes
    .filter((d) => said.includes(` ${words(d.nameVi).join(' ')} `))
    .sort((a, b) => words(b.nameVi).length - words(a.nameVi).length);
  if (whole.length > 0 && (whole.length === 1 || words(whole[0].nameVi).length > words(whole[1].nameVi).length)) return whole[0].id;
  if (whole.length > 1) return undefined;
  const saidWords = new Set(words(text));
  const scored = dishes.map((d) => ({ id: d.id, n: words(d.nameVi).filter((w) => saidWords.has(w)).length }));
  const best = Math.max(0, ...scored.map((s) => s.n));
  const top = scored.filter((s) => s.n === best);
  return best > 0 && top.length === 1 ? top[0].id : undefined;
}

const PRICE_RE = /\bgia\b|\b\d+ ?(k|nghin|ngan|d|dong|000)\b/;
const HOURS_RE = /\bgio\b|\bmo cua\b|\bdong cua\b|\b\d{1,2} ?(h|gio)\b|\b\d{1,2}:\d{2}\b/;
const DIET_RE = /thanh phan|nguyen lieu|di ung|\bchay\b|\bkhong (con |co |cho |dung )|\bco (them |cho )|\bthem\b|\bbot ngot\b|\bnuoc mam\b|\blac\b|\bdau phong\b|\btom\b|\btrung\b/;

/**
 * What a free-text change is about, so the association's queue can sort it. Diet comes first: it is the one that
 * can hurt. Dish names are taken out first, so "giá cà phê trứng 40k" is about the price, not about eggs.
 */
export function guessCategory(text: string, dishNames: string[] = []): NonNullable<Correction['category']> {
  let t = ` ${words(text).join(' ')} `;
  for (const name of dishNames) t = t.replaceAll(` ${words(name).join(' ')} `, ' ');
  if (DIET_RE.test(t)) return 'ingredients';
  if (PRICE_RE.test(t)) return 'price';
  if (HOURS_RE.test(t)) return 'hours';
  return 'other';
}

/** What a vendor types in the price box: "50", "50k", "50-65", "50 – 65k". Thousand đồng; null when it is not one of those. */
export function parsePriceInput(text: string): { min: number; max: number } | null {
  const m = /^\s*(\d{1,4})\s*k?\s*(?:[-–—]\s*(\d{1,4})\s*k?)?\s*$/i.exec(text);
  if (!m) return null;
  const min = Number(m[1]);
  return { min, max: m[2] === undefined ? min : Number(m[2]) };
}

/** How a price shows in the vendor's box: "50" or "50-65". */
export const priceInputText = (p: { min: number; max: number }): string => (p.min === p.max ? String(p.min) : `${String(p.min)}-${String(p.max)}`);
