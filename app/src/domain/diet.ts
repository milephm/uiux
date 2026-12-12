import type { Dish, Profile, Stall, Substance } from './types';
import { inOrder } from './substances';
import { isChayDay } from './lunar';

export type Fit = 'fits' | 'ask_first' | 'not_for_you';
export type FitReason = 'contains' | 'removable' | 'may_contain' | 'unconfirmed';

/** Sorted by Substance declaration order, without duplicates. */
export function avoided(profile: Profile): Substance[] {
  return inOrder([...profile.avoid, ...profile.allergies]);
}

/** What the visitor typed in themselves: allergies first, without duplicates. */
export function others(profile: Profile): string[] {
  const seen = new Set<string>();
  return [...(profile.otherAllergies ?? []), ...(profile.otherAvoid ?? [])].filter((x) => {
    const k = x.trim().toLocaleLowerCase();
    if (k === '' || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function isProfileEmpty(profile: Profile): boolean {
  return avoided(profile).length === 0 && others(profile).length === 0;
}

/**
 * The dish's facts come from published recipes, not from the stall: a demo place whose owner has not confirmed
 * this dish on `/vendor` yet. The dish page says so and sends an allergic visitor to ask.
 */
export function factsFromRecipe(stall: Pick<Stall, 'demo'> | undefined, dish: Pick<Dish, 'stallConfirmedOn'>): boolean {
  return stall?.demo === true && dish.stallConfirmedOn === undefined;
}

/** Both the vendor and the association have confirmed the dish's contents. */
export function isConfirmed(dish: Dish): boolean {
  return Boolean(dish.vendorConfirmedOn && dish.associationVerifiedOn);
}

/** Doc 04 §5 for the listed substances; first matching rule wins. */
function listedFit(dish: Dish, profile: Profile): { fit: Fit; reason?: FitReason; substances: Substance[] } {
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
  if (!isConfirmed(dish)) {
    return { fit: 'ask_first', reason: 'unconfirmed', substances: [] };
  }
  return { fit: 'fits', substances: [] };
}

/**
 * The fit label comes from the listed substances only. What the visitor typed in under "Other" cannot be checked
 * against any dish, so it never changes the label; it comes back as `others`, things to ask the vendor about.
 */
export function dietFit(dish: Dish, profile: Profile): { fit: Fit; reason?: FitReason; substances: Substance[]; others?: string[] } {
  const verdict = listedFit(dish, profile);
  const typed = others(profile);
  return typed.length > 0 ? { ...verdict, others: typed } : verdict;
}

/** False only for a `lunar_1_15` dish on a day that is not lunar day 1 or 15. */
export function isSoldToday(dish: Dish, now: Date): boolean {
  return dish.availability !== 'lunar_1_15' || isChayDay(now);
}
