/** What can be said about how busy a stall is at this hour, from its usual busy hours. */
export type BusyFact =
  | { now: 'busy'; quieterAfter: number }
  | { now: 'quiet'; busyFrom: number; busyTo: number };

/**
 * `busyHours`: the hours (0–23) that are usually busy. `hour`: the hour it is now.
 * In a busy hour: busy, with the hour the run ends. Otherwise: quiet, with the next busy run later today.
 * Null when the stall has no busy hours recorded, or none are left today: then there is nothing to show.
 */
export function busyFact(busyHours: number[], hour: number): BusyFact | null {
  const busy = new Set(busyHours);
  if (busy.has(hour)) {
    let end = hour + 1;
    while (busy.has(end)) end += 1;
    return { now: 'busy', quieterAfter: end };
  }
  const next = [...busy].filter((h) => h > hour).sort((a, b) => a - b)[0];
  if (next === undefined) return null;
  let end = next + 1;
  while (busy.has(end)) end += 1;
  return { now: 'quiet', busyFrom: next, busyTo: end };
}
