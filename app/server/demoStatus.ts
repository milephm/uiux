import { vnDate } from '../src/domain/time';

/**
 * The demo places whose owner has "reported" today, and when, as in the design ("Open · updated 07:40").
 * The other demo places stay "Usually open · not confirmed today", so Home shows both kinds.
 */
export const DEMO_OPENED: Readonly<Record<string, string>> = {
  d04: '07:40', d14: '06:55', d06: '07:05', d03: '06:50', d08: '07:20', d10: '07:10', d13: '07:30', d17: '06:45', d09: '07:25',
};

/** `message_id` prefix of the "open" report seeded for a demo place; the time it was made follows the `@`. */
export const STANDING_REPORT = 'demo-standing@';

/**
 * When a standing demo report counts as made: `hm` (Vietnam time) of the Vietnam day of `now`, or `now`
 * itself before then. Worked out on every read, so on any day (and with any demo clock) the place reads
 * "Open · updated 07:40" until its owner reports something else.
 */
export function standingAt(now: Date, hm: string): string {
  const at = new Date(`${vnDate(now)}T${hm}:00+07:00`);
  return (at.getTime() <= now.getTime() ? at : now).toISOString();
}
