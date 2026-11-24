import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Mock } from 'vitest';
import { fixtureSnapshot, seedCatalog, snapshotResponse, stubFetch } from '../test-utils';
import { getStalls, useCatalog } from './catalog';
import { resetAllStores } from './reset';
import { startSync, syncOnce } from './sync';

let fetchMock: Mock<typeof fetch>;
const headersOf = (call: number) => fetchMock.mock.calls[call]?.[1]?.headers as Record<string, string>;

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  fetchMock = stubFetch();
  fetchMock.mockImplementation(async () => snapshotResponse());
});
afterEach(() => { vi.useRealTimers(); });

test('a 200 stores the snapshot and sends the ETag next time', async () => {
  expect(await syncOnce()).toBe('ok');
  expect(getStalls()).toHaveLength(8);
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/snapshot');
  expect(headersOf(0)['If-None-Match']).toBeUndefined();
  await syncOnce();
  expect(headersOf(1)['If-None-Match']).toBe('"v1"');
});

test('an ETag that came back weak (W/"v1") is sent back unchanged', async () => {
  fetchMock.mockImplementation(async () => snapshotResponse(undefined, 'W/"v1"'));
  await syncOnce();
  await syncOnce();
  expect(headersOf(1)['If-None-Match']).toBe('W/"v1"');
});

test('a 304 keeps the data and refreshes lastSyncAt', async () => {
  expect(await syncOnce()).toBe('ok');
  const before = useCatalog.getState().snapshot;
  useCatalog.setState({ lastSyncAt: 1 });
  fetchMock.mockImplementationOnce(async () => new Response(null, { status: 304, headers: { ETag: '"v1"' } }));
  expect(await syncOnce()).toBe('unchanged');
  expect(useCatalog.getState().snapshot).toBe(before);
  expect(useCatalog.getState().lastSyncAt).toBeGreaterThan(1);
});

test('Review Focus 2: a network error, a 500 and a body that is not a snapshot all return "failed" and keep the old snapshot', async () => {
  seedCatalog();
  useCatalog.setState({ lastSyncAt: 1 });
  const bad: Array<() => Promise<Response>> = [
    () => Promise.reject(new TypeError('offline')),
    async () => new Response('oops', { status: 500 }),
    async () => new Response('{"stalls":1}', { status: 200 }),
  ];
  for (const answer of bad) {
    fetchMock.mockImplementationOnce(answer);
    expect(await syncOnce()).toBe('failed');
    expect(getStalls()).toHaveLength(8);
    expect(useCatalog.getState().lastSyncAt).toBe(1);
  }
});

test('startSync loads at once, then every 10 s while visible, and again on online, focus and visibilitychange', async () => {
  vi.useFakeTimers();
  let visibility: DocumentVisibilityState = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  const stop = startSync();
  try {
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    visibility = 'hidden';
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  } finally {
    stop();
    Reflect.deleteProperty(document, 'visibilityState');
  }
  window.dispatchEvent(new Event('online'));
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetchMock).toHaveBeenCalledTimes(5);
});

test('two syncs at once share one request', async () => {
  const [a, b] = await Promise.all([syncOnce(), syncOnce()]);
  expect([a, b]).toEqual(['ok', 'ok']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('a snapshot with ids but without the fields screens read is "failed" and not stored', async () => {
  const bad = { ...fixtureSnapshot(), stalls: fixtureSnapshot().stalls.map((s) => ({ id: s.id })) };
  fetchMock.mockImplementation(async () => snapshotResponse(bad as never));
  expect(await syncOnce()).toBe('failed');
  expect(useCatalog.getState().snapshot).toBeNull();
});
