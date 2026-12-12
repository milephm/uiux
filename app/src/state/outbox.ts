import { create } from 'zustand';
import { ApiFailure, sendBooking, sendCorrection } from '../api/client';
import type { CorrectionInput } from '../api/client';
import type { BookingInput } from '../domain/booking';
import { afterFailure, outboxHasRoom } from '../domain/outbox';
import type { AfterFailure } from '../domain/outbox';
import { useBookingCache } from './bookingSync';
import { readJson, writeJson } from './storage';
import { useMyBookings } from './stores';

const KEY = 'streetbite.v1.outbox';
const EVERY_MS = 30_000;

type Payload = { kind: 'correction'; input: CorrectionInput } | { kind: 'booking'; input: BookingInput };

/** A report or a tour request saved on this phone while it had no connection. */
export type OutboxItem = Payload & {
  id: string;
  savedAt: string;
  /** Set when the server answered and will not take it: the item waits for the visitor to remove it. */
  stopped?: Extract<AfterFailure, { kind: 'stop' }>['reason'];
};

interface Outbox {
  items: OutboxItem[];
  /** Saves the item; false when the phone already holds as many as it may. */
  add(payload: Payload): boolean;
  remove(id: string): void;
}

const isItem = (v: unknown): v is OutboxItem => {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.savedAt === 'string' && (r.kind === 'correction' || r.kind === 'booking')
    && typeof r.input === 'object' && r.input !== null;
};
const isItems = (v: unknown): v is OutboxItem[] => Array.isArray(v) && v.every(isItem);

const newId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `o${String(Date.now())}${String(Math.random()).slice(2, 8)}`);

export const useOutbox = create<Outbox>()((set, get) => ({
  items: readJson(KEY, [] as OutboxItem[], isItems),
  add: (payload) => {
    if (!outboxHasRoom(get().items.length)) return false;
    set((s) => ({ items: [...s.items, { ...payload, id: newId(), savedAt: new Date().toISOString() }] }));
    return true;
  },
  remove: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

useOutbox.subscribe((s) => { writeJson(KEY, s.items); });

let running = false;

/**
 * Sends what is waiting, oldest first. A sent report leaves the outbox; a sent tour request joins this phone's
 * requests. A send that cannot work by waiting stops the item with a reason; no connection leaves it for later.
 */
export async function flushOutbox(): Promise<void> {
  if (running) return;
  running = true;
  try {
    for (const item of useOutbox.getState().items) {
      if (item.stopped !== undefined) continue;
      try {
        if (item.kind === 'correction') {
          await sendCorrection(item.input);
        } else {
          const booking = await sendBooking(item.input);
          useBookingCache.getState().put(booking);
          useMyBookings.getState().add(booking.id);
        }
        useOutbox.getState().remove(item.id);
      } catch (e) {
        const next = e instanceof ApiFailure ? afterFailure(e.status, e.code) : afterFailure(0, 'network');
        if (next.kind === 'retry') return; // still no way through: the rest waits too
        useOutbox.setState((s) => ({ items: s.items.map((x) => (x.id === item.id ? { ...x, stopped: next.reason } : x)) }));
      }
    }
  } finally {
    running = false;
  }
}

/** Sends the outbox now, when the phone comes back online, and every 30 s while the page is visible. */
export function startOutbox(): () => void {
  const wake = () => { if (navigator.onLine) void flushOutbox(); };
  wake();
  const timer = setInterval(() => { if (document.visibilityState === 'visible') wake(); }, EVERY_MS);
  window.addEventListener('online', wake);
  return () => {
    clearInterval(timer);
    window.removeEventListener('online', wake);
  };
}
