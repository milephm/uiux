const LUNAR_DAY = new Intl.DateTimeFormat('en-u-ca-chinese', {
  day: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

/**
 * Day of the lunar month (1-30) in Vietnam time.
 *
 * APPROXIMATION: this relies on the runtime's Chinese calendar, which can be a
 * day off when a new moon falls close to midnight (e.g. it reports Tết 2027,
 * 6 Feb, as day 30). The MVP replaces it with a table of dates checked by the
 * association (see docs/roadmap.md).
 */
export function lunarDay(d: Date): number {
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
