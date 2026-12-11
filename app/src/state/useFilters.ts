import { useMemo } from 'react';
import { create } from 'zustand';
import { activeFilters, filterDishes, filterStalls, NO_FILTERS, orderStalls, sortForNow, withoutFilter } from '../domain/catalog';
import type { ActiveFilter, Distance, FilterContext, Filters, PriceCap, StallOrder } from '../domain/catalog';
import { distanceM } from '../domain/geo';
import type { LatLng } from '../domain/geo';
import type { Dish, FoodKind, Stall } from '../domain/types';
import { useDishes, useLatestUpdates, useStalls } from './catalog';
import { DEMO_HERE, LOCATION_TIMEOUT_MS, usesDemoLocation } from './location';
import { useProfile } from './stores';
import { useNow } from './useNow';

export { LOCATION_TIMEOUT_MS };

/** What asked for the visitor's location: a distance, or the "Nearest" order. */
export type LocationNeed = 'distance' | 'order';

interface FilterState {
  filters: Filters;
  order: StallOrder;
  /** The visitor's location, known only after they chose a distance or "Nearest" and shared it. */
  here: LatLng | null;
  /** A location request is under way for this choice. */
  locating: LocationNeed | null;
  /** The last location request failed; the choice that asked went back to its default. */
  locationOff: LocationNeed | null;
  /** Home has set its starting filters ("Open now", and "Fits my diet" when there is a profile) once this session. */
  defaulted: boolean;
  /** Turns the starting filters on, once: later visits keep whatever the visitor chose. */
  applyDefaults(on: { openNow: boolean; fitsMe: boolean }): void;
  toggle(key: 'openNow' | 'fitsMe'): void;
  setPrice(cap: PriceCap | null): void;
  toggleKind(kind: FoodKind): void;
  setDistance(m: Distance | null): void;
  setOrder(order: StallOrder): void;
  remove(which: ActiveFilter): void;
  /** Every filter off and the fair order. A location already shared stays known. */
  clear(): void;
  /** Back to the first-launch state, location included. */
  reset(): void;
  /** Forgets the location (Settings switched between the demo point and the real one); choices that need it go back. */
  forgetLocation(): void;
}

const initial = { filters: NO_FILTERS, order: 'fair' as StallOrder, here: null, locating: null, locationOff: null, defaulted: false };

/** Each location request has a number; an answer to an older one is ignored. */
let request = 0;

/**
 * Filters shared by Home and Explore, and the order of Explore's list. Not persisted.
 * Choosing a distance or "Nearest" asks for the location at that moment; if it cannot be had, that
 * choice goes back to "Any" or the fair order, and `locationOff` says which.
 */
export const useFilters = create<FilterState>()((set, get) => {
  const fail = (need: LocationNeed) => set((s) => {
    // Without any location, no choice that needs one can stay.
    const none = s.here === null;
    return {
      locating: null,
      locationOff: need,
      filters: need === 'distance' || none ? { ...s.filters, withinM: null } : s.filters,
      order: need === 'order' || none ? 'fair' : s.order,
    };
  });
  const locate = (need: LocationNeed) => {
    const id = ++request;
    if (usesDemoLocation()) { set({ here: DEMO_HERE, locating: null, locationOff: null }); return; }
    if (!('geolocation' in navigator)) { fail(need); return; }
    set({ locating: need, locationOff: null });
    navigator.geolocation.getCurrentPosition(
      (p) => { if (id === request) set({ here: { lat: p.coords.latitude, lng: p.coords.longitude }, locating: null }); },
      () => { if (id === request) fail(need); },
      { timeout: LOCATION_TIMEOUT_MS },
    );
  };
  /** The visitor took back a choice that needed the location: drop its pending request and its message. */
  const settle = (need: LocationNeed) => {
    const { locating, locationOff } = get();
    if (locating === need) { request++; set({ locating: null }); }
    if (locationOff === need) set({ locationOff: null });
  };
  return {
    ...initial,
    applyDefaults: (on) => set((s) => (s.defaulted ? s : { defaulted: true, filters: { ...s.filters, openNow: on.openNow || s.filters.openNow, fitsMe: on.fitsMe || s.filters.fitsMe } })),
    toggle: (key) => set((s) => ({ filters: { ...s.filters, [key]: !s.filters[key] } })),
    setPrice: (cap) => set((s) => ({ filters: { ...s.filters, priceUnder: cap } })),
    toggleKind: (kind) => set((s) => ({
      filters: { ...s.filters, kinds: s.filters.kinds.includes(kind) ? s.filters.kinds.filter((k) => k !== kind) : [...s.filters.kinds, kind] },
    })),
    setDistance: (m) => {
      set((s) => ({ filters: { ...s.filters, withinM: m } }));
      if (m === null) settle('distance'); else locate('distance');
    },
    setOrder: (order) => {
      set({ order });
      if (order === 'fair') settle('order'); else locate('order');
    },
    remove: (which) => {
      set((s) => ({ filters: withoutFilter(s.filters, which) }));
      if (which.key === 'distance') settle('distance');
    },
    clear: () => { request++; set({ filters: NO_FILTERS, order: 'fair', locating: null, locationOff: null, defaulted: true }); },
    reset: () => { request++; set(initial); },
    forgetLocation: () => {
      request++;
      set((s) => ({ here: null, locating: null, locationOff: null, order: 'fair', filters: { ...s.filters, withinM: null } }));
    },
  };
});

/** The listed stalls of the catalog, in its order. */
export function useListedStalls(): Stall[] {
  const stalls = useStalls();
  return useMemo(() => stalls.filter((s) => s.listed), [stalls]);
}

/** The dishes of listed stalls, in catalog order. */
export function useListedDishes(): Dish[] {
  const dishes = useDishes();
  const stalls = useListedStalls();
  return useMemo(() => {
    const ids = new Set(stalls.map((s) => s.id));
    return dishes.filter((d) => ids.has(d.stallId));
  }, [dishes, stalls]);
}

/** What the filters are checked against: the profile, the listed stalls, their status, the time and the location. */
function useFilterContext(): FilterContext {
  const profile = useProfile((s) => s.profile);
  const updates = useLatestUpdates();
  const stalls = useListedStalls();
  const here = useFilters((s) => s.here);
  const now = useNow();
  return { profile, stalls, updates, now, here };
}

/** Dishes of listed stalls (in catalog order, or `pool` when given) that pass the filters in effect. */
export function useFilteredDishes(pool?: Dish[]): Dish[] {
  const filters = useFilters((s) => s.filters);
  const listed = useListedDishes();
  const ctx = useFilterContext();
  return filterDishes(pool ?? listed, filters, ctx);
}

/** The filters in effect, one entry per chip of the filter bar. */
export function useActiveFilters(): ActiveFilter[] {
  const filters = useFilters((s) => s.filters);
  const profile = useProfile((s) => s.profile);
  const here = useFilters((s) => s.here);
  return activeFilters(filters, { profile, here });
}

/** True when at least one filter is in effect. */
export function useAnyFilter(): boolean {
  return useActiveFilters().length > 0;
}

/** `stalls` (in the order given) that pass the filters in effect; all of them when none is. */
export function useFilteredStalls(stalls: Stall[]): Stall[] {
  const filters = useFilters((s) => s.filters);
  const listed = useListedDishes();
  const ctx = useFilterContext();
  return filterStalls(stalls, listed, filters, ctx);
}

/** `stalls` in the order chosen: as given (the fair order), or nearest first once the location is known. */
export function useOrderedStalls(stalls: Stall[]): Stall[] {
  const order = useFilters((s) => s.order);
  const here = useFilters((s) => s.here);
  return orderStalls(stalls, order, here);
}

/** Metres from the visitor to each stall, by id; undefined while the location is not known. */
export function useDistances(stalls: Stall[]): Record<string, number> | undefined {
  const here = useFilters((s) => s.here);
  return useMemo(
    () => (here ? Object.fromEntries(stalls.map((s) => [s.id, distanceM(here, s.geo)])) : undefined),
    [here, stalls],
  );
}

/** `dishes` ordered for "Good right now": open and sold today first, then by diet fit, then catalog order. */
export function useSortedForNow(dishes: Dish[]): Dish[] {
  const profile = useProfile((s) => s.profile);
  const updates = useLatestUpdates();
  const stalls = useListedStalls();
  const now = useNow();
  return sortForNow(dishes, { profile, stalls, updates, now });
}
