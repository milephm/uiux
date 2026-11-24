import { create } from 'zustand';
import type { LatLng } from '../domain/geo';
import type { Stall } from '../domain/types';
import { readJson, writeJson } from './storage';

const KEY = 'streetbite.v2.routes';
const ROUTING_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
const TIMEOUT_MS = 8000;

/** A route always starts where the visitor is; routes from elsewhere (saved by older versions) are dropped. */
export type RouteFrom = 'here';

/** A walking route to a stall, as the routing server drew it. `line` is [lat, lng] pairs; `fetchedAt` is device time. */
export interface WalkRoute {
  stallId: string;
  fromKind: RouteFrom;
  distanceM: number;
  minutes: number;
  line: [number, number][];
  fetchedAt: number;
}

// --- guards ---

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(isNum);
const isWalkRoute = (v: unknown): v is WalkRoute =>
  isRec(v) && typeof v.stallId === 'string' && v.fromKind === 'here'
  && isNum(v.distanceM) && isNum(v.minutes) && Array.isArray(v.line) && v.line.length >= 2 && v.line.every(isPair)
  && isNum(v.fetchedAt);

/** The route with only the fields it keeps: the visitor's start point is never stored, even from an older save. */
const kept = (r: WalkRoute): WalkRoute => ({
  stallId: r.stallId, fromKind: r.fromKind, distanceM: r.distanceM, minutes: r.minutes, line: r.line, fetchedAt: r.fetchedAt,
});

/** The saved routes, keeping each one that is a route of the stall it is filed under. */
export function readRoutesFromStorage(): Record<string, WalkRoute> {
  const raw = readJson(KEY, null, isRec);
  if (raw === null || !isRec(raw.byStall)) return {};
  return Object.fromEntries(Object.entries(raw.byStall).filter(
    (e): e is [string, WalkRoute] => isWalkRoute(e[1]) && e[1].stallId === e[0],
  ).map(([id, r]) => [id, kept(r)]));
}

// --- routing server ---

/** The OSRM answer's first route: distance in metres, duration in seconds, the line as GeoJSON [lng, lat]. */
function firstRoute(body: unknown): { distance: number; duration: number; coordinates: [number, number][] } | null {
  if (!isRec(body) || !Array.isArray(body.routes)) return null;
  const r: unknown = body.routes[0];
  if (!isRec(r) || !isNum(r.distance) || !isNum(r.duration) || !isRec(r.geometry)) return null;
  const coordinates: unknown = r.geometry.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2 || !coordinates.every(isPair)) return null;
  return { distance: r.distance, duration: r.duration, coordinates };
}

/**
 * Asks the public OSRM foot server for a walking route from `from` to the stall. Rejects when the server
 * cannot be reached, takes more than 8 s, or answers anything but a route.
 */
export async function fetchWalkRoute(stall: Stall, from: LatLng, fromKind: RouteFrom): Promise<WalkRoute> {
  const to = stall.geo;
  const url = `${ROUTING_URL}${String(from.lng)},${String(from.lat)};${String(to.lng)},${String(to.lat)}?overview=full&geometries=geojson`;
  const abort = new AbortController();
  const timer = setTimeout(() => { abort.abort(); }, TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: abort.signal });
    if (!res.ok) throw new Error(`routing answered ${String(res.status)}`);
    const route = firstRoute(await res.json());
    if (route === null) throw new Error('routing answered no route');
    return {
      stallId: stall.id, fromKind,
      distanceM: route.distance,
      minutes: Math.max(1, Math.ceil(route.duration / 60)),
      line: route.coordinates.map(([lng, lat]) => [lat, lng]),
      fetchedAt: Date.now(),
    };
  } finally {
    clearTimeout(timer);
  }
}

// --- store ---

interface RoutesStore { byStall: Record<string, WalkRoute>; save(r: WalkRoute): void }

/** The last walking route fetched for each stall, kept on the phone so it still shows offline. */
export const useRoutes = create<RoutesStore>()((set) => ({
  byStall: readRoutesFromStorage(),
  save: (r) => set((s) => ({ byStall: { ...s.byStall, [r.stallId]: kept(r) } })),
}));

useRoutes.subscribe((s) => { writeJson(KEY, { byStall: s.byStall }); });
