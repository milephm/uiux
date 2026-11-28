import { create } from 'zustand';

/** The map of Hà Nội, built by `scripts/build-map.ts` (see `docs/map-data.md`). */
export const MAP_URL = '/map/hanoi.pmtiles';
/** Written beside the map by the build: its size in bytes and the Protomaps build it comes from. */
export const MAP_INFO_URL = '/map/hanoi.json';
export const MAP_CACHE = 'streetbite-map';

export interface MapInfo { bytes: number; build: string }

export type MapPhase =
  | 'checking' // looking at what is on the phone
  | 'idle' // not saved
  | 'saving'
  | 'saved'
  | 'failed' // the last try did not finish; nothing was kept
  | 'unsupported'; // this browser cannot keep files for offline use

export interface OfflineMapState {
  phase: MapPhase
  /** Known once the map's size has been read; `null` while unknown or when the server has no map. */
  info: MapInfo | null
  loaded: number
  save: () => Promise<void>
  cancel: () => void
  remove: () => Promise<void>
  /** Reads what is on the phone and the map's size. Safe to call again. */
  refresh: () => Promise<void>
}

const cachesApi = (): CacheStorage | null => (typeof caches === 'undefined' ? null : caches);

/** A Blob of the saved map, or `null` when it is not saved. Read once, then kept until the saved copy changes. */
let savedBlob: Promise<Blob | null> | null = null;

export function getSavedMap(): Promise<Blob | null> {
  savedBlob ??= (async () => {
    try {
      const store = cachesApi();
      if (!store || !(await store.has(MAP_CACHE))) return null;
      const hit = await (await store.open(MAP_CACHE)).match(MAP_URL);
      return hit ? await hit.blob() : null;
    } catch {
      return null;
    }
  })();
  return savedBlob;
}

function forgetSavedBlob() { savedBlob = null; }

async function readInfo(): Promise<MapInfo | null> {
  try {
    const res = await fetch(MAP_INFO_URL, { cache: 'no-cache' });
    if (!res.ok) return null;
    const j = (await res.json()) as Partial<MapInfo>;
    return typeof j.bytes === 'number' && j.bytes > 0 && typeof j.build === 'string' ? { bytes: j.bytes, build: j.build } : null;
  } catch {
    return null;
  }
}

/** A PMTiles file starts with these seven bytes; Pages answers a missing file with the app's HTML, which does not. */
function looksLikeMap(bytes: Uint8Array): boolean {
  return 'PMTiles'.split('').every((c, i) => bytes[i] === c.charCodeAt(0));
}

let controller: AbortController | null = null;

export const useOfflineMap = create<OfflineMapState>((set, get) => ({
  phase: 'checking',
  info: null,
  loaded: 0,

  async refresh() {
    if (get().phase === 'saving') return;
    if (!cachesApi()) { set({ phase: 'unsupported' }); return; }
    const saved = await getSavedMap();
    const info = get().info ?? (await readInfo());
    set({ phase: saved ? 'saved' : 'idle', info, loaded: 0 });
  },

  async save() {
    const store = cachesApi();
    if (!store) { set({ phase: 'unsupported' }); return; }
    if (get().phase === 'saving') return;
    const info = get().info ?? (await readInfo());
    controller = new AbortController();
    const { signal } = controller;
    set({ phase: 'saving', info, loaded: 0 });
    // The map's code is not in the precache (it would put the app over its 2 MB budget); loading it now lets
    // the service worker keep it, so the saved map can also be drawn offline.
    void import('../ui/StallMap').catch(() => undefined);
    try {
      const res = await fetch(MAP_URL, { signal, cache: 'no-store' });
      if (!res.ok || !res.body) throw new Error(`Map download: ${String(res.status)}`);
      const reader = res.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value as Uint8Array<ArrayBuffer>);
        loaded += value.length;
        set({ loaded });
      }
      if (chunks.length === 0 || !looksLikeMap(chunks[0]!)) throw new Error('Not a map file');
      if (info && loaded !== info.bytes) throw new Error('The map file is not the size it should be');
      const blob = new Blob(chunks, { type: 'application/octet-stream' });
      const target = await store.open(MAP_CACHE);
      await target.put(MAP_URL, new Response(blob, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(loaded) } }));
      forgetSavedBlob();
      // Ask the browser not to drop the file when the phone is short of space. It may say no; the map still works.
      try { await navigator.storage.persist(); } catch { /* optional */ }
      set({ phase: 'saved', loaded });
    } catch {
      // Cancelled, offline or full: nothing half-written is kept.
      set({ phase: signal.aborted ? 'idle' : 'failed', loaded: 0 });
    } finally {
      controller = null;
    }
  },

  cancel() { controller?.abort(); },

  async remove() {
    try { await cachesApi()?.delete(MAP_CACHE); } catch { /* nothing to remove */ }
    forgetSavedBlob();
    set({ phase: cachesApi() ? 'idle' : 'unsupported', loaded: 0 });
  },
}));

/** "8 MB": whole megabytes, at least 1. */
export function formatMegabytes(bytes: number): string {
  return `${String(Math.max(1, Math.round(bytes / 1_000_000)))} MB`;
}
