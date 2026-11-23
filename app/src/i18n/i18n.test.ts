import { expect, test } from 'vitest';
import { t, tParts } from '.';

test('tParts returns the text around a placeholder, in both languages', () => {
  expect(tParts('en', 'dish.newOrder.title', 'stall')).toEqual(['Start a new order at ', '?']);
  expect(tParts('vi', 'dish.newOrder.title', 'stall')).toEqual(['Bắt đầu đơn mới tại ', '?']);
});

test('tParts without the placeholder returns the whole text before', () => {
  expect(tParts('en', 'dish.add', 'stall')).toEqual([t('en', 'dish.add'), '']);
});
