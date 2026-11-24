import type { Dish, Stall } from '../domain/types';
import { FIXTURES } from '.';

// Lookups over the bundled fixtures, for tests and for the prototype screens (vendor simulator, back office)
// that have not moved to the server yet. Visitor screens read the catalog snapshot instead.

/** By id (`s05`, any letter case) or by the stall's number (`5`). */
export const fixtureStall = (id: string): Stall | undefined => {
  const key = id.toLowerCase();
  return FIXTURES.stalls.find((s) => s.id === key || String(s.number) === key);
};
export const fixtureDish = (id: string): Dish | undefined => FIXTURES.dishes.find((d) => d.id === id.toLowerCase());
export const fixtureDishesOfStall = (stallId: string): Dish[] => FIXTURES.dishes.filter((d) => d.stallId === stallId);
