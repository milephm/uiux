import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { displayStatus } from '../domain/status';
import { DEFAULT_TOUR } from '../domain/tour';
import { FIXTURES } from '../fixtures';
import type { Snapshot } from '../shared/api';
import { fixtureSnapshot, seedCatalog, seedCatalogRaw } from '../test-utils';
import {
  getDishes, getStalls, isSnapshot, isStale, readCatalogFromStorage, useCatalog, useDishesOfStall, useStall, useTour, useUsdRate,
} from './catalog';
import { resetAllStores } from './reset';
import { useOrder, useSaved } from './stores';
import { useNow } from './useNow';

beforeEach(() => { localStorage.clear(); resetAllStores(); });
afterEach(() => { vi.useRealTimers(); });

const snap = fixtureSnapshot();

test('applySnapshot stores the data and the offset between server and device clocks', () => {
  useCatalog.getState().applySnapshot({ ...snap, serverNow: '2026-11-23T03:40:00.000Z' }, '"v1"', Date.parse('2026-11-23T03:38:30.000Z'));
  expect(useCatalog.getState().clockOffsetMs).toBe(90_000);
  expect(useCatalog.getState()).toMatchObject({ etag: '"v1"', lastSyncAt: Date.parse('2026-11-23T03:38:30.000Z') });
  expect(getStalls()).toHaveLength(8);
  expect(getDishes()).toHaveLength(FIXTURES.dishes.length);
});

test('with a demo clock the offset is left alone', () => {
  useCatalog.getState().applySnapshot({ ...snap, serverNow: '2026-11-23T03:40:00.000Z' }, '"v1"', Date.parse('2026-11-23T03:38:30.000Z'));
  useCatalog.getState().applySnapshot(
    { ...snap, serverNow: '2026-11-23T01:00:00.000Z', demoNow: '2026-11-23T01:00:00.000Z' }, '"v2"', Date.parse('2026-11-23T03:39:00.000Z'));
  expect(useCatalog.getState().clockOffsetMs).toBe(90_000);
});

test('Review Focus 1: a phone 90 s slow still shows a status stamped by the server just now', () => {
  vi.setSystemTime(new Date('2026-11-23T03:38:30.000Z')); // device clock
  seedCatalogRaw({ serverNow: '2026-11-23T03:40:00.000Z', latestUpdates: [{ stallId: 's05', status: 'open', at: '2026-11-23T03:39:50.000Z', source: 'vendor' }] });
  const { result } = renderHook(() => useNow());
  const d = displayStatus(FIXTURES.stalls[4]!, useCatalog.getState().snapshot!.latestUpdates[0], result.current);
  expect(d).toMatchObject({ state: 'open', confirmed: true, updatedAt: '10:39' });
});

test('the demo clock from the server wins over the device clock', () => {
  seedCatalog({ demoNow: '2026-11-23T01:00:00.000Z' });
  expect(renderHook(() => useNow()).result.current.toISOString()).toBe('2026-11-23T01:00:00.000Z');
});

test('isStale: offline, or more than two minutes since the last sync', () => {
  expect(isStale(1_000_000, true, 1_000_000 + 119_000)).toBe(false);
  expect(isStale(1_000_000, true, 1_000_000 + 121_000)).toBe(true);
  expect(isStale(1_000_000, false, 1_000_000)).toBe(true);
  expect(isStale(null, true, 0)).toBe(true);
});

test('Review Focus 3: a snapshot without a dish drops its order line and a saved stall that is gone', () => {
  useOrder.setState({ stallId: 's05', lines: [{ dishId: 'com-chay', qty: 1, optionIds: [] }, { dishId: 'gone', qty: 2, optionIds: [] }] });
  useSaved.setState({ ids: ['s05', 's99'] });
  seedCatalog();
  expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['com-chay']);
  expect(useOrder.getState().stallId).toBe('s05');
  expect(useSaved.getState().ids).toEqual(['s05']);
});

test('an order whose every dish is gone becomes the empty order', () => {
  useOrder.setState({ stallId: 's99', lines: [{ dishId: 'gone', qty: 1, optionIds: [] }] });
  seedCatalog();
  expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [] });
});

test('a corrupt saved catalog falls back to "no snapshot"', () => {
  localStorage.setItem('streetbite.v2.catalog', '{"snapshot":{"stalls":"nope"}}');
  expect(readCatalogFromStorage().snapshot).toBeNull();
  localStorage.setItem('streetbite.v2.catalog', '{not json');
  expect(readCatalogFromStorage()).toEqual({ snapshot: null, etag: null, lastSyncAt: null, clockOffsetMs: 0 });
});

test('the catalog is saved on the phone and read back', () => {
  seedCatalog();
  const back = readCatalogFromStorage();
  expect(back.snapshot?.stalls).toHaveLength(8);
  expect(back.etag).toBe('"v1"');
});

test('a snapshot that is not one is ignored', () => {
  seedCatalog();
  const before = useCatalog.getState().snapshot;
  useCatalog.getState().applySnapshot({ ...snap, dishes: [{ nameVi: 'no id' }] } as never, '"v9"', Date.now());
  expect(useCatalog.getState().snapshot).toBe(before);
  expect(useCatalog.getState().etag).toBe('"v1"');
});

test('selectors find a stall by id or number and the dishes of a stall', () => {
  seedCatalog();
  expect(renderHook(() => useStall('5')).result.current?.id).toBe('s05');
  expect(renderHook(() => useStall('S05')).result.current?.id).toBe('s05');
  expect(renderHook(() => useDishesOfStall('s05')).result.current.map((d) => d.id)).toEqual(['com-chay', 'pho-chay']);
});

// A snapshot whose ids are fine but which lacks fields the screens read.
const missingFields: Array<[string, (s: Snapshot) => Snapshot]> = [
  ['stall without number', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, number: undefined as never }, ...s.stalls.slice(1)] })],
  ['stall without name', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, name: 5 as never }, ...s.stalls.slice(1)] })],
  ['stall without listed', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, listed: undefined as never }, ...s.stalls.slice(1)] })],
  ['stall without geo', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, geo: undefined as never }, ...s.stalls.slice(1)] })],
  ['stall geo.lng not a number', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, geo: { lat: 1, lng: '2' as never } }, ...s.stalls.slice(1)] })],
  ['stall without pattern', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, pattern: undefined as never }, ...s.stalls.slice(1)] })],
  ['stall pattern.usuallyEndsBy missing', (s) => ({ ...s, stalls: [{ ...s.stalls[0]!, pattern: { ...s.stalls[0]!.pattern, usuallyEndsBy: undefined as never } }, ...s.stalls.slice(1)] })],
  ['dish without nameVi', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, nameVi: undefined as never }, ...s.dishes.slice(1)] })],
  ['dish without price', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, price: undefined as never }, ...s.dishes.slice(1)] })],
  ['dish price.max not a number', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, price: { ...s.dishes[0]!.price, max: 'x' as never } }, ...s.dishes.slice(1)] })],
  ['dish without contains', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, contains: undefined as never }, ...s.dishes.slice(1)] })],
  ['dish without mayContain', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, mayContain: 'x' as never }, ...s.dishes.slice(1)] })],
  ['dish without removable', (s) => ({ ...s, dishes: [{ ...s.dishes[0]!, removable: undefined as never }, ...s.dishes.slice(1)] })],
];

test.each(missingFields)('a snapshot with a %s is refused by applySnapshot and from storage', (_name, break_) => {
  seedCatalog();
  const before = useCatalog.getState().snapshot;
  const bad = break_(fixtureSnapshot());
  useCatalog.getState().applySnapshot(bad, '"v9"', Date.now());
  expect(useCatalog.getState().snapshot).toBe(before);
  expect(useCatalog.getState().etag).toBe('"v1"');
  localStorage.setItem('streetbite.v2.catalog', JSON.stringify({ snapshot: bad, etag: '"v9"', lastSyncAt: 1, clockOffsetMs: 0 }));
  expect(readCatalogFromStorage().snapshot).toBeNull();
});

test('the fixture snapshot passes the stricter guard', () => {
  localStorage.setItem('streetbite.v2.catalog', JSON.stringify({ snapshot: snap, etag: '"v1"', lastSyncAt: 1, clockOffsetMs: 0 }));
  expect(readCatalogFromStorage().snapshot).not.toBeNull();
});

test('isSnapshot accepts a snapshot without tour and usdRate, and one with them', () => {
  expect(isSnapshot(snap)).toBe(true);
  expect(isSnapshot({ ...snap, tour: { ...DEFAULT_TOUR, price: 750 }, usdRate: 25500 })).toBe(true);
});
test('useTour and useUsdRate give the defaults for a cached snapshot that lacks them, and the stored values otherwise', () => {
  seedCatalogRaw({});
  expect(renderHook(() => useTour()).result.current).toEqual(DEFAULT_TOUR);
  expect(renderHook(() => useUsdRate()).result.current).toBe(26000);
  seedCatalogRaw({ tour: { ...DEFAULT_TOUR, price: 750 }, usdRate: 25500 });
  expect(renderHook(() => useTour()).result.current.price).toBe(750);
  expect(renderHook(() => useUsdRate()).result.current).toBe(25500);
  seedCatalogRaw({ tour: { title: 'x' } as never, usdRate: 0 });
  expect(renderHook(() => useTour()).result.current).toEqual(DEFAULT_TOUR);
  expect(renderHook(() => useUsdRate()).result.current).toBe(26000);
});
