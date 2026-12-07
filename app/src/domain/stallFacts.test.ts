import { FIXTURES } from '../fixtures';
import { AREA_LABEL, areaNear, busyChart, dishFacts, quietestHour, toUsd, typicalPrice } from './stallFacts';
import type { Dish } from './types';

const dish = (over: Partial<Dish>): Dish => ({ ...FIXTURES.dishes[0], contains: [], mayContain: [], removable: [], ...over });
const priced = (k: number): Pick<Dish, 'price'> => ({ price: { min: k, max: k, confirmedOn: '2026-11-28' } });

test('busyChart takes the level from busyProfile and falls back on busyHours', () => {
  const chart = busyChart({ busyHours: [11, 12, 13], busyProfile: { 12: 3, 11: 2 } });
  const level = (hour: number) => chart.find((c) => c.hour === hour)?.level;
  expect([level(11), level(12), level(13), level(7)]).toEqual([2, 3, 3, 1]);
  expect(chart).toHaveLength(17);
  expect(chart[0]?.hour).toBe(6);
  expect(chart.at(-1)?.hour).toBe(22);
});
test('busyChart for a stall with no busy hours is all level 1', () => {
  expect(busyChart({ busyHours: [] }).every((c) => c.level === 1)).toBe(true);
});
test('quietestHour returns the earliest lowest hour from the given hour on', () => {
  const chart = busyChart({ busyHours: [], busyProfile: { 7: 2, 8: 1, 9: 1, 10: 3 } });
  expect(quietestHour(chart, 7)).toBe(8);
  expect(quietestHour(chart, 10)).toBe(11);
});
test('quietestHour on an all-equal chart returns its first hour, and null when no hour is left', () => {
  const flat = busyChart({ busyHours: [] });
  expect(quietestHour(flat, 6)).toBe(6);
  expect(quietestHour(flat, 23)).toBeNull();
});
test('typicalPrice is the median of the dish prices rounded to 5, and null for no dishes', () => {
  expect(typicalPrice([priced(50), priced(45), priced(20), priced(30)])).toBe(40);
  expect(typicalPrice([{ price: { min: 40, max: 50, confirmedOn: '2026-11-28' } }, priced(46)])).toBe(45);
  expect(typicalPrice([])).toBeNull();
});
test('toUsd converts thousands of dong to dollars rounded to cents', () => {
  expect(toUsd(45, 26000)).toBe(1.73);
  expect(toUsd(0, 26000)).toBe(0);
});
test('dishFacts reads fish sauce from contains, then removable, then none, and facts win', () => {
  expect(dishFacts(dish({ contains: ['fish_sauce'] })).fishSauce.en).toBe('Yes');
  expect(dishFacts(dish({ contains: ['fish_sauce'], removable: ['fish_sauce'] })).fishSauce.en).toBe('Yes');
  expect(dishFacts(dish({ removable: ['fish_sauce'] })).fishSauce.en).toBe('Can be left out');
  expect(dishFacts(dish({})).fishSauce).toEqual({ en: 'None', vi: 'Không' });
  const own = { en: 'None · soy dip', vi: 'Không · nước chấm đậu' };
  expect(dishFacts(dish({ contains: ['fish_sauce'], facts: { fishSauce: own } })).fishSauce).toEqual(own);
});
test('dishFacts reads broth from bone_broth and keeps spice and contains', () => {
  expect(dishFacts(dish({ contains: ['bone_broth'] })).broth).toEqual({ en: 'Bone broth', vi: 'Nước xương' });
  expect(dishFacts(dish({})).broth).toEqual({ en: 'None', vi: 'Không' });
  const f = dishFacts(dish({ spice: 2, contains: ['soy', 'gluten'], facts: { spiceNote: { en: 'Chili on the side', vi: 'Ớt để riêng' } } }));
  expect(f.spice).toEqual({ level: 2, note: { en: 'Chili on the side', vi: 'Ớt để riêng' } });
  expect(f.contains).toEqual(['soy', 'gluten']);
  expect(dishFacts(dish({ spice: 0 })).spice).toEqual({ level: 0 });
});
test('areaNear gives the area of the nearest stall that has one, and null without a position', () => {
  const stalls = [
    { geo: { lat: 21.034, lng: 105.852 }, area: 'old_quarter' as const },
    { geo: { lat: 21.005, lng: 105.843 }, area: 'bach_khoa' as const },
    { geo: { lat: 21.0, lng: 105.8 } },
  ];
  expect(areaNear(stalls, { lat: 21.0345, lng: 105.8525 })).toBe('old_quarter');
  expect(areaNear(stalls, { lat: 21.004, lng: 105.844 })).toBe('bach_khoa');
  expect(areaNear(stalls, null)).toBeNull();
  expect(areaNear([{ geo: { lat: 21, lng: 105.8 } }], { lat: 21, lng: 105.8 })).toBeNull();
});
test('AREA_LABEL names every area in both languages', () => {
  expect(AREA_LABEL.old_quarter).toEqual({ en: 'Old Quarter', vi: 'Phố cổ' });
  expect(AREA_LABEL.other.en).toBe('Hà Nội');
});
