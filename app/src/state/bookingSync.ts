import { useEffect } from 'react';
import { create } from 'zustand';
import { fetchBooking } from '../api/client';
import type { BookingRequest } from '../domain/types';
import { useMyBookings } from './stores';

const EVERY_MS = 10_000;

interface BookingCache {
  /** The latest copy of each request this phone has seen. Not saved: the server is the record. */
  byId: Record<string, BookingRequest>;
  /** Ids the server answered "not found" for. */
  gone: Record<string, true>;
  put(b: BookingRequest): void;
}

export const useBookingCache = create<BookingCache>()((set) => ({
  byId: {},
  gone: {},
  put: (b) => set((s) => ({ byId: { ...s.byId, [b.id]: b }, gone: Object.fromEntries(Object.entries(s.gone).filter(([id]) => id !== b.id)) as Record<string, true> })),
}));

async function refresh(id: string): Promise<void> {
  try {
    const found = await fetchBooking(id);
    if (found !== null) {
      useBookingCache.getState().put(found);
      return;
    }
    useMyBookings.getState().remove(id);
    useBookingCache.setState((s) => ({
      byId: Object.fromEntries(Object.entries(s.byId).filter(([k]) => k !== id)),
      gone: { ...s.gone, [id]: true },
    }));
  } catch {
    // No answer right now: keep what we have and ask again later.
  }
}

/**
 * Reads these requests from the server now and every 10 s while the page is visible.
 * An id the server no longer knows leaves `useMyBookings`. Read the answers from `useBookingCache`.
 */
export function useBookingSync(ids: string[]): void {
  const key = ids.join(',');
  useEffect(() => {
    const wanted = key === '' ? [] : key.split(',');
    const all = () => { for (const id of wanted) void refresh(id); };
    all();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') all(); }, EVERY_MS);
    return () => { clearInterval(timer); };
  }, [key]);
}
