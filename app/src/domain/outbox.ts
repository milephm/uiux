/**
 * What happens to a report or a tour request that was saved on the phone while it had no connection
 * (Phase 3, offline queue). Pure: the store in `state/outbox.ts` acts on the answer.
 */

/** How a send that failed ends: try again later, or stop and tell the visitor why. */
export type AfterFailure =
  | { kind: 'retry' }
  | { kind: 'stop'; reason: 'full' | 'tooMany' | 'refused' };

/**
 * `status` 0 with code `network` means the request never reached the server, and a server error (5xx) may pass:
 * both are tried again later. A limit (`rate_limited` lasts an hour, `too_many_pending` until the association
 * answers) is not hammered from the background: it stops, and the visitor can send again later.
 */
export function afterFailure(status: number, code: string): AfterFailure {
  if (status === 0 || code === 'network' || status >= 500) return { kind: 'retry' };
  if (code === 'full') return { kind: 'stop', reason: 'full' };
  if (code === 'rate_limited' || code === 'too_many_pending') return { kind: 'stop', reason: 'tooMany' };
  return { kind: 'stop', reason: 'refused' };
}

/** At most this many items wait on one phone, so a phone left offline cannot pile up requests. */
export const OUTBOX_MAX = 10;

/** Whether one more item may be saved. */
export const outboxHasRoom = (count: number): boolean => count < OUTBOX_MAX;
