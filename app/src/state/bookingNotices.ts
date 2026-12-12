import { create } from 'zustand';
import type { BookingRequest } from '../domain/types';
import { readJson, writeJson } from './storage';

const KEY = 'streetbite.v2.bookingTold';
type Told = Record<string, BookingRequest['status']>;
const isTold = (v: unknown): v is Told =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
  && Object.values(v).every((s) => s === 'pending' || s === 'confirmed' || s === 'declined');

/** The answer this phone has already shown for each tour request, so each answer is announced once. */
export const useBookingTold = create<{ told: Told; tell(id: string, status: BookingRequest['status']): void; reset(): void }>()((set) => ({
  told: readJson<Told>(KEY, {}, isTold),
  tell: (id, status) => set((s) => (s.told[id] === status ? s : { told: { ...s.told, [id]: status } })),
  reset: () => set({ told: {} }),
}));
useBookingTold.subscribe((s) => { writeJson(KEY, s.told); });

/** The newest answered request the visitor has not been told about yet, if any. */
export function untold(bookings: BookingRequest[], told: Told): BookingRequest | undefined {
  return bookings
    .filter((b) => b.status !== 'pending' && told[b.id] !== b.status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}
