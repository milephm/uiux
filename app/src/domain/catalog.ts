import type { Dish, Profile, Stall, StatusUpdate } from './types';
import { displayStatus, isOpenCandidate, latestUpdate } from './status';
import { dietFit, isProfileEmpty, isSoldToday } from './diet';
import { vnEpochDay } from './time';
import { normalise } from './text';

export { normalise };

/** Name matches first, then description or ingredient matches; each group in seed order. */
export function searchDishes(query: string, dishes: Dish[]): Dish[] {
  const q = normalise(query);
  if (q === '') return dishes;
  const byName: Dish[] = [];
  const byOther: Dish[] = [];
  for (const d of dishes) {
    if (normalise(d.nameVi).includes(q)) {
      byName.push(d);
    } else if (
      normalise(d.desc.en).includes(q) ||
      normalise(d.desc.vi).includes(q) ||
      d.ingredients.some((i) => normalise(i.vi).includes(q) || normalise(i.en).includes(q))
    ) {
      byOther.push(d);
    }
  }
  return [...byName, ...byOther];
}

/** Sorted by stall number, then rotated left by one place per Vietnam day. */
export function rotateStalls(stalls: Stall[], now: Date): Stall[] {
  if (stalls.length === 0) return [];
  const sorted = [...stalls].sort((a, b) => a.number - b.number);
  const shift = vnEpochDay(now) % sorted.length;
  return [...sorted.slice(shift), ...sorted.slice(0, shift)];
}

export interface Filters { openNow: boolean; fitsMe: boolean; under50: boolean }

export function filterDishes(
  dishes: Dish[],
  f: Filters,
  ctx: { profile: Profile; stalls: Stall[]; updates: StatusUpdate[]; now: Date },
): Dish[] {
  const { profile, stalls, updates, now } = ctx;
  return dishes.filter((d) => {
    if (f.under50 && d.price.max > 50) return false;
    if (f.fitsMe && !isProfileEmpty(profile) && dietFit(d, profile).fit === 'not_for_you') return false;
    if (f.openNow) {
      const stall = stalls.find((s) => s.id === d.stallId);
      if (!stall) return false;
      const state = displayStatus(stall, latestUpdate(updates, stall.id), now).state;
      if (!isOpenCandidate(state) || !isSoldToday(d, now)) return false;
    }
    return true;
  });
}
