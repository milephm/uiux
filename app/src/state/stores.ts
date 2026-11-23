import { create } from 'zustand';
import type { StoreApi } from 'zustand';
import type {
  BookingRequest, Correction, Dish, OrderLine, Profile, StatusUpdate,
} from '../domain/types';
import { parseStatusMessage, replyFor } from '../domain/status';
import { validateBooking } from '../domain/booking';
import type { BookingInput } from '../domain/booking';
import type { Lang } from '../i18n';
import { readJson, writeJson } from './storage';
import { useFilters } from './useFilters';

const KEY = {
  profile: 'streetbite.v1.profile',
  settings: 'streetbite.v1.settings',
  saved: 'streetbite.v1.saved',
  order: 'streetbite.v1.order',
  updates: 'streetbite.v1.statusUpdates',
  corrections: 'streetbite.v1.corrections',
  bookings: 'streetbite.v1.bookings',
} as const;

const MAX_QTY = 9;
const MAX_REPORT = 280;
const REPORT_CATEGORIES = ['price', 'hours', 'ingredients', 'other'] as const;
type ReportCategory = (typeof REPORT_CATEGORIES)[number];

// crypto.randomUUID exists only in secure contexts; a phone on http://192.168.x.x is not one.
let idCounter = 0;
function newId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();
  const bytes = new Uint8Array(8);
  if (typeof c?.getRandomValues === 'function') c.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  idCounter += 1;
  return `${Date.now().toString(36)}-${idCounter.toString(36)}-${rand}`;
}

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
interface SettingsData { lang: Lang; textSize: TextSize; sunMode: boolean; onboarded: boolean; demoNow: string | null }
interface SettingsActions {
  setLang(lang: Lang): void;
  setTextSize(size: TextSize): void;
  setSunMode(on: boolean): void;
  setOnboarded(done: boolean): void;
  setDemoNow(iso: string | null): void;
}

const defaultSettings: SettingsData = { lang: 'en', textSize: 'normal', sunMode: false, onboarded: false, demoNow: null };
const isSettings = (v: unknown): v is SettingsData =>
  isRec(v) && oneOf(v.lang, ['en', 'vi']) && oneOf(v.textSize, ['normal', 'large', 'larger'])
  && typeof v.sunMode === 'boolean' && typeof v.onboarded === 'boolean'
  && (v.demoNow === null || (isStr(v.demoNow) && !Number.isNaN(Date.parse(v.demoNow))));

export const useSettings = create<SettingsData & SettingsActions>()((set) => ({
  ...readJson(KEY.settings, defaultSettings, isSettings),
  setLang: (lang) => set({ lang }),
  setTextSize: (textSize) => set({ textSize }),
  setSunMode: (sunMode) => set({ sunMode }),
  setOnboarded: (onboarded) => set({ onboarded }),
  setDemoNow: (demoNow) => set({ demoNow }),
}));

// --- profile ---

const defaultProfile: Profile = { avoid: [], allergies: [] };
const isProfile = (v: unknown): v is Profile =>
  isRec(v) && isStrArray(v.avoid) && isStrArray(v.allergies)
  && (v.preset === undefined || oneOf(v.preset, ['vegetarian', 'vegan', 'no_pork']));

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
  add(dish: Dish): 'added' | 'other_stall';
  replaceWith(dish: Dish): void;
  setQty(dishId: string, qty: number): void;
  toggleOption(dishId: string, optionId: string): void;
  clear(): void;
  count(): number;
}

const emptyOrder: OrderData = { stallId: null, lines: [] };
const isOrderLine = (v: unknown): v is OrderLine =>
  isRec(v) && isStr(v.dishId) && typeof v.qty === 'number' && isStrArray(v.optionIds);
const isOrder = (v: unknown): v is OrderData =>
  isRec(v) && (v.stallId === null || isStr(v.stallId)) && arrayOf(isOrderLine)(v.lines);

const newLine = (dish: Dish): OrderLine => ({ dishId: dish.id, qty: 1, optionIds: [] });

export const useOrder = create<OrderData & OrderActions>()((set, get) => ({
  ...readJson(KEY.order, emptyOrder, isOrder),
  add: (dish) => {
    const { stallId, lines } = get();
    if (stallId !== null && lines.length > 0 && stallId !== dish.stallId) return 'other_stall';
    const existing = lines.find((l) => l.dishId === dish.id);
    set({
      stallId: dish.stallId,
      lines: existing
        ? lines.map((l) => (l === existing ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l))
        : [...lines, newLine(dish)],
    });
    return 'added';
  },
  replaceWith: (dish) => set({ stallId: dish.stallId, lines: [newLine(dish)] }),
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

// --- service (vendor messages, corrections, bookings) ---

interface ServiceData { updates: StatusUpdate[]; corrections: Correction[]; bookings: BookingRequest[] }
interface ServiceActions {
  receiveMessage(stallId: string, text: string, at: Date): string;
  reportWrongInfo(stallId: string, dishId: string | undefined, text: string, at: Date, category?: ReportCategory): void;
  resolveCorrection(id: string, status: 'approved' | 'rejected'): void;
  submitBooking(input: BookingInput, at: Date): BookingRequest;
  resolveBooking(id: string, status: 'confirmed' | 'declined'): void;
  reset(): void;
}

const isUpdate = (v: unknown): v is StatusUpdate =>
  isRec(v) && isStr(v.stallId) && oneOf(v.status, ['open', 'sold_out', 'closed']) && isStr(v.at)
  && oneOf(v.source, ['vendor', 'association']);
const isCorrection = (v: unknown): v is Correction =>
  isRec(v) && isStr(v.id) && isStr(v.stallId) && (v.dishId === undefined || isStr(v.dishId)) && isStr(v.text)
  && (v.category === undefined || oneOf(v.category, REPORT_CATEGORIES))
  && oneOf(v.source, ['regular', 'visitor']) && oneOf(v.status, ['pending', 'approved', 'rejected']) && isStr(v.createdAt);
const isBooking = (v: unknown): v is BookingRequest =>
  isRec(v) && isStr(v.id) && isStr(v.date) && oneOf(v.slot, ['08:30', '09:30']) && typeof v.groupSize === 'number'
  && isStr(v.contactName) && isStr(v.contact) && isStr(v.dietNote)
  && oneOf(v.status, ['pending', 'confirmed', 'declined']) && isStr(v.createdAt);

export const useService = create<ServiceData & ServiceActions>()((set, get) => ({
  updates: readJson(KEY.updates, [] as StatusUpdate[], arrayOf(isUpdate)),
  corrections: readJson(KEY.corrections, [] as Correction[], arrayOf(isCorrection)),
  bookings: readJson(KEY.bookings, [] as BookingRequest[], arrayOf(isBooking)),
  receiveMessage: (stallId, text, at) => {
    const parsed = parseStatusMessage(text);
    if (parsed.kind === 'status') {
      const update: StatusUpdate = { stallId, status: parsed.status, at: at.toISOString(), source: 'vendor' };
      set({ updates: [...get().updates, update] });
    } else if (parsed.kind === 'correction') {
      const correction: Correction = {
        id: newId(), stallId, text: parsed.text, source: 'regular',
        status: 'pending', createdAt: at.toISOString(),
      };
      set({ corrections: [...get().corrections, correction] });
    }
    return replyFor(parsed, at);
  },
  reportWrongInfo: (stallId, dishId, text, at, category) => {
    const trimmed = text.trim().slice(0, MAX_REPORT);
    if (trimmed === '') return;
    const correction: Correction = {
      id: newId(), stallId, ...(dishId === undefined ? {} : { dishId }),
      ...(category === undefined ? {} : { category }), text: trimmed, source: 'visitor', status: 'pending', createdAt: at.toISOString(),
    };
    set({ corrections: [...get().corrections, correction] });
  },
  resolveCorrection: (id, status) => set((s) => ({
    corrections: s.corrections.map((c) => (c.id === id ? { ...c, status } : c)),
  })),
  submitBooking: (input, at) => {
    // Screens validate first; this guards against being called with invalid input.
    if (Object.keys(validateBooking(input, at)).length > 0) throw new Error('Invalid booking request');
    const booking: BookingRequest = { ...input, id: newId(), status: 'pending', createdAt: at.toISOString() };
    set({ bookings: [...get().bookings, booking] });
    return booking;
  },
  resolveBooking: (id, status) => set((s) => ({
    bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
  })),
  reset: () => set({ updates: [], corrections: [], bookings: [] }),
}));

// --- persistence and reset ---

function persist<S>(store: StoreApi<S>, writes: Array<[string, (s: S) => unknown]>): void {
  store.subscribe((state) => {
    for (const [key, pick] of writes) writeJson(key, pick(state));
  });
}

persist(useSettings, [[KEY.settings, (s): SettingsData => ({
  lang: s.lang, textSize: s.textSize, sunMode: s.sunMode, onboarded: s.onboarded, demoNow: s.demoNow,
})]]);
persist(useProfile, [[KEY.profile, (s) => s.profile]]);
persist(useSaved, [[KEY.saved, (s) => s.ids]]);
persist(useOrder, [[KEY.order, (s): OrderData => ({ stallId: s.stallId, lines: s.lines })]]);
persist(useService, [
  [KEY.updates, (s) => s.updates],
  [KEY.corrections, (s) => s.corrections],
  [KEY.bookings, (s) => s.bookings],
]);

export function resetAllStores(): void {
  useSettings.setState(defaultSettings);
  useProfile.setState({ profile: defaultProfile });
  useSaved.setState({ ids: [] });
  useOrder.setState(emptyOrder);
  useService.getState().reset();
  useFilters.getState().clear();
}
