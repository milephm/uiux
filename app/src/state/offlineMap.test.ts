import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { BlobSource, SavedFirstSource } from '../map/archive';
import { formatMegabytes, getSavedMap, MAP_CACHE, MAP_INFO_URL, MAP_URL, useOfflineMap } from './offlineMap';

// jsdom has no Cache Storage: a small stand-in that keeps Responses by URL.
function fakeCaches() {
  const stores = new Map<string, Map<string, { blob: () => Promise<Blob> }>>();
  return {
    has: (name: string) => Promise.resolve(stores.has(name)),
    delete: (name: string) => Promise.resolve(stores.delete(name)),
    open: (name: string) => {
      const store = stores.get(name) ?? new Map<string, { blob: () => Promise<Blob> }>();
      stores.set(name, store);
      return Promise.resolve({
        put: (url: string, res: { blob: () => Promise<Blob> }) => { store.set(url, res); return Promise.resolve(); },
        match: (url: string) => Promise.resolve(store.get(url)),
      });
    },
  };
}

const MAGIC = 'PMTiles';
const file = new TextEncoder().encode(`${MAGIC} and some tile bytes`);

/** What `fetch` gives back, in two chunks like a real download. (jsdom's Blob and Node's Response do not mix, so these are plain objects.) */
function download(body: Uint8Array) {
  const half = Math.floor(body.length / 2);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(body.slice(0, half)); controller.enqueue(body.slice(half)); controller.close(); },
  });
  return { ok: true, status: 200, body: stream };
}

function stubNetwork(opts: { body?: Uint8Array; bytes?: number; fail?: boolean } = {}) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (url === MAP_INFO_URL) return Promise.resolve({ ok: true, json: () => Promise.resolve({ bytes: opts.bytes ?? file.length, build: '20261127' }) });
    if (opts.fail) return Promise.reject(new TypeError('offline'));
    return Promise.resolve(download(opts.body ?? file));
  }));
  return calls;
}

beforeEach(async () => {
  vi.stubGlobal('caches', fakeCaches());
  vi.stubGlobal('Response', class { body: Blob; constructor(body: Blob) { this.body = body; } blob() { return Promise.resolve(this.body); } });
  await useOfflineMap.getState().remove();
  useOfflineMap.setState({ phase: 'checking', info: null, loaded: 0 });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('saving the map for offline use', () => {
  test('nothing is downloaded until asked: looking only reads the size', async () => {
    const calls = stubNetwork();
    await useOfflineMap.getState().refresh();
    expect(useOfflineMap.getState()).toMatchObject({ phase: 'idle', info: { bytes: file.length, build: '20261127' } });
    expect(calls).toEqual([MAP_INFO_URL]);
  });

  test('save downloads the file once, shows progress, keeps it, and then reads come from the phone', async () => {
    stubNetwork();
    await useOfflineMap.getState().refresh();
    const progress: number[] = [];
    const stop = useOfflineMap.subscribe((s) => { if (s.phase === 'saving') progress.push(s.loaded); });
    await useOfflineMap.getState().save();
    stop();
    expect(useOfflineMap.getState().phase).toBe('saved');
    expect(progress.at(-1)).toBe(file.length);
    expect(new Set(progress).size).toBeGreaterThan(1); // more than one step

    const blob = await getSavedMap();
    expect(blob?.size).toBe(file.length);
    const calls = stubNetwork();
    const source = new SavedFirstSource(MAP_URL);
    const bytes = new Uint8Array((await source.getBytes(0, 7)).data);
    expect(new TextDecoder().decode(bytes)).toBe(MAGIC);
    expect(calls).toEqual([]); // no request: the saved copy answered

    await useOfflineMap.getState().refresh();
    expect(useOfflineMap.getState().phase).toBe('saved');
  });

  test('a failed download keeps nothing and can be tried again', async () => {
    stubNetwork({ fail: true });
    await useOfflineMap.getState().refresh();
    await useOfflineMap.getState().save();
    expect(useOfflineMap.getState().phase).toBe('failed');
    expect(await getSavedMap()).toBeNull();

    stubNetwork();
    await useOfflineMap.getState().save();
    expect(useOfflineMap.getState().phase).toBe('saved');
  });

  test('a file that is not the map (the app’s HTML, a short download) is refused', async () => {
    stubNetwork({ body: new TextEncoder().encode('<!doctype html><title>StreetBite</title>'), bytes: file.length });
    await useOfflineMap.getState().refresh();
    await useOfflineMap.getState().save();
    expect(useOfflineMap.getState().phase).toBe('failed');
    expect(await getSavedMap()).toBeNull();

    stubNetwork({ body: file.slice(0, 12) });
    await useOfflineMap.getState().save();
    expect(useOfflineMap.getState().phase).toBe('failed');
  });

  test('remove forgets the saved copy', async () => {
    stubNetwork();
    await useOfflineMap.getState().save();
    expect(useOfflineMap.getState().phase).toBe('saved');
    await useOfflineMap.getState().remove();
    expect(useOfflineMap.getState().phase).toBe('idle');
    expect(await getSavedMap()).toBeNull();
    expect(await (caches as unknown as { has: (n: string) => Promise<boolean> }).has(MAP_CACHE)).toBe(false);
  });

  test('a browser without Cache Storage says so and downloads nothing', async () => {
    vi.stubGlobal('caches', undefined);
    const calls = stubNetwork();
    await useOfflineMap.getState().refresh();
    expect(useOfflineMap.getState().phase).toBe('unsupported');
    await useOfflineMap.getState().save();
    expect(calls).toEqual([]);
  });
});

describe('reading the map', () => {
  test('a Blob source answers byte ranges', async () => {
    const source = new BlobSource(new Blob([file]), 'k');
    expect(source.getKey()).toBe('k');
    expect(new TextDecoder().decode((await source.getBytes(8, 3)).data)).toBe('and');
  });

  test('without a saved copy the server answers, one range at a time', async () => {
    const remote = { getKey: () => 'remote', getBytes: vi.fn(() => Promise.resolve({ data: new ArrayBuffer(4) })) };
    const source = new SavedFirstSource(MAP_URL, remote);
    expect((await source.getBytes(100, 4)).data.byteLength).toBe(4);
    expect(remote.getBytes).toHaveBeenCalledWith(100, 4, undefined, undefined);
  });
});

test('the size is shown in whole megabytes, at least 1', () => {
  expect(formatMegabytes(8_088_871)).toBe('8 MB');
  expect(formatMegabytes(300)).toBe('1 MB');
});
