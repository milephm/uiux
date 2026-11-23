import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); });

test('C19: a runtime without a usable day number fails loudly instead of returning NaN', async () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts').mockReturnValue([{ type: 'month', value: 'x' }]);
  vi.resetModules();
  const { lunarDay } = await import('./lunar');
  expect(() => lunarDay(new Date('2026-11-23T01:00:00Z'))).toThrow(/lunar/i);
});

test('C19: an unparseable day number also throws', async () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts').mockReturnValue([{ type: 'day', value: 'bính' }]);
  vi.resetModules();
  const { lunarDay } = await import('./lunar');
  expect(() => lunarDay(new Date('2026-11-23T01:00:00Z'))).toThrow(/lunar/i);
});

test('lunar day 15 on 23 Nov 2026 in Vietnam', async () => {
  const { lunarDay } = await import('./lunar');
  expect(lunarDay(new Date('2026-11-23T01:00:00Z'))).toBe(15);
});
