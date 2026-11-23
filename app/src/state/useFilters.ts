import { create } from 'zustand';
import { DISHES } from '../data/dishes';
import { STALLS } from '../data/stalls';
import { filterDishes, sortForNow, stallsOfDishes } from '../domain/catalog';
import type { Filters } from '../domain/catalog';
import type { Dish, Stall } from '../domain/types';
import { useProfile, useService } from './stores';
import { useNow } from './useNow';

const none: Filters = { openNow: false, fitsMe: false, under50: false };

/** Dish filters shared by Home and Explore. Not persisted. */
export const useFilters = create<{ filters: Filters; toggle(key: keyof Filters): void; clear(): void }>()((set) => ({
  filters: none,
  toggle: (key) => set((s) => ({ filters: { ...s.filters, [key]: !s.filters[key] } })),
  clear: () => set({ filters: none }),
}));

const LISTED = STALLS.filter((s) => s.listed);
const LISTED_DISHES = DISHES.filter((d) => LISTED.some((s) => s.id === d.stallId));

/** Dishes of listed stalls (in seed order, or `pool` when given) that pass the chips currently on. */
export function useFilteredDishes(pool: Dish[] = LISTED_DISHES): Dish[] {
  const filters = useFilters((s) => s.filters);
  const profile = useProfile((s) => s.profile);
  const updates = useService((s) => s.updates);
  const now = useNow();
  return filterDishes(pool, filters, { profile, stalls: LISTED, updates, now });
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

/** `dishes` ordered for "Good right now": open and sold today first, then by diet fit, then seed order. */
export function useSortedForNow(dishes: Dish[]): Dish[] {
  const profile = useProfile((s) => s.profile);
  const updates = useService((s) => s.updates);
  const now = useNow();
  return sortForNow(dishes, { profile, stalls: LISTED, updates, now });
}

export { LISTED as LISTED_STALLS, LISTED_DISHES };
