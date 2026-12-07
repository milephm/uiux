import { create } from 'zustand';
import type { StoreApi } from 'zustand';
import type { Dish, OrderLine, Profile } from '../domain/types';
import type { Lang } from '../i18n';
import { readJson, writeJson } from './storage';

const KEY = {
  profile: 'streetbite.v1.profile',
  settings: 'streetbite.v2.settings',
  saved: 'streetbite.v1.saved',
  order: 'streetbite.v1.order',
  myBookings: 'streetbite.v2.myBookings',
} as const;

const MAX_QTY = 9;

// --- guards ---

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const oneOf = (v: unknown, options: readonly string[]): boolean => isStr(v) && options.includes(v);
const arrayOf = <T>(guard: (v: unknown) => v is T) =>
  (v: unknown): v is T[] => Array.isArray(v) && v.every(guard);

// --- settings ---

export type TextSize = 'normal' | 'large' | 'larger';
export type Appearance = 'system' | 'light' | 'dark';
export interface SettingsData { lang: Lang; textSize: TextSize; sunMode: boolean; onboarded: boolean; appearance: Appearance }
interface SettingsActions {
  setLang(lang: Lang): void;
  setTextSize(size: TextSize): void;
  setSunMode(on: boolean): void;
  setOnboarded(done: boolean): void;
  setAppearance(appearance: Appearance): void;
}

export const defaultSettings: SettingsData = { lang: 'en', textSize: 'normal', sunMode: false, onboarded: false, appearance: 'system' };
/** Settings as stored; `appearance` is absent on a phone that saved them before it existed. */
type StoredSettings = Omit<SettingsData, 'appearance'> & { appearance?: Appearance };
const isStoredSettings = (v: unknown): v is StoredSettings =>
  isRec(v) && oneOf(v.lang, ['en', 'vi']) && oneOf(v.textSize, ['normal', 'large', 'larger'])
  && typeof v.sunMode === 'boolean' && typeof v.onboarded === 'boolean'
  && (v.appearance === undefined || oneOf(v.appearance, ['system', 'light', 'dark']));

/** The saved settings, or the defaults. Settings saved before Appearance existed are kept and start on System. */
export function readSettingsFromStorage(): SettingsData {
  const stored: StoredSettings = readJson(KEY.settings, defaultSettings, isStoredSettings);
  return { ...stored, appearance: stored.appearance ?? 'system' };
}

export const useSettings = create<SettingsData & SettingsActions>()((set) => ({
  ...readSettingsFromStorage(),
  setLang: (lang) => set({ lang }),
  setTextSize: (textSize) => set({ textSize }),
  setSunMode: (sunMode) => set({ sunMode }),
  setOnboarded: (onboarded) => set({ onboarded }),
  setAppearance: (appearance) => set({ appearance }),
}));

// --- profile ---

export const defaultProfile: Profile = { avoid: [], allergies: [] };
const isProfile = (v: unknown): v is Profile =>
  isRec(v) && isStrArray(v.avoid) && isStrArray(v.allergies)
  && (v.preset === undefined || oneOf(v.preset, ['vegetarian', 'vegan', 'no_pork']))
  && (v.otherAvoid === undefined || isStrArray(v.otherAvoid))
  && (v.otherAllergies === undefined || isStrArray(v.otherAllergies));

export const useProfile = create<{ profile: Profile; setProfile(p: Profile): void }>()((set) => ({
  profile: readJson(KEY.profile, defaultProfile, isProfile),
  setProfile: (profile) => set({ profile }),
}));

// --- saved stalls ---

export const useSaved = create<{ ids: string[]; toggle(stallId: string): void; isSaved(stallId: string): boolean }>()((set, get) => ({
  ids: readJson(KEY.saved, [] as string[], isStrArray),
  toggle: (stallId) => set((s) => ({
    ids: s.ids.includes(stallId) ? s.ids.filter((id) => id !== stallId) : [...s.ids, stallId],
  })),
  isSaved: (stallId) => get().ids.includes(stallId),
}));

// --- order ---

interface OrderData { stallId: string | null; lines: OrderLine[] }
interface OrderActions {
  /** Adds `qty` portions (1 when omitted), up to 9 a line. */
  add(dish: Dish, qty?: number): 'added' | 'other_stall';
  replaceWith(dish: Dish, qty?: number): void;
  setQty(dishId: string, qty: number): void;
  toggleOption(dishId: string, optionId: string): void;
  clear(): void;
  count(): number;
}

export const emptyOrder: OrderData = { stallId: null, lines: [] };
const isOrderLine = (v: unknown): v is OrderLine =>
  isRec(v) && isStr(v.dishId) && Number.isInteger(v.qty) && (v.qty as number) >= 1 && (v.qty as number) <= MAX_QTY
  && isStrArray(v.optionIds);
// An order belongs to one stall: the stall is set if and only if there are lines.
const isOrder = (v: unknown): v is OrderData =>
  isRec(v) && (v.stallId === null || isStr(v.stallId)) && arrayOf(isOrderLine)(v.lines)
  && (v.stallId !== null) === (v.lines.length > 0);

const clampQty = (qty: number): number => Math.max(1, Math.min(MAX_QTY, Math.trunc(qty)));
const newLine = (dish: Dish, qty = 1): OrderLine => ({ dishId: dish.id, qty: clampQty(qty), optionIds: [] });

export const useOrder = create<OrderData & OrderActions>()((set, get) => ({
  ...readJson(KEY.order, emptyOrder, isOrder),
  add: (dish, qty = 1) => {
    const { stallId, lines } = get();
    if (stallId !== null && lines.length > 0 && stallId !== dish.stallId) return 'other_stall';
    const existing = lines.find((l) => l.dishId === dish.id);
    set({
      stallId: dish.stallId,
      lines: existing
        ? lines.map((l) => (l === existing ? { ...l, qty: Math.min(MAX_QTY, l.qty + clampQty(qty)) } : l))
        : [...lines, newLine(dish, qty)],
    });
    return 'added';
  },
  replaceWith: (dish, qty = 1) => set({ stallId: dish.stallId, lines: [newLine(dish, qty)] }),
  setQty: (dishId, qty) => {
    const q = Math.max(0, Math.min(MAX_QTY, Math.trunc(qty)));
    const lines = get().lines
      .map((l) => (l.dishId === dishId ? { ...l, qty: q } : l))
      .filter((l) => l.qty > 0);
    set({ stallId: lines.length > 0 ? get().stallId : null, lines });
  },
  toggleOption: (dishId, optionId) => set((s) => ({
    lines: s.lines.map((l) => (l.dishId !== dishId ? l : {
      ...l,
      optionIds: l.optionIds.includes(optionId)
        ? l.optionIds.filter((id) => id !== optionId)
        : [...l.optionIds, optionId],
    })),
  })),
  clear: () => set(emptyOrder),
  count: () => get().lines.reduce((sum, l) => sum + l.qty, 0),
}));

// --- this phone's tour requests (ids only; the server holds the requests) ---

export const useMyBookings = create<{ ids: string[]; add(id: string): void; remove(id: string): void }>()((set) => ({
  ids: readJson(KEY.myBookings, [] as string[], isStrArray),
  add: (id) => set((s) => (s.ids.includes(id) ? s : { ids: [...s.ids, id] })),
  remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
}));

// --- persistence and reset ---

function persist<S>(store: StoreApi<S>, writes: Array<[string, (s: S) => unknown]>): void {
  store.subscribe((state) => {
    for (const [key, pick] of writes) writeJson(key, pick(state));
  });
}

persist(useSettings, [[KEY.settings, (s): SettingsData => ({
  lang: s.lang, textSize: s.textSize, sunMode: s.sunMode, onboarded: s.onboarded, appearance: s.appearance,
})]]);
persist(useProfile, [[KEY.profile, (s) => s.profile]]);
persist(useSaved, [[KEY.saved, (s) => s.ids]]);
persist(useMyBookings, [[KEY.myBookings, (s) => s.ids]]);
persist(useOrder, [[KEY.order, (s): OrderData => ({ stallId: s.stallId, lines: s.lines })]]);
