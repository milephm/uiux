import { distanceM, type LatLng } from './geo';
import type { Area, Bilingual, BusyLevel, Dish, Stall, Substance } from './types';

/** One entry per hour from `fromHour` to `toHour` inclusive: the stall's usual busy level at that hour. */
export function busyChart(
  stall: Pick<Stall, 'busyHours' | 'busyProfile'>, fromHour = 6, toHour = 22,
): { hour: number; level: BusyLevel }[] {
  const busy = new Set(stall.busyHours);
  const chart: { hour: number; level: BusyLevel }[] = [];
  for (let hour = fromHour; hour <= toHour; hour += 1) {
    chart.push({ hour, level: stall.busyProfile?.[hour] ?? (busy.has(hour) ? 3 : 1) });
  }
  return chart;
}

/** The quietest hour at or after `fromHour` (the earliest of equals), or null when the chart has none left. */
export function quietestHour(chart: { hour: number; level: BusyLevel }[], fromHour: number): number | null {
  let best: { hour: number; level: BusyLevel } | null = null;
  for (const entry of chart) {
    if (entry.hour >= fromHour && (best === null || entry.level < best.level)) best = entry;
  }
  return best?.hour ?? null;
}

/** The middle price of a stall's dishes, in thousands of dong rounded to the nearest 5; null for no dishes. */
export function typicalPrice(dishes: Pick<Dish, 'price'>[]): number | null {
  if (dishes.length === 0) return null;
  const mids = dishes.map((d) => (d.price.min + d.price.max) / 2).sort((a, b) => a - b);
  const half = Math.floor(mids.length / 2);
  const median = mids.length % 2 === 1 ? mids[half]! : (mids[half - 1]! + mids[half]!) / 2;
  return Math.round(median / 5) * 5;
}

/** Vietnamese dong per US dollar when no rate is stored. */
export const DEFAULT_USD_RATE = 26000;

/** Thousands of dong to dollars, rounded to cents. */
export function toUsd(k: number, vndPerUsd: number): number {
  return Math.round((k * 1000 / vndPerUsd) * 100) / 100;
}

const NONE: Bilingual = { en: 'None', vi: 'Không' };

/** The four tiles of the Dish page: each part comes from `dish.facts` first, then from the dish's other fields. */
export function dishFacts(dish: Dish): {
  fishSauce: Bilingual; broth: Bilingual; spice: { level: 0 | 1 | 2 | 3; note?: Bilingual }; contains: Substance[];
} {
  const fishSauce = dish.facts?.fishSauce
    ?? (dish.contains.includes('fish_sauce') ? { en: 'Yes', vi: 'Có' }
      : dish.removable.includes('fish_sauce') ? { en: 'Can be left out', vi: 'Có thể bỏ' }
        : NONE);
  const broth = dish.facts?.broth ?? (dish.contains.includes('bone_broth') ? { en: 'Bone broth', vi: 'Nước xương' } : NONE);
  const note = dish.facts?.spiceNote;
  return { fishSauce, broth, spice: { level: dish.spice, ...(note ? { note } : {}) }, contains: dish.contains };
}

export const AREA_LABEL: Record<Area, Bilingual> = {
  old_quarter: { en: 'Old Quarter', vi: 'Phố cổ' },
  bach_khoa: { en: 'Bách Khoa', vi: 'Bách Khoa' },
  other: { en: 'Hà Nội', vi: 'Hà Nội' },
};

/** The area of the stall nearest to `from` among those that have one; null without a position or any area. */
export function areaNear(stalls: Pick<Stall, 'geo' | 'area'>[], from: LatLng | null): Area | null {
  if (from === null) return null;
  let best: { area: Area; metres: number } | null = null;
  for (const s of stalls) {
    if (s.area === undefined) continue;
    const metres = distanceM(from, s.geo);
    if (best === null || metres < best.metres) best = { area: s.area, metres };
  }
  return best?.area ?? null;
}
