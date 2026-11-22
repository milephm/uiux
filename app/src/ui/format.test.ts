import { expect, test } from 'vitest';
import { formatDate, formatPrice } from './format';

test('price range and single price', () => {
  expect(formatPrice({ min: 35, max: 40 })).toBe('35–40k');
  expect(formatPrice({ min: 35, max: 35 })).toBe('35k');
});

test('dates per language', () => {
  expect(formatDate('en', '2026-11-12')).toBe('12 Nov 2026');
  expect(formatDate('vi', '2026-11-12')).toBe('12/11/2026');
  expect(formatDate('en', '2026-01-05')).toBe('5 Jan 2026');
});
