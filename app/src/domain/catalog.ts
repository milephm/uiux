import type { Dish, FoodKind, Photo, Profile, Stall, StallArt, StatusUpdate } from './types';
import { displayStatus, isOpenCandidate, latestUpdate } from './status';
import { dietFit, isProfileEmpty, isSoldToday } from './diet';
import { vnEpochDay } from './time';
import { normalise } from './text';
import { distanceM } from './geo';
import type { LatLng } from './geo';

export { normalise };

/** Words a visitor may type that the seed text spells another way (all normalised). */
const SYNONYMS: Record<string, string[] | undefined> = {
  vegetarian: ['chay'], veggie: ['chay', 'vegetarian'], vegan: ['chay', 'vegetarian'],
  bahn: ['banh'], sandwich: ['banh mi'], bread: ['banh mi'], baguette: ['banh mi'],
  cafe: ['ca phe', 'coffee'], coffee: ['ca phe'],
  noodle: ['pho', 'bun'], noodles: ['pho', 'bun'], dessert: ['che'],
};
const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'with', 'of', 'for', 'stall', 'cart', 'shop', 'place']);

/**
 * Whole-phrase matches first: on the dish name, then on the dish's stall (its name or kind, in
 * either language), then on the description or ingredients; each group in seed order, no duplicates.
 * If the phrase is found nowhere, the dishes where every typed word (or a synonym of it) is found
 * somewhere in that text.
 */
export function searchDishes(query: string, dishes: Dish[], stalls: Stall[]): Dish[] {
  const q = normalise(query);
  if (q === '') return dishes;
  const stallText = new Map(stalls.map((s) => [s.id, [s.name, s.kind.en, s.kind.vi].map(normalise)]));
  const byName: Dish[] = [];
  const byStall: Dish[] = [];
  const byOther: Dish[] = [];
  for (const d of dishes) {
    if (normalise(d.nameVi).includes(q)) {
      byName.push(d);
    } else if (stallText.get(d.stallId)?.some((t) => t.includes(q))) {
      byStall.push(d);
    } else if (
      normalise(d.desc.en).includes(q) ||
      normalise(d.desc.vi).includes(q) ||
      d.ingredients.some((i) => normalise(i.vi).includes(q) || normalise(i.en).includes(q))
    ) {
      byOther.push(d);
    }
  }
  const phrase = [...byName, ...byStall, ...byOther];
  if (phrase.length > 0) return phrase;
  const words = q.split(' ').filter((w) => !STOP_WORDS.has(w));
  if (words.length === 0) return [];
  return dishes.filter((d) => {
    // Short words must match a whole word ("mi" is not "mint"); longer ones may be the start of one.
    const text = ` ${normalise([
      d.nameVi, d.desc.en, d.desc.vi,
      ...(stallText.get(d.stallId) ?? []),
      ...d.ingredients.flatMap((i) => [i.vi, i.en]),
    ].join(' ').replace(/[^\p{L}\p{N}]+/gu, ' '))} `;
    const has = (w: string) => text.includes(w.length < 4 ? ` ${w} ` : ` ${w}`);
    return words.every((w) => has(w) || SYNONYMS[w]?.some(has));
  });
}

/** Sorted by stall number, then rotated left by one place per Vietnam day. */
export function rotateStalls(stalls: Stall[], now: Date): Stall[] {
  if (stalls.length === 0) return [];
  const sorted = [...stalls].sort((a, b) => a.number - b.number);
  const shift = vnEpochDay(now) % sorted.length;
  return [...sorted.slice(shift), ...sorted.slice(0, shift)];
}

/** The price choices, in thousand đồng: a dish passes when its highest price is at most this. */
export const PRICE_CAPS = [30, 50, 100] as const;
export type PriceCap = (typeof PRICE_CAPS)[number];
/** The distance choices, in metres from the visitor. */
export const DISTANCES = [500, 1000] as const;
export type Distance = (typeof DISTANCES)[number];
/** The kinds of food a visitor can filter by, in the order the filter shows them. */
export const FOOD_KINDS: readonly FoodKind[] = ['noodles', 'banh_mi', 'rice', 'snacks', 'drinks_sweets', 'rolls', 'porridge'];
/** For a stall saved before kinds existed: the nearest kind to its drawing. */
const KIND_OF_ART: Record<StallArt, FoodKind> = { bowl: 'noodles', baguette: 'banh_mi', plate: 'snacks', glass: 'drinks_sweets' };
/** What a stall mostly sells: its recorded kind, or a guess from its drawing when none is recorded. */
export function foodKindOf(stall: Pick<Stall, 'art' | 'foodKind'>): FoodKind {
  return stall.foodKind ?? KIND_OF_ART[stall.art];
}
/** How a list of stalls is ordered. There is no other order: stalls are never ranked. */
export type StallOrder = 'fair' | 'nearest';

/**
 * The filters shared by Home and Explore. `null` (or no kind chosen) means "any".
 * A dish passes when it passes every filter in effect; see `filterDishes` and `filterStalls`.
 */
export interface Filters {
  openNow: boolean;
  fitsMe: boolean;
  priceUnder: PriceCap | null;
  kinds: FoodKind[];
  withinM: Distance | null;
}

export const NO_FILTERS: Filters = { openNow: false, fitsMe: false, priceUnder: null, kinds: [], withinM: null };

export interface FilterContext {
  profile: Profile; stalls: Stall[]; updates: StatusUpdate[]; now: Date;
  /** The visitor's location, once they have shared it. Without it the distance filter is ignored. */
  here?: LatLng | null;
}

/** One filter in effect, as the filter bar shows it: each can be turned off on its own. */
export type ActiveFilter =
  | { key: 'openNow' } | { key: 'fitsMe' } | { key: 'price'; cap: PriceCap }
  | { key: 'kind'; kind: FoodKind } | { key: 'distance'; m: Distance };

/** The filters that change what is shown: "Fits my diet" needs a profile, a distance needs the location. */
export function activeFilters(f: Filters, ctx: { profile: Profile; here?: LatLng | null }): ActiveFilter[] {
  const on: ActiveFilter[] = [];
  if (f.openNow) on.push({ key: 'openNow' });
  if (f.fitsMe && !isProfileEmpty(ctx.profile)) on.push({ key: 'fitsMe' });
  if (f.priceUnder !== null) on.push({ key: 'price', cap: f.priceUnder });
  for (const kind of FOOD_KINDS) if (f.kinds.includes(kind)) on.push({ key: 'kind', kind });
  if (f.withinM !== null && ctx.here) on.push({ key: 'distance', m: f.withinM });
  return on;
}

/** `f` with one filter turned off. */
export function withoutFilter(f: Filters, which: ActiveFilter): Filters {
  switch (which.key) {
    case 'openNow': return { ...f, openNow: false };
    case 'fitsMe': return { ...f, fitsMe: false };
    case 'price': return { ...f, priceUnder: null };
    case 'kind': return { ...f, kinds: f.kinds.filter((k) => k !== which.kind) };
    case 'distance': return { ...f, withinM: null };
  }
}

/** The stall-level filters: kind of food, distance (only with a location) and open now. */
function stallPasses(stall: Stall, f: Filters, ctx: FilterContext): boolean {
  if (f.kinds.length > 0 && !f.kinds.includes(foodKindOf(stall))) return false;
  if (f.withinM !== null && ctx.here && distanceM(ctx.here, stall.geo) > f.withinM) return false;
  if (f.openNow && !isOpenCandidate(displayStatus(stall, latestUpdate(ctx.updates, stall.id), ctx.now).state)) return false;
  return true;
}

/** The dishes, in the order given, that pass every filter in effect, their stall's included. */
export function filterDishes(dishes: Dish[], f: Filters, ctx: FilterContext): Dish[] {
  const { profile, stalls, now } = ctx;
  const byStall = f.openNow || f.kinds.length > 0 || (f.withinM !== null && !!ctx.here);
  const passing = new Map<string, boolean>();
  const stallOk = (id: string) => {
    let ok = passing.get(id);
    if (ok === undefined) {
      const stall = stalls.find((s) => s.id === id);
      ok = stall !== undefined && stallPasses(stall, f, ctx);
      passing.set(id, ok);
    }
    return ok;
  };
  return dishes.filter((d) => {
    if (f.priceUnder !== null && d.price.max > f.priceUnder) return false;
    if (f.fitsMe && !isProfileEmpty(profile) && dietFit(d, profile).fit === 'not_for_you') return false;
    if (f.openNow && !isSoldToday(d, now)) return false;
    return !byStall || stallOk(d.stallId);
  });
}

/**
 * The stalls, in the order given, that pass the stall-level filters and have at least one of `dishes`
 * that passes every filter. With no filter in effect, all of them.
 */
export function filterStalls(stalls: Stall[], dishes: Dish[], f: Filters, ctx: FilterContext): Stall[] {
  if (activeFilters(f, ctx).length === 0) return stalls;
  const ids = new Set(filterDishes(dishes, f, ctx).map((d) => d.stallId));
  return stalls.filter((s) => ids.has(s.id));
}

/** `stalls` as given (the fair order), or nearest first when that is chosen and the location is known. */
export function orderStalls(stalls: Stall[], order: StallOrder, here: LatLng | null | undefined): Stall[] {
  return order === 'nearest' && here ? sortByDistance(stalls, here) : stalls;
}

const FIT_RANK = { fits: 0, ask_first: 1, not_for_you: 2 } as const;

/**
 * "Good right now": dishes of stalls that are open candidates and sold today first, then by diet
 * fit (not with an empty profile), then seed order. Sorts only; nothing is removed.
 */
export function sortForNow(
  dishes: Dish[],
  ctx: { profile: Profile; stalls: Stall[]; updates: StatusUpdate[]; now: Date },
): Dish[] {
  const { profile, stalls, updates, now } = ctx;
  const byFit = !isProfileEmpty(profile);
  const keyed = dishes.map((dish, index) => {
    const stall = stalls.find((s) => s.id === dish.stallId);
    const open = stall !== undefined
      && isOpenCandidate(displayStatus(stall, latestUpdate(updates, stall.id), now).state)
      && isSoldToday(dish, now);
    return { dish, index, open: open ? 0 : 1, fit: byFit ? FIT_RANK[dietFit(dish, profile).fit] : 0 };
  });
  keyed.sort((a, b) => a.open - b.open || a.fit - b.fit || a.index - b.index);
  return keyed.map((k) => k.dish);
}

/** `stalls` in two lists, each in the order given: those open or usually open now, and the rest. */
export function splitByOpen(stalls: Stall[], updates: StatusUpdate[], now: Date): { open: Stall[]; rest: Stall[] } {
  const open: Stall[] = [];
  const rest: Stall[] = [];
  for (const stall of stalls) {
    const state = displayStatus(stall, latestUpdate(updates, stall.id), now).state;
    (isOpenCandidate(state) ? open : rest).push(stall);
  }
  return { open, rest };
}

/** The lowest and highest price (thousand đồng) over the listed dishes, or null when there are none. */
export function stallPriceRange(dishes: Dish[]): { min: number; max: number } | null {
  const listed = dishes.filter((d) => d.listed);
  if (listed.length === 0) return null;
  return {
    min: Math.min(...listed.map((d) => d.price.min)),
    max: Math.max(...listed.map((d) => d.price.max)),
  };
}

/** The photo that stands for a stall: its own (logo or banner), else that of its first listed dish with one. */
export function stallPhoto(stall: Stall, dishes: Dish[]): Photo | undefined {
  return stall.photo ?? dishes.find((d) => d.stallId === stall.id && d.listed && d.photo)?.photo;
}

/** The photo to show on a round plate: food first, so a stall whose own photo is its logo still shows a dish. */
export function platePhoto(stall: Stall, dishes: Dish[]): Photo | undefined {
  const food = dishes.find((d) => d.stallId === stall.id && d.listed && d.photo && d.photo.kind !== 'logo')?.photo;
  return stall.photo && stall.photo.kind !== 'logo' ? stall.photo : food ?? stall.photo;
}

/** Narrowest photo the Home hero will show across the screen. */
const HERO_MIN_WIDTH = 640;

/** The first dish, in the order given, whose photo is wide enough for the Home hero. */
export function heroDish(dishes: Dish[]): Dish | undefined {
  return dishes.find((d) => (d.photo?.width ?? 0) >= HERO_MIN_WIDTH);
}

/** The stalls that have at least one of the given dishes, in the order given. */
export function stallsOfDishes(stalls: Stall[], dishes: Dish[]): Stall[] {
  return stalls.filter((s) => dishes.some((d) => d.stallId === s.id));
}

/** Stalls ordered from nearest to farthest from `here`. */
export function sortByDistance(stalls: Stall[], here: LatLng): Stall[] {
  const away = new Map(stalls.map((s) => [s.id, distanceM(here, s.geo)]));
  return [...stalls].sort((a, b) => (away.get(a.id) ?? 0) - (away.get(b.id) ?? 0));
}
