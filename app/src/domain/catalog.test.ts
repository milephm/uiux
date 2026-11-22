import { STALLS } from '../data/stalls';
import { DISHES } from '../data/dishes';
import { PRESETS } from './substances';
import { normalise, searchDishes, rotateStalls, filterDishes } from './catalog';

const ids = (ds: { id: string }[]) => ds.map((d) => d.id);
const now = new Date('2026-11-23T01:00:00Z'); // 08:00 Vietnam
const veg = { avoid: PRESETS.vegetarian, allergies: [] };
const none = { openNow: false, fitsMe: false, under50: false };

test('search ignores diacritics and case', () => {
  expect(normalise('  Phở  BÒ ')).toBe('pho bo');
  expect(normalise('Chè đậu đen')).toBe('che dau den');
  expect(ids(searchDishes('pho', DISHES)).slice(0, 3)).toEqual(['pho-bo', 'pho-ga', 'pho-chay']); // name matches come first
  expect(ids(searchDishes('BÁNH MÌ', DISHES))).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']);
  expect(searchDishes('', DISHES)).toHaveLength(12);
  expect(searchDishes('zzz', DISHES)).toEqual([]);
});

test('fair order rotates one place per day', () => {
  expect(rotateStalls(STALLS, new Date('2026-11-23T05:00:00Z')).map((s) => s.number)).toEqual([5, 7, 11, 15, 1, 2, 3, 4]);
  expect(rotateStalls(STALLS, new Date('2026-11-24T05:00:00Z')).map((s) => s.number)).toEqual([7, 11, 15, 1, 2, 3, 4, 5]);
  expect(rotateStalls([], now)).toEqual([]);
});

test('filters', () => {
  const ctx = { profile: veg, stalls: STALLS, updates: [], now };
  expect(ids(filterDishes(DISHES, { ...none, under50: true }, ctx))).not.toContain('pho-bo');
  const fits = ids(filterDishes(DISHES, { ...none, fitsMe: true }, ctx));
  expect(fits).toEqual(expect.arrayContaining(['com-chay', 'banh-mi-chay', 'xoi-xeo']));
  expect(fits).not.toContain('pho-bo');
  // 08:00: s01–s04 and s11 usually open; s05, s07, s15 not yet
  const open = ids(filterDishes(DISHES, { ...none, openNow: true }, ctx));
  expect(open).toEqual(expect.arrayContaining(['pho-bo', 'banh-mi-chay', 'xoi-xeo', 'banh-cuon', 'ca-phe-trung']));
  expect(open).not.toContain('com-chay');
  // a sold-out message today removes the stall's dishes
  const soldOut = [{ stallId: 's01', status: 'sold_out' as const, at: '2026-11-23T00:40:00Z', source: 'vendor' as const }];
  expect(ids(filterDishes(DISHES, { ...none, openNow: true }, { ...ctx, updates: soldOut }))).not.toContain('pho-bo');
  // empty profile: "fits me" changes nothing
  expect(filterDishes(DISHES, { ...none, fitsMe: true }, { ...ctx, profile: { avoid: [], allergies: [] } })).toHaveLength(12);
});
