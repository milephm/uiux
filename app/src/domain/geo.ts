export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_008.8;
const WALK_M_PER_MIN = 4500 / 60;
/** Farther than this from the stall, the visitor is not walking there now: the route starts at the entrance. */
const NEAR_ENOUGH_M = 3000;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres (haversine). */
export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Metres in 50 m steps (never below 50); from 1000 m, kilometres with one decimal. */
export function roundDistance(m: number): { value: number; unit: 'm' | 'km' } {
  const metres = Math.max(50, Math.round(m / 50) * 50);
  if (metres < 1000) return { value: metres, unit: 'm' };
  return { value: Math.round(m / 100) / 10, unit: 'km' };
}

/** "about 350 m", "about 1.2 km" (English; screens build their own wording on `roundDistance`). */
export function formatDistance(m: number): string {
  const { value, unit } = roundDistance(m);
  return `about ${String(value)} ${unit}`;
}

/** Minutes on foot at 4.5 km/h, rounded up, at least 1. */
export function walkMinutes(m: number): number {
  return Math.max(1, Math.ceil(m / WALK_M_PER_MIN));
}

/** Where a walking route starts: the visitor, unless their place is unknown or more than 3 km from the stall. */
export function routeStart(here: LatLng | null, stall: LatLng, entrance: LatLng): { from: LatLng; kind: 'here' | 'entrance' } {
  if (here === null || distanceM(here, stall) > NEAR_ENOUGH_M) return { from: entrance, kind: 'entrance' };
  return { from: here, kind: 'here' };
}
