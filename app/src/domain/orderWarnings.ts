import type { Dish, Profile, Stall, StatusUpdate, Substance } from './types';
import { dietFit, isSoldToday } from './diet';
import { displayStatus } from './status';

export type OrderWarning =
  | { kind: 'not_for_you'; substances: Substance[] }
  | { kind: 'not_sold_today' }
  | { kind: 'few_left'; at: string }
  | { kind: 'sold_out'; at: string }
  | { kind: 'closed'; at: string };

/**
 * Reasons to ask before adding `dish` to the order, in the order they are shown.
 * Only what the app knows: the usual-pattern states do not warn.
 */
export function orderWarnings(
  dish: Dish, stall: Stall, profile: Profile, latest: StatusUpdate | undefined, now: Date,
): OrderWarning[] {
  const out: OrderWarning[] = [];
  const fit = dietFit(dish, profile);
  if (fit.fit === 'not_for_you') out.push({ kind: 'not_for_you', substances: fit.substances });
  if (!isSoldToday(dish, now)) out.push({ kind: 'not_sold_today' });
  const status = displayStatus(stall, latest, now);
  if (status.state === 'few_left' && status.updatedAt) out.push({ kind: 'few_left', at: status.updatedAt });
  if (status.state === 'sold_out' && status.updatedAt) out.push({ kind: 'sold_out', at: status.updatedAt });
  if (status.state === 'closed' && status.updatedAt) out.push({ kind: 'closed', at: status.updatedAt });
  return out;
}
