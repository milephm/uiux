import type { Dish, Profile, Substance } from './types';
import { SUBSTANCES } from './substances';
import { isChayDay } from './lunar';

export type Fit = 'fits' | 'ask_first' | 'not_for_you';
export type FitReason = 'contains' | 'removable' | 'may_contain' | 'unconfirmed';

const ORDER = Object.keys(SUBSTANCES) as Substance[];

/** Sorted by Substance declaration order, without duplicates. */
function inOrder(items: Substance[]): Substance[] {
  return ORDER.filter((s) => items.includes(s));
}

export function avoided(profile: Profile): Substance[] {
  return inOrder([...profile.avoid, ...profile.allergies]);
}

export function isProfileEmpty(profile: Profile): boolean {
  return avoided(profile).length === 0;
}

/** Doc 04 §5; first matching rule wins. */
export function dietFit(dish: Dish, profile: Profile): { fit: Fit; reason?: FitReason; substances: Substance[] } {
  const mine = avoided(profile);
  const hits = inOrder(dish.contains.filter((s) => mine.includes(s)));
  if (hits.some((s) => !dish.removable.includes(s))) {
    return { fit: 'not_for_you', reason: 'contains', substances: hits };
  }
  if (hits.length > 0) {
    return { fit: 'ask_first', reason: 'removable', substances: hits };
  }
  const maybe = inOrder(dish.mayContain.filter((s) => mine.includes(s)));
  if (maybe.length > 0) {
    return { fit: 'ask_first', reason: 'may_contain', substances: maybe };
  }
  if (!dish.vendorConfirmedOn || !dish.associationVerifiedOn) {
    return { fit: 'ask_first', reason: 'unconfirmed', substances: [] };
  }
  return { fit: 'fits', substances: [] };
}

/** False only for a `lunar_1_15` dish on a day that is not lunar day 1 or 15. */
export function isSoldToday(dish: Dish, now: Date): boolean {
  return dish.availability !== 'lunar_1_15' || isChayDay(now);
}
