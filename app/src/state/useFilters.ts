import { useMemo } from 'react';
import { create } from 'zustand';
import { filterDishes, sortForNow, stallsOfDishes } from '../domain/catalog';
import type { Filters } from '../domain/catalog';
import type { Dish, Stall } from '../domain/types';
import { useDishes, useLatestUpdates, useStalls } from './catalog';
import { useProfile } from './stores';
import { useNow } from './useNow';

const none: Filters = { openNow: false, fitsMe: false, under50: false };

/** Dish filters shared by Home and Explore. Not persisted. */
export const useFilters = create<{ filters: Filters; toggle(key: keyof Filters): void; clear(): void }>()((set) => ({
  filters: none,
  toggle: (key) => set((s) => ({ filters: { ...s.filters, [key]: !s.filters[key] } })),
  clear: () => set({ filters: none }),
}));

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

/** Dishes of listed stalls (in catalog order, or `pool` when given) that pass the chips currently on. */
export function useFilteredDishes(pool?: Dish[]): Dish[] {
  const filters = useFilters((s) => s.filters);
  const profile = useProfile((s) => s.profile);
  const updates = useLatestUpdates();
  const stalls = useListedStalls();
  const listed = useListedDishes();
  const now = useNow();
  return filterDishes(pool ?? listed, filters, { profile, stalls, updates, now });
}

/** True when at least one filter chip is on. */
export function useAnyFilter(): boolean {
  return useFilters((s) => Object.values(s.filters).some(Boolean));
}

/** `stalls` narrowed to those with a dish in `dishes` when a chip is on (same order); otherwise all of them. */
export function useFilteredStalls(stalls: Stall[], dishes: Dish[]): Stall[] {
  const anyOn = useAnyFilter();
  return anyOn ? stallsOfDishes(stalls, dishes) : stalls;
}

/** `dishes` ordered for "Good right now": open and sold today first, then by diet fit, then catalog order. */
export function useSortedForNow(dishes: Dish[]): Dish[] {
  const profile = useProfile((s) => s.profile);
  const updates = useLatestUpdates();
  const stalls = useListedStalls();
  const now = useNow();
  return sortForNow(dishes, { profile, stalls, updates, now });
}
