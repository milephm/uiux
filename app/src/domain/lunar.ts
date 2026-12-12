const LUNAR_DAY = new Intl.DateTimeFormat('en-u-ca-chinese', {
  day: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

/**
 * The first day (mùng 1) of every lunar month from Nov 2025 to Dec 2029, as a Vietnam date. A lunar month starts on the
 * Vietnam day that holds the new moon (UTC+7). The dates come from the new-moon times of Meeus, "Astronomical
 * Algorithms" ch. 49 (accurate to about a minute; the closest call, 13 Aug 2026, is 36 minutes after midnight) and match
 * the published Vietnamese calendar for Tết 2026 (17 Feb), 2027 (6 Feb) and 2028 (26 Jan). Add the next years before
 * this table runs out; the association can also correct a date here.
 */
const MONTH_STARTS = [
  '2025-11-20', '2025-12-20', '2026-01-19', '2026-02-17', '2026-03-19', '2026-04-17',
  '2026-05-17', '2026-06-15', '2026-07-14', '2026-08-13', '2026-09-11', '2026-10-10',
  '2026-11-09', '2026-12-09', '2027-01-08', '2027-02-06', '2027-03-08', '2027-04-07',
  '2027-05-06', '2027-06-05', '2027-07-04', '2027-08-02', '2027-09-01', '2027-09-30',
  '2027-10-29', '2027-11-28', '2027-12-28', '2028-01-26', '2028-02-25', '2028-03-26',
  '2028-04-25', '2028-05-24', '2028-06-23', '2028-07-22', '2028-08-20', '2028-09-19',
  '2028-10-18', '2028-11-16', '2028-12-16', '2029-01-15', '2029-02-13', '2029-03-15',
  '2029-04-14', '2029-05-13', '2029-06-12', '2029-07-11', '2029-08-10', '2029-09-08',
  '2029-10-08', '2029-11-06', '2029-12-05',
].map((s) => Date.parse(`${s}T00:00:00Z`) / 86_400_000);

/** Day of the lunar month (1-30) from the table, or undefined for a date outside it. */
function tableDay(d: Date): number | undefined {
  // Vietnam is UTC+7 all year, so the local day number needs no time-zone lookup.
  const today = Math.floor((d.getTime() + 7 * 3_600_000) / 86_400_000);
  const first = MONTH_STARTS[0];
  const last = MONTH_STARTS[MONTH_STARTS.length - 1];
  if (first === undefined || last === undefined || today < first || today >= last) return undefined;
  let start = first;
  for (const s of MONTH_STARTS) { if (s <= today) start = s; else break; }
  return today - start + 1;
}

/**
 * Day of the lunar month (1-30) in Vietnam time.
 *
 * From the table above while the date is inside it. Outside, it falls back to the runtime's Chinese calendar, which
 * can be a day off when a new moon falls close to midnight (it reports Tết 2027, 6 Feb, as day 30).
 */
export function lunarDay(d: Date): number {
  const fromTable = tableDay(d);
  if (fromTable !== undefined) return fromTable;
  const part = LUNAR_DAY.formatToParts(d).find((p) => p.type === 'day');
  const day = Number(part?.value);
  if (!Number.isInteger(day) || day < 1 || day > 30) {
    throw new Error(`This browser gave no usable lunar day (got "${part?.value ?? ''}"); its Chinese calendar support is needed.`);
  }
  return day;
}

/** Lunar day 1 or 15 (mùng 1 and rằm), when vegetarian dishes are sold. */
export function isChayDay(d: Date): boolean {
  const day = lunarDay(d);
  return day === 1 || day === 15;
}
