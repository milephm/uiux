import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); });

// After the table (Dec 2029) the runtime's calendar answers, so these two cover that path.
test('C19: a runtime without a usable day number fails loudly instead of returning NaN', async () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts').mockReturnValue([{ type: 'month', value: 'x' }]);
  vi.resetModules();
  const { lunarDay } = await import('./lunar');
  expect(() => lunarDay(new Date('2035-11-23T01:00:00Z'))).toThrow(/lunar/i);
});

test('C19: an unparseable day number also throws', async () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts').mockReturnValue([{ type: 'day', value: 'bính' }]);
  vi.resetModules();
  const { lunarDay } = await import('./lunar');
  expect(() => lunarDay(new Date('2035-11-23T01:00:00Z'))).toThrow(/lunar/i);
});

test('lunar day 15 on 23 Nov 2026 in Vietnam', async () => {
  const { lunarDay } = await import('./lunar');
  expect(lunarDay(new Date('2026-11-23T01:00:00Z'))).toBe(15);
});

test('Tết falls on the published dates: 17 Feb 2026, 6 Feb 2027, 26 Jan 2028', async () => {
  const { lunarDay } = await import('./lunar');
  for (const [day, before] of [['2026-02-17', '2026-02-16'], ['2027-02-06', '2027-02-05'], ['2028-01-26', '2028-01-25']] as const) {
    expect(lunarDay(new Date(`${day}T05:00:00Z`)), day).toBe(1);
    expect(lunarDay(new Date(`${before}T05:00:00Z`)), before).toBeGreaterThanOrEqual(29);
  }
});

test('the browser\'s calendar says 6 Feb 2027 is day 30; the table fixes it', async () => {
  const { lunarDay, isChayDay } = await import('./lunar');
  expect(lunarDay(new Date('2027-02-06T05:00:00Z'))).toBe(1);
  expect(isChayDay(new Date('2027-02-06T05:00:00Z'))).toBe(true);
  expect(isChayDay(new Date('2027-02-07T05:00:00Z'))).toBe(false);
});

test('the day changes at midnight in Vietnam, not in UTC', async () => {
  const { lunarDay } = await import('./lunar');
  // 16:59 UTC on 8 Dec 2026 is 23:59 in Vietnam (day 30); one minute later is 9 Dec, mùng 1.
  expect(lunarDay(new Date('2026-12-08T16:59:00Z'))).toBe(30);
  expect(lunarDay(new Date('2026-12-08T17:00:00Z'))).toBe(1);
});

test('2027 has 13 lunar months starting in it (a leap month), each day count from 1 to 30', async () => {
  const { lunarDay } = await import('./lunar');
  const days = Array.from({ length: 365 }, (_, i) => lunarDay(new Date(Date.UTC(2027, 0, 1 + i, 5))));
  expect(days.filter((d) => d === 1)).toHaveLength(13);
  // The 15th of the month that began on 28 Dec falls in 2028.
  expect(days.filter((d) => d === 15)).toHaveLength(12);
  expect(Math.min(...days)).toBe(1);
  expect(Math.max(...days)).toBeLessThanOrEqual(30);
});
