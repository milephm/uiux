import { expect, test } from 'vitest';
import { fixtureDish as dishById, fixtureStall as stallById } from '../fixtures/lookup';
import type { StatusUpdate } from './types';
import { PRESETS } from './substances';
import { orderWarnings } from './orderWarnings';
import { displayStatus } from './status';

const veg = { avoid: PRESETS.vegetarian, allergies: [] };
const none = { avoid: [], allergies: [] };
const MORNING = new Date('2026-11-23T01:00:00Z'); // 08:00 in Vietnam, lunar 15th
const NOT_CHAY = new Date('2026-09-26T05:00:00Z'); // lunar 16th
const update = (stallId: string, status: StatusUpdate['status'], at: string): StatusUpdate =>
  ({ stallId, status, at, source: 'vendor' });

test('nothing to warn about', () => {
  expect(orderWarnings(dishById('com-chay')!, stallById('s05')!, veg, undefined, MORNING)).toEqual([]);
  expect(orderWarnings(dishById('pho-bo')!, stallById('s01')!, none, undefined, MORNING)).toEqual([]);
});

test('a dish that is not for you', () => {
  expect(orderWarnings(dishById('pho-bo')!, stallById('s01')!, veg, undefined, MORNING)).toEqual([
    { kind: 'not_for_you', substances: ['meat', 'bone_broth', 'fish_sauce'] },
  ]);
});

test('ask first is not a warning', () => {
  expect(orderWarnings(dishById('banh-mi-chay')!, stallById('s02')!, veg, undefined, MORNING)).toEqual([]);
});

test('a lunar-only dish on an ordinary day', () => {
  const dish = dishById('pho-chay')!;
  expect(orderWarnings(dish, stallById(dish.stallId)!, none, undefined, NOT_CHAY)).toEqual([{ kind: 'not_sold_today' }]);
  expect(orderWarnings(dish, stallById(dish.stallId)!, none, undefined, MORNING)).toEqual([]);
});

test('sold out and closed carry the time they were reported', () => {
  const dish = dishById('pho-bo')!;
  const stall = stallById('s01')!;
  expect(orderWarnings(dish, stall, none, update('s01', 'sold_out', '2026-11-23T00:40:00Z'), MORNING))
    .toEqual([{ kind: 'sold_out', at: '07:40' }]);
  expect(orderWarnings(dish, stall, none, update('s01', 'closed', '2026-11-23T00:10:00Z'), MORNING))
    .toEqual([{ kind: 'closed', at: '07:10' }]);
});

test('an old update, an open update and the usual pattern do not warn', () => {
  const dish = dishById('pho-bo')!;
  const stall = stallById('s01')!;
  expect(orderWarnings(dish, stall, none, update('s01', 'sold_out', '2026-11-22T00:40:00Z'), MORNING)).toEqual([]);
  expect(orderWarnings(dish, stall, none, update('s01', 'open', '2026-11-23T00:40:00Z'), MORNING)).toEqual([]);
  expect(orderWarnings(dish, stall, none, undefined, new Date('2026-11-22T20:00:00Z'))).toEqual([]);
});

test('3a: "may be sold out" does not warn', () => {
  const dish = dishById('pho-bo')!;
  const stall = stallById('s01')!;
  const AFTER_USUAL_END = new Date('2026-11-23T05:00:00Z'); // 12:00, after the 11:30 usual end
  expect(displayStatus(stall, update('s01', 'open', '2026-11-23T00:40:00Z'), AFTER_USUAL_END).state).toBe('may_be_sold_out');
  expect(orderWarnings(dish, stall, none, update('s01', 'open', '2026-11-23T00:40:00Z'), AFTER_USUAL_END)).toEqual([]);
});

test('several reasons come in order', () => {
  const dish = dishById('pho-chay')!;
  const stall = stallById(dish.stallId)!;
  const list = orderWarnings(dish, stall, { avoid: [], allergies: ['soy'] },
    update(stall.id, 'sold_out', '2026-09-26T00:40:00Z'), NOT_CHAY);
  expect(list).toEqual([
    { kind: 'not_for_you', substances: ['soy'] },
    { kind: 'not_sold_today' },
    { kind: 'sold_out', at: '07:40' },
  ]);
});

test('few left warns before ordering, with the time it was reported (H7)', () => {
  expect(orderWarnings(dishById('pho-bo')!, stallById('s01')!, none, update('s01', 'few_left', '2026-11-23T00:40:00Z'), MORNING))
    .toEqual([{ kind: 'few_left', at: '07:40' }]);
});
