import { FIXTURE_STALLS as STALLS } from '../fixtures/stalls';
import { FIXTURE_DISHES as DISHES } from '../fixtures/dishes';
import { PRESETS } from './substances';
import { dietFit } from './diet';
import {
  normalise, searchDishes, rotateStalls, filterDishes, filterStalls, activeFilters, withoutFilter, orderStalls, NO_FILTERS,
  sortForNow, sortByDistance, stallsOfDishes, splitByOpen, stallPriceRange, stallPhoto, heroDish,
  foodKindOf, FOOD_KINDS,
} from './catalog';
import { DEMO } from '../demo/places';
import { FOOD_KIND_IDS } from './foodKinds';
import type { Filters } from './catalog';
import { distanceM } from './geo';

const ids = (ds: { id: string }[]) => ds.map((d) => d.id);
const now = new Date('2026-11-23T01:00:00Z'); // 08:00 Vietnam
const veg = { avoid: PRESETS.vegetarian, allergies: [] };
const none = NO_FILTERS;

test('search ignores diacritics and case', () => {
  expect(normalise('  Phở  BÒ ')).toBe('pho bo');
  expect(normalise('Chè đậu đen')).toBe('che dau den');
  expect(ids(searchDishes('pho', DISHES, STALLS)).slice(0, 3)).toEqual(['pho-bo', 'pho-ga', 'pho-chay']); // name matches come first
  expect(ids(searchDishes('BÁNH MÌ', DISHES, STALLS))).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']);
  expect(searchDishes('', DISHES, STALLS)).toHaveLength(12);
  expect(searchDishes('zzz', DISHES, STALLS)).toEqual([]);
});

test('fair order rotates one place per day', () => {
  expect(rotateStalls(STALLS, new Date('2026-11-23T05:00:00Z')).map((s) => s.number)).toEqual([5, 7, 11, 15, 1, 2, 3, 4]);
  expect(rotateStalls(STALLS, new Date('2026-11-24T05:00:00Z')).map((s) => s.number)).toEqual([7, 11, 15, 1, 2, 3, 4, 5]);
  expect(rotateStalls([], now)).toEqual([]);
});

describe('filters', () => {
  const ctx = { profile: veg, stalls: STALLS, updates: [], now };
  const sids = (ss: { id: string }[]) => ss.map((s) => s.id);
  const stallIds = (f: Filters, c: Parameters<typeof filterStalls>[3] = ctx) => sids(filterStalls(STALLS, DISHES, f, c));
  // West of the market: s01 and s05 are within 500 m, every stall within 1 km.
  const here = { lat: 21.0348, lng: 105.845 };
  const within = (m: number) => STALLS.filter((s) => distanceM(here, s.geo) <= m).map((s) => s.id);
  const all: Filters = { openNow: true, fitsMe: true, priceUnder: 50, kinds: ['noodles', 'drinks_sweets'], withinM: 1000 };

  test('with nothing on, every dish and every stall passes, in the order given', () => {
    expect(filterDishes(DISHES, none, ctx)).toEqual(DISHES);
    expect(filterStalls(STALLS, DISHES, none, ctx)).toEqual(STALLS);
    expect(activeFilters(none, { profile: veg, here })).toEqual([]);
  });

  test('price: a dish passes when its highest price is at most the one chosen', () => {
    const under30 = ids(filterDishes(DISHES, { ...none, priceUnder: 30 }, ctx));
    expect(under30).toEqual(DISHES.filter((d) => d.price.max <= 30).map((d) => d.id));
    expect(under30).toContain('ca-phe-trung'); // 25–30k
    expect(under30).not.toContain('banh-cuon'); // 30–35k
    expect(ids(filterDishes(DISHES, { ...none, priceUnder: 50 }, ctx))).not.toContain('pho-bo'); // 45–55k
    expect(ids(filterDishes(DISHES, { ...none, priceUnder: 50 }, ctx))).toContain('pho-ga'); // 40–50k
    expect(filterDishes(DISHES, { ...none, priceUnder: 100 }, ctx)).toHaveLength(12);
  });

  test('fits my diet hides what is not for you, and changes nothing with an empty profile', () => {
    const fits = ids(filterDishes(DISHES, { ...none, fitsMe: true }, ctx));
    expect(fits).toEqual(expect.arrayContaining(['com-chay', 'banh-mi-chay', 'xoi-xeo']));
    expect(fits).not.toContain('pho-bo');
    expect(fits).toEqual(DISHES.filter((d) => dietFit(d, veg).fit !== 'not_for_you').map((d) => d.id));
    expect(filterDishes(DISHES, { ...none, fitsMe: true }, { ...ctx, profile: { avoid: [], allergies: [] } })).toHaveLength(12);
  });

  test('open now keeps the dishes of stalls open or usually open now that are sold today', () => {
    // 08:00: s01–s04 and s11 usually open; s05, s07, s15 not yet
    const open = ids(filterDishes(DISHES, { ...none, openNow: true }, ctx));
    expect(open).toEqual(expect.arrayContaining(['pho-bo', 'banh-mi-chay', 'xoi-xeo', 'banh-cuon', 'ca-phe-trung']));
    expect(open).not.toContain('com-chay');
    expect(stallIds({ ...none, openNow: true })).toEqual(['s01', 's02', 's03', 's04', 's11']);
    // a sold-out message today removes the stall's dishes
    const soldOut = [{ stallId: 's01', status: 'sold_out' as const, at: '2026-11-23T00:40:00Z', source: 'vendor' as const }];
    expect(ids(filterDishes(DISHES, { ...none, openNow: true }, { ...ctx, updates: soldOut }))).not.toContain('pho-bo');
  });

  test('kind of food keeps the stalls of the kinds chosen, and their dishes', () => {
    expect(stallIds({ ...none, kinds: ['banh_mi'] })).toEqual(['s02']);
    expect(stallIds({ ...none, kinds: ['snacks', 'drinks_sweets'] })).toEqual(['s04', 's11', 's15']);
    expect(ids(filterDishes(DISHES, { ...none, kinds: ['drinks_sweets'] }, ctx))).toEqual(['ca-phe-trung', 'che-bon-mua', 'che-dau-den']);
  });

  test('kind of food with none chosen shows every kind', () => {
    expect(stallIds({ ...none, kinds: [] })).toEqual(sids(STALLS));
    expect(filterDishes(DISHES, { ...none, kinds: [] }, ctx)).toEqual(DISHES);
  });

  test('distance keeps the stalls within that many metres of the visitor', () => {
    expect(within(500)).toEqual(['s01', 's05']);
    expect(stallIds({ ...none, withinM: 500 }, { ...ctx, here })).toEqual(within(500));
    expect(stallIds({ ...none, withinM: 1000 }, { ...ctx, here })).toEqual(within(1000));
    expect(ids(filterDishes(DISHES, { ...none, withinM: 500 }, { ...ctx, here })))
      .toEqual(['pho-bo', 'pho-ga', 'com-chay', 'pho-chay']);
  });

  test('distance without a location is ignored', () => {
    expect(stallIds({ ...none, withinM: 500 })).toEqual(sids(STALLS));
    expect(stallIds({ ...none, withinM: 500 }, { ...ctx, here: null })).toEqual(sids(STALLS));
    expect(filterDishes(DISHES, { ...none, withinM: 500 }, { ...ctx, here: null })).toEqual(DISHES);
    expect(activeFilters({ ...none, withinM: 500 }, { profile: veg, here: null })).toEqual([]);
  });

  test('two filters together: a dish must pass both', () => {
    // Rice, drinks and desserts under 30k: xôi, the egg coffee and the two chè; cơm chay and phở chay cost more.
    expect(ids(filterDishes(DISHES, { ...none, kinds: ['rice', 'drinks_sweets'], priceUnder: 30 }, ctx))).toEqual(['xoi-xeo', 'ca-phe-trung', 'che-bon-mua', 'che-dau-den']);
    expect(stallIds({ ...none, kinds: ['rice', 'drinks_sweets'], priceUnder: 30 })).toEqual(['s03', 's11', 's15']);
    // At 08:00 the phở stall is open and the bún chả stall is not.
    expect(stallIds({ ...none, kinds: ['noodles'], openNow: true })).toEqual(['s01']);
    const fitsAndCheap = ids(filterDishes(DISHES, { ...none, fitsMe: true, priceUnder: 30 }, ctx));
    expect(fitsAndCheap).toEqual(DISHES.filter((d) => d.price.max <= 30 && dietFit(d, veg).fit !== 'not_for_you').map((d) => d.id));
  });

  test('a stall with no dish that passes is not shown, even when the stall itself passes', () => {
    // s01 is a noodle stall, but both its phở cost more than 30k.
    expect(stallIds({ ...none, kinds: ['noodles'], priceUnder: 30 })).not.toContain('s01');
    // s01 and s05 are within 500 m, but none of their dishes is under 30k.
    expect(stallIds({ ...none, withinM: 500, priceUnder: 30 }, { ...ctx, here })).toEqual([]);
  });

  test('the stalls keep the order they were given in', () => {
    const rotated = rotateStalls(STALLS, now);
    expect(sids(filterStalls(rotated, DISHES, { ...none, openNow: true }, ctx))).toEqual(['s11', 's01', 's02', 's03', 's04']);
  });

  test('activeFilters lists one removable entry per filter in effect', () => {
    expect(activeFilters(all, { profile: veg, here })).toEqual([
      { key: 'openNow' }, { key: 'fitsMe' }, { key: 'price', cap: 50 },
      { key: 'kind', kind: 'noodles' }, { key: 'kind', kind: 'drinks_sweets' }, { key: 'distance', m: 1000 },
    ]);
    // "Fits my diet" is not in effect without a profile, nor a distance without a location.
    expect(activeFilters(all, { profile: { avoid: [], allergies: [] }, here: null })).toEqual([
      { key: 'openNow' }, { key: 'price', cap: 50 }, { key: 'kind', kind: 'noodles' }, { key: 'kind', kind: 'drinks_sweets' },
    ]);
  });

  test('withoutFilter turns one filter off and leaves the others', () => {
    expect(withoutFilter(all, { key: 'openNow' })).toEqual({ ...all, openNow: false });
    expect(withoutFilter(all, { key: 'fitsMe' })).toEqual({ ...all, fitsMe: false });
    expect(withoutFilter(all, { key: 'price', cap: 50 })).toEqual({ ...all, priceUnder: null });
    expect(withoutFilter(all, { key: 'kind', kind: 'noodles' })).toEqual({ ...all, kinds: ['drinks_sweets'] });
    expect(withoutFilter(all, { key: 'distance', m: 1000 })).toEqual({ ...all, withinM: null });
  });

  test('orderStalls: the order given (the fair one), or nearest first once the location is known', () => {
    const rotated = rotateStalls(STALLS, now);
    expect(orderStalls(rotated, 'fair', here)).toEqual(rotated);
    expect(orderStalls(rotated, 'nearest', null)).toEqual(rotated);
    expect(orderStalls(rotated, 'nearest', here)).toEqual(sortByDistance(rotated, here));
  });
});

describe('sortForNow', () => {
  const ctx = { profile: veg, stalls: STALLS, updates: [], now };
  const openAt8 = ['s01', 's02', 's03', 's04', 's11'];
  const rank = { fits: 0, ask_first: 1, not_for_you: 2 } as const;

  test('open stalls first, then fit, then seed order; nothing is removed', () => {
    const sorted = sortForNow(DISHES, ctx);
    expect(sorted).toHaveLength(DISHES.length);
    const open = sorted.filter((d) => openAt8.includes(d.stallId));
    expect(sorted.slice(0, open.length)).toEqual(open);
    const ranks = open.map((d) => rank[dietFit(d, veg).fit]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    expect(dietFit(sorted[0], veg).fit).toBe('fits');
    // ties keep seed order
    const ties = open.filter((d) => dietFit(d, veg).fit === 'not_for_you').map((d) => d.id);
    expect(ties).toEqual(['pho-bo', 'pho-ga', 'banh-mi-thap-cam', 'banh-cuon']);
  });

  test('an empty profile does not reorder by fit', () => {
    const sorted = sortForNow(DISHES, { ...ctx, profile: { avoid: [], allergies: [] } });
    expect(ids(sorted)).toEqual([
      'pho-bo', 'pho-ga', 'banh-mi-thap-cam', 'banh-mi-chay', 'xoi-xeo', 'banh-cuon', 'ca-phe-trung',
      'com-chay', 'pho-chay', 'bun-cha', 'che-bon-mua', 'che-dau-den',
    ]);
  });

  test('a sold-out stall and a dish not sold today drop behind', () => {
    const empty = { avoid: [], allergies: [] };
    const noon = new Date('2026-09-26T05:00:00Z'); // 12:00, lunar 16th: no chay-day phở chay
    const sorted = ids(sortForNow(DISHES, { profile: empty, stalls: STALLS, updates: [], now: noon }));
    expect(sorted.indexOf('pho-chay')).toBeGreaterThan(sorted.indexOf('ca-phe-trung'));
    const soldOut = [{ stallId: 's11', status: 'sold_out' as const, at: '2026-09-26T04:00:00Z', source: 'vendor' as const }];
    const after = ids(sortForNow(DISHES, { profile: empty, stalls: STALLS, updates: soldOut, now: noon }));
    expect(after.indexOf('ca-phe-trung')).toBeGreaterThan(after.indexOf('bun-cha'));
  });

  test('does not change its input', () => {
    const copy = [...DISHES];
    sortForNow(DISHES, ctx);
    expect(DISHES).toEqual(copy);
  });
});

test('stallsOfDishes keeps stall order and drops stalls with no dish', () => {
  const some = DISHES.filter((d) => d.id === 'com-chay' || d.id === 'pho-bo');
  expect(stallsOfDishes([...STALLS].reverse(), some).map((s) => s.id)).toEqual(['s05', 's01']);
  expect(stallsOfDishes(STALLS, [])).toEqual([]);
});

test('sortByDistance orders stalls from nearest to farthest and leaves the input alone', () => {
  const s01 = STALLS.find((s) => s.id === 's01')!; // lat 21.0345, lng 105.8495
  const s03 = STALLS.find((s) => s.id === 's03')!; // lat 21.0348, lng 105.8523
  const list = [s03, s01];
  expect(ids(sortByDistance(list, { lat: 21.0345, lng: 105.8495 }))).toEqual(['s01', 's03']);
  expect(ids(sortByDistance(list, { lat: 21.0348, lng: 105.8523 }))).toEqual(['s03', 's01']);
  expect(ids(list)).toEqual(['s03', 's01']);
});

test('search also finds a dish by its stall: name and kind, either language, accent- and case-insensitive', () => {
  expect(ids(searchDishes('co hong', DISHES, STALLS))).toEqual(['pho-bo', 'pho-ga']);
  expect(ids(searchDishes('Phở Cô Hồng', DISHES, STALLS))).toEqual(['pho-bo', 'pho-ga']);
  expect(ids(searchDishes('bánh mì anh phúc', DISHES, STALLS))).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']);
  expect(ids(searchDishes('XOI BA LAN', DISHES, STALLS))).toEqual(['xoi-xeo']);
  expect(ids(searchDishes('sticky rice', DISHES, STALLS)).slice(0, 1)).toEqual(['xoi-xeo']); // kind, English
  expect(ids(searchDishes('Egg coffee', DISHES, STALLS))).toEqual(['ca-phe-trung']);
  expect(ids(searchDishes('vegetarian', DISHES, STALLS))).toEqual(['com-chay', 'pho-chay']); // kind of stall s05
});

test('search order: dish name, then stall, then description or ingredient; seed order inside each; no duplicates', () => {
  // "bo": names (Phở bò, Chè bốn mùa), then stall name/kind, then the rest
  expect(ids(searchDishes('bo', DISHES, STALLS))).toEqual([
    'pho-bo', 'che-bon-mua', 'pho-ga', 'che-dau-den',
    'banh-mi-thap-cam', 'banh-mi-chay', 'banh-cuon', 'pho-chay',
  ]);
  // "rice": no dish is named so; four dishes of stalls whose kind says rice, then description matches
  expect(ids(searchDishes('rice', DISHES, STALLS))).toEqual([
    'xoi-xeo', 'banh-cuon', 'com-chay', 'pho-chay', 'pho-bo', 'pho-ga', 'bun-cha',
  ]);
  const hits = ids(searchDishes('bo', DISHES, STALLS));
  expect(new Set(hits).size).toBe(hits.length);
});

test('search: each word can match a different part of the dish, and common words have synonyms', () => {
  expect(ids(searchDishes('vegetarian sandwich', DISHES, STALLS))).toEqual(['banh-mi-chay']);
  expect(ids(searchDishes('veggie sandwich cart', DISHES, STALLS))).toEqual(['banh-mi-chay']);
  expect(ids(searchDishes('cafe', DISHES, STALLS))).toEqual(['ca-phe-trung']);
  expect(ids(searchDishes('bread', DISHES, STALLS))).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']);
  expect(ids(searchDishes('bahn mi', DISHES, STALLS)).slice(0, 2)).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']); // a common misspelling
  expect(ids(searchDishes('beef pho', DISHES, STALLS))).toContain('pho-bo');
  expect(ids(searchDishes('pho chay Chi Mai', DISHES, STALLS))).toEqual(['pho-chay']);
  expect(searchDishes('zzz sandwich', DISHES, STALLS)).toEqual([]);
  expect(searchDishes('the cart', DISHES, STALLS)).toEqual([]);
});

describe('splitByOpen', () => {
  const now = new Date('2026-11-23T01:00:00Z'); // 08:00 Vietnam
  const order = ['s05', 's01', 's03', 's15', 's02'].map((id) => STALLS.find((s) => s.id === id)!);

  test('keeps the given order in both halves', () => {
    const { open, rest } = splitByOpen(order, [], now);
    expect([...open, ...rest].map((s) => s.id).sort()).toEqual(order.map((s) => s.id).sort());
    const pos = (id: string) => order.findIndex((s) => s.id === id);
    for (const half of [open, rest]) {
      const positions = half.map((s) => pos(s.id));
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
    }
    expect(open.length).toBeGreaterThan(0);
    expect(rest.length).toBeGreaterThan(0);
  });

  test('a stall that reported sold out today is not open', () => {
    const before = splitByOpen(order, [], now);
    expect(before.open.map((s) => s.id)).toContain('s01');
    const after = splitByOpen(order, [{ stallId: 's01', status: 'sold_out', at: '2026-11-23T00:40:00Z', source: 'vendor' }], now);
    expect(after.open.map((s) => s.id)).not.toContain('s01');
    expect(after.rest.map((s) => s.id)).toContain('s01');
  });

  test('no stalls gives two empty lists', () => {
    expect(splitByOpen([], [], now)).toEqual({ open: [], rest: [] });
  });
});

describe('stallPriceRange', () => {
  const dish = (min: number, max: number, listed = true) => ({ ...DISHES[0], price: { ...DISHES[0].price, min, max }, listed });

  test('no dishes: no range', () => {
    expect(stallPriceRange([])).toBeNull();
  });

  test('lowest to highest over listed dishes only', () => {
    expect(stallPriceRange([dish(25, 25), dish(70, 80), dish(10, 10, false)])).toEqual({ min: 25, max: 80 });
  });

  test('only unlisted dishes: no range', () => {
    expect(stallPriceRange([dish(10, 10, false)])).toBeNull();
  });
});

describe('photos', () => {
  const photo = (width?: number) => ({ src: '/photos/x-large.webp', source: 'test image', fetchedOn: '2026-11-24', ...(width === undefined ? {} : { width }) });
  const stall = STALLS.find((s) => s.id === 's01')!;
  const own = DISHES.filter((d) => d.stallId === 's01').map((d) => ({ ...d, photo: undefined }));
  const other = { ...DISHES.find((d) => d.stallId !== 's01')!, photo: photo(800) };

  test("stallPhoto prefers the stall's own photo", () => {
    const mine = { ...photo(800), kind: 'logo' as const };
    const dishes = [{ ...own[0], photo: photo(800) }];
    expect(stallPhoto({ ...stall, photo: mine }, dishes)).toBe(mine);
  });

  test('stallPhoto falls back to the first listed dish of that stall with a photo', () => {
    const p = photo(640);
    const dishes = [other, { ...own[0], listed: false, photo: photo(800) }, own[0], { ...own[1], photo: p }];
    expect(stallPhoto({ ...stall, photo: undefined }, dishes)).toBe(p);
  });

  test('stallPhoto is undefined when neither the stall nor its dishes have one', () => {
    expect(stallPhoto({ ...stall, photo: undefined }, [other, ...own])).toBeUndefined();
    expect(stallPhoto({ ...stall, photo: undefined }, [])).toBeUndefined();
  });

  test('heroDish is the first dish whose photo is at least 640 wide', () => {
    const narrow = { ...own[0], photo: photo(512) };
    const unknown = { ...own[1], photo: photo() };
    const wide = { ...other, photo: photo(640) };
    expect(heroDish([own[0], narrow, unknown, wide, { ...other, id: 'later', photo: photo(4000) }])).toBe(wide);
  });

  test('heroDish is undefined when no dish has a wide photo', () => {
    expect(heroDish([])).toBeUndefined();
    expect(heroDish([own[0], { ...own[1], photo: photo(639) }])).toBeUndefined();
  });
});

describe('the kind of food of a stall', () => {
  test('is the one recorded for it', () => {
    expect(foodKindOf({ ...STALLS[0], art: 'bowl', foodKind: 'rice' })).toBe('rice');
  });

  test('a stall saved before kinds existed falls back on its drawing', () => {
    const old = (art: 'bowl' | 'baguette' | 'plate' | 'glass') => { const { foodKind: _k, ...s } = { ...STALLS[0], art }; return s; };
    expect(foodKindOf(old('bowl'))).toBe('noodles');
    expect(foodKindOf(old('baguette'))).toBe('banh_mi');
    expect(foodKindOf(old('plate'))).toBe('snacks');
    expect(foodKindOf(old('glass'))).toBe('drinks_sweets');
  });

  test('every fixture stall has a kind, and a sticky-rice stall drawn as a bowl is not a noodle stall', () => {
    for (const s of STALLS) expect(s.foodKind, s.id).toBeDefined();
    expect(foodKindOf(STALLS.find((s) => s.id === 's03')!)).toBe('rice');
    expect(STALLS.filter((s) => foodKindOf(s) === 'noodles').map((s) => s.id)).toEqual(['s01', 's07']);
  });
});

test('the filter offers every kind of food a stall can have, so no stall is hidden from it', () => {
  expect([...FOOD_KINDS].sort()).toEqual([...FOOD_KIND_IDS].sort());
  for (const s of DEMO.stalls) expect(FOOD_KINDS, s.id).toContain(foodKindOf(s));
});
