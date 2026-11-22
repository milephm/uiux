import { create } from 'zustand';
import { DISHES } from '../data/dishes';
import { STALLS } from '../data/stalls';
import { filterDishes } from '../domain/catalog';
import type { Filters } from '../domain/catalog';
import type { Dish } from '../domain/types';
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

export { LISTED as LISTED_STALLS, LISTED_DISHES };
