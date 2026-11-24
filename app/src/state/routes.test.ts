import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FIXTURES } from '../fixtures';
import type { Stall } from '../domain/types';
import { stubFetch } from '../test-utils';
import { resetAllStores } from './reset';
import { fetchWalkRoute, readRoutesFromStorage, useRoutes } from './routes';
import type { WalkRoute } from './routes';

const stall: Stall = { ...FIXTURES.stalls[0]!, geo: { lat: 21.031, lng: 105.8472 } };
const from = { lat: 21.0318, lng: 105.8523 };

const osrm = (body: unknown) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status: 200, headers: { 'Content-Type': 'application/json' },
});
const answer = {
  code: 'Ok',
  routes: [{
    distance: 612, duration: 450.2,
    geometry: { type: 'LineString', coordinates: [[105.8523, 21.0318], [105.8500, 21.0315], [105.8472, 21.031]] },
  }],
};

beforeEach(() => { localStorage.clear(); resetAllStores(); });
afterEach(() => { vi.useRealTimers(); });

test('fetchWalkRoute asks for lng,lat order and maps the answer', async () => {
  const fetchMock = stubFetch();
  fetchMock.mockResolvedValue(osrm(answer));
  const route = await fetchWalkRoute(stall, from, 'here');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const url = String(fetchMock.mock.calls[0]![0]);
  expect(url).toBe('https://routing.openstreetmap.de/routed-foot/route/v1/foot/105.8523,21.0318;105.8472,21.031?overview=full&geometries=geojson');
  expect(url).toContain('/foot/105.8523,21.0318;105.8472,21.031?');
  expect(route).toMatchObject({ stallId: stall.id, distanceM: 612, minutes: 8, fromKind: 'here' });
  expect(route.line[0]).toEqual([21.0318, 105.8523]);
  expect(route.line).toHaveLength(3);
  expect(route.fetchedAt).toBeTypeOf('number');
});

test('a malformed or failed answer rejects', async () => {
  const fetchMock = stubFetch();
  fetchMock.mockResolvedValueOnce(osrm({ code: 'Ok', routes: [] }));
  await expect(fetchWalkRoute(stall, from, 'here')).rejects.toThrow();
  fetchMock.mockResolvedValueOnce(osrm('not json'));
  await expect(fetchWalkRoute(stall, from, 'here')).rejects.toThrow();
  fetchMock.mockResolvedValueOnce(osrm({ routes: [{ distance: 'far', duration: 1, geometry: { coordinates: [] } }] }));
  await expect(fetchWalkRoute(stall, from, 'here')).rejects.toThrow();
  fetchMock.mockResolvedValueOnce(new Response('busy', { status: 429 }));
  await expect(fetchWalkRoute(stall, from, 'here')).rejects.toThrow();
});

test('a routing server that does not answer within 8 seconds is given up on', async () => {
  vi.useFakeTimers();
  const fetchMock = stubFetch();
  fetchMock.mockImplementation((_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => { reject(new DOMException('aborted', 'AbortError')); });
  }));
  const pending = fetchWalkRoute(stall, from, 'here');
  const settled = vi.fn();
  pending.then(settled, settled);
  await vi.advanceTimersByTimeAsync(7_900);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  await expect(pending).rejects.toThrow();
});

const saved: WalkRoute = {
  stallId: 's01', fromKind: 'here', distanceM: 612, minutes: 8,
  line: [[21.0318, 105.8523], [21.031, 105.8472]], fetchedAt: 1_795_000_000_000,
};

test('useRoutes keeps one route per stall and saves it under streetbite.v2.routes', () => {
  useRoutes.getState().save(saved);
  useRoutes.getState().save({ ...saved, distanceM: 700 });
  expect(Object.keys(useRoutes.getState().byStall)).toEqual(['s01']);
  expect(useRoutes.getState().byStall['s01']?.distanceM).toBe(700);
  const stored = JSON.parse(localStorage.getItem('streetbite.v2.routes') ?? 'null') as { byStall: Record<string, WalkRoute> };
  expect(stored.byStall['s01']).toEqual({ ...saved, distanceM: 700 });
  expect(readRoutesFromStorage()).toEqual({ s01: { ...saved, distanceM: 700 } });
});

test('the stored routes carry no start point', () => {
  useRoutes.getState().save({ ...saved, from } as WalkRoute);
  const raw = localStorage.getItem('streetbite.v2.routes') ?? '';
  expect(raw).not.toContain('"from"');
  expect(Object.keys(useRoutes.getState().byStall['s01'] ?? {})).not.toContain('from');
});

test('a route stored with a start point still loads, and is rewritten without it', () => {
  localStorage.setItem('streetbite.v2.routes', JSON.stringify({ byStall: { s01: { ...saved, from } } }));
  const loaded = readRoutesFromStorage();
  expect(loaded['s01']).toBeDefined();
  expect(Object.keys(loaded['s01'] ?? {})).not.toContain('from');
  useRoutes.setState({ byStall: loaded });
  useRoutes.getState().save(loaded['s01'] as WalkRoute);
  expect(localStorage.getItem('streetbite.v2.routes')).not.toContain('"from"');
});

test('saved routes that are not routes are dropped one by one', () => {
  localStorage.setItem('streetbite.v2.routes', JSON.stringify({ byStall: {
    s01: saved,
    s02: { ...saved, stallId: 's02', line: 'nope' },
    s03: { ...saved, stallId: 's03', fromKind: 'car' },
    s05: { ...saved, stallId: 's05', fromKind: 'entrance' }, // from Hoàn Kiếm Lake, saved by an older version
    s04: { ...saved, stallId: 's09' },
  } }));
  expect(readRoutesFromStorage()).toEqual({ s01: saved });
  localStorage.setItem('streetbite.v2.routes', '{not json');
  expect(readRoutesFromStorage()).toEqual({});
});
