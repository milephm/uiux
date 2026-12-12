import { expect, test } from 'vitest';
import { formatDate, formatPrice, formatPriceDate } from './format';

test('price range and single price', () => {
  expect(formatPrice({ min: 35, max: 40 })).toBe('35,000–40,000₫');
  expect(formatPrice({ min: 35, max: 35 })).toBe('35,000₫');
});

test('dates per language', () => {
  expect(formatDate('en', '2026-11-12')).toBe('12 Nov 2026');
  expect(formatDate('vi', '2026-11-12')).toBe('12/11/2026');
  expect(formatDate('en', '2026-01-05')).toBe('5 Jan 2026');
});

test('a price date shows only the precision it has', () => {
  expect(formatPriceDate('en', '2026-06-08')).toBe('8 Jun 2026');
  expect(formatPriceDate('vi', '2026-06-08')).toBe('08/06/2026');
  expect(formatPriceDate('en', '2026-07-01', 'month')).toBe('Jul 2026');
  expect(formatPriceDate('vi', '2026-07-01', 'month')).toBe('tháng 7/2026');
  expect(formatPriceDate('en', '2026-01-01', 'year')).toBe('2026');
  expect(formatPriceDate('vi', '2026-01-01', 'year')).toBe('2026');
});
