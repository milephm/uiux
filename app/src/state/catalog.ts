import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { DEFAULT_USD_RATE } from '../domain/stallFacts';
import { latestUpdate } from '../domain/status';
import { DEFAULT_TOUR, isTourConfig, type TourConfig } from '../domain/tour';
import type { Dish, Stall, StatusUpdate } from '../domain/types';
import type { Snapshot } from '../shared/api';
import { readJson, writeJson } from './storage';
import { useOrder, useSaved } from './stores';

const KEY = 'streetbite.v2.catalog';
const STALE_AFTER_MS = 120_000;
const STALE_CHECK_MS = 30_000;

// --- guards ---

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isInstant = (v: unknown): v is string => isStr(v) && !Number.isNaN(Date.parse(v));
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const isStrArray = (v: unknown): boolean => Array.isArray(v) && v.every(isStr);
const isStallShape = (v: unknown): boolean =>
  isRec(v) && isStr(v.id) && isNum(v.number) && isStr(v.name) && isBool(v.listed)
  && isRec(v.geo) && isNum(v.geo.lat) && isNum(v.geo.lng)
  && isRec(v.pattern) && isStr(v.pattern.opens) && isStr(v.pattern.usuallyEndsBy);
const isDishShape = (v: unknown): boolean =>
  isRec(v) && isStr(v.id) && isStr(v.stallId) && isStr(v.nameVi)
  && isRec(v.price) && isNum(v.price.min) && isNum(v.price.max)
  && isStrArray(v.contains) && isStrArray(v.mayContain) && isStrArray(v.removable);
const isUpdate = (v: unknown): v is StatusUpdate =>
  isRec(v) && isStr(v.stallId) && isInstant(v.at)
  && ['open', 'few_left', 'sold_out', 'closed'].includes(v.status as string) && ['vendor', 'association'].includes(v.source as string);

/** The shape of a snapshot: the clocks, the version, the entrance, and stalls and dishes with the fields the screens read. */
export function isSnapshot(v: unknown): v is Snapshot {
  return isRec(v) && isNum(v.version) && isInstant(v.serverNow) && (v.demoNow === null || isInstant(v.demoNow))
    && Array.isArray(v.stalls) && v.stalls.every(isStallShape)
    && Array.isArray(v.dishes) && v.dishes.every(isDishShape)
    && Array.isArray(v.latestUpdates) && v.latestUpdates.every(isUpdate)
    && isRec(v.entrance) && isNum(v.entrance.lat) && isNum(v.entrance.lng);
}

// --- store ---

interface CatalogData { snapshot: Snapshot | null; etag: string | null; lastSyncAt: number | null; clockOffsetMs: number }
interface CatalogActions {
  /** Stores a snapshot received at `receivedAtMs` (device clock). A body that is not a snapshot is ignored. */
  applySnapshot(s: Snapshot, etag: string, receivedAtMs: number): void;
  /** The server said nothing changed: the data we have is current as of `atMs`. */
  markSynced(atMs: number): void;
  /** Forgets the catalog, as on a phone that never loaded it. */
  clear(): void;
}

const emptyCatalog: CatalogData = { snapshot: null, etag: null, lastSyncAt: null, clockOffsetMs: 0 };

/** The saved catalog, or "no snapshot" when nothing usable is saved. Field by field, so one bad part does not lose the rest. */
export function readCatalogFromStorage(): CatalogData {
  const raw = readJson(KEY, null, isRec);
  if (raw === null || !isSnapshot(raw.snapshot)) return { ...emptyCatalog };
  return {
    snapshot: raw.snapshot,
    etag: isStr(raw.etag) ? raw.etag : null,
    lastSyncAt: isNum(raw.lastSyncAt) ? raw.lastSyncAt : null,
    clockOffsetMs: isNum(raw.clockOffsetMs) ? raw.clockOffsetMs : 0,
  };
}

/** Drops order lines of dishes and saved stalls that the snapshot no longer has. */
function prune(s: Snapshot): void {
  const dishIds = new Set(s.dishes.map((d) => d.id));
  const stallIds = new Set(s.stalls.map((st) => st.id));
  const order = useOrder.getState();
  const lines = order.lines.filter((l) => dishIds.has(l.dishId));
  if (lines.length !== order.lines.length || (order.stallId !== null && !stallIds.has(order.stallId))) {
    const keep = order.stallId !== null && stallIds.has(order.stallId) && lines.length > 0;
    useOrder.setState(keep ? { lines } : { stallId: null, lines: [] });
  }
  const saved = useSaved.getState().ids;
  const ids = saved.filter((id) => stallIds.has(id));
  if (ids.length !== saved.length) useSaved.setState({ ids });
}

export const useCatalog = create<CatalogData & CatalogActions>()((set, get) => ({
  ...readCatalogFromStorage(),
  applySnapshot: (s, etag, receivedAtMs) => {
    if (!isSnapshot(s)) return;
    set({
      snapshot: s,
      etag,
      lastSyncAt: receivedAtMs,
      clockOffsetMs: s.demoNow === null ? Date.parse(s.serverNow) - receivedAtMs : get().clockOffsetMs,
    });
    prune(s);
  },
  markSynced: (atMs) => set({ lastSyncAt: atMs }),
  clear: () => set(emptyCatalog),
}));

useCatalog.subscribe((s) => {
  writeJson(KEY, { snapshot: s.snapshot, etag: s.etag, lastSyncAt: s.lastSyncAt, clockOffsetMs: s.clockOffsetMs });
});

// --- selectors ---

const NO_STALLS: Stall[] = [];
const NO_DISHES: Dish[] = [];
const NO_UPDATES: StatusUpdate[] = [];

const findStall = (stalls: Stall[], id: string): Stall | undefined => {
  const key = id.toLowerCase();
  return stalls.find((s) => s.id === key || String(s.number) === key);
};
const findDish = (dishes: Dish[], id: string): Dish | undefined => {
  const key = id.toLowerCase();
  return dishes.find((d) => d.id === key);
};

export const getStalls = (): Stall[] => useCatalog.getState().snapshot?.stalls ?? NO_STALLS;
export const getDishes = (): Dish[] => useCatalog.getState().snapshot?.dishes ?? NO_DISHES;

export const useStalls = (): Stall[] => useCatalog((s) => s.snapshot?.stalls ?? NO_STALLS);
export const useDishes = (): Dish[] => useCatalog((s) => s.snapshot?.dishes ?? NO_DISHES);
/** The walking tour; the default for a snapshot cached before tours were sent. */
export const useTour = (): TourConfig => useCatalog((s) => (isTourConfig(s.snapshot?.tour) ? s.snapshot.tour : DEFAULT_TOUR));
const NO_TAKEN: Record<string, number> = {};
/** People asked for or confirmed on each coming tour date; none for an old snapshot. */
export const useTourTaken = (): Record<string, number> => useCatalog((s) => s.snapshot?.tourTaken ?? NO_TAKEN);
/** Dong per dollar for the "About $…" line. */
export const useUsdRate = (): number => useCatalog((s) => {
  const rate = s.snapshot?.usdRate;
  return typeof rate === 'number' && rate > 0 ? rate : DEFAULT_USD_RATE;
});

export const useLatestUpdates = (): StatusUpdate[] => useCatalog((s) => s.snapshot?.latestUpdates ?? NO_UPDATES);

/** By id (`s05`, any letter case) or by the stall's number (`5`). */
export const useStall = (id: string): Stall | undefined => useCatalog((s) => findStall(s.snapshot?.stalls ?? NO_STALLS, id));
export const useDish = (id: string): Dish | undefined => useCatalog((s) => findDish(s.snapshot?.dishes ?? NO_DISHES, id));
export function useDishesOfStall(stallId: string): Dish[] {
  const dishes = useDishes();
  return useMemo(() => dishes.filter((d) => d.stallId === stallId), [dishes, stallId]);
}
export const useLatestUpdate = (stallId: string): StatusUpdate | undefined =>
  useCatalog((s) => latestUpdate(s.snapshot?.latestUpdates ?? NO_UPDATES, stallId));

// --- staleness ---

/** True when offline, or when the last sync is more than two minutes old (or never happened). */
export function isStale(lastSyncAt: number | null, online: boolean, nowMs: number): boolean {
  return !online || lastSyncAt === null || nowMs - lastSyncAt > STALE_AFTER_MS;
}

/**
 * The device time, re-read every 30 s. Staleness compares it with `lastSyncAt`, which is device time too;
 * the demo clock and the server offset do not apply here.
 */
export function useDeviceNowMs(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), STALE_CHECK_MS);
    return () => clearInterval(id);
  }, []);
  return now;
}
