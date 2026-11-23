import { create } from 'zustand';
import type { BookingRequest } from '../domain/types';

export interface TourDraft {
  date: string; slot: BookingRequest['slot'] | undefined; groupSize: number;
  contactName: string; contact: string; dietNote: string;
}
const EMPTY: TourDraft = { date: '', slot: undefined, groupSize: 2, contactName: '', contact: '', dietNote: '' };

/** What has been typed into the tour form. Kept while the app is open, so leaving the page does not lose it. Not persisted. */
export const useTourDraft = create<{ draft: TourDraft; patch(p: Partial<TourDraft>): void; clear(): void }>()((set) => ({
  draft: EMPTY,
  patch: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
  clear: () => set({ draft: EMPTY }),
}));
