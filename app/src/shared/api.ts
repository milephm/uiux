import type { BookingRequest, Correction, Dish, Stall, StatusUpdate } from '../domain/types';

export interface Snapshot {
  version: number; serverNow: string; demoNow: string | null;
  stalls: Stall[]; dishes: Dish[]; latestUpdates: StatusUpdate[];
  entrance: { lat: number; lng: number };
}
export interface ThreadMessage { id: string; stallId: string; channel: 'web' | 'zalo_sim'; text: string; reply: string; at: string }
export interface VendorMe { stall: Stall; thread: ThreadMessage[]; latest: StatusUpdate | null; serverNow: string; demoNow: string | null }
export type AdminStall = Stall & { updatedAt: string; hasPin: boolean };
export type AdminDish = Dish & { updatedAt: string };
export type AdminCorrection = Correction & { resolvedAt?: string; resolvedBy?: string };
export interface OutboxMessage { id: string; channel: 'zalo'; recipient: string; text: string; createdAt: string }
export interface AdminOverview {
  serverNow: string; demoNow: string | null; stalls: AdminStall[]; dishes: AdminDish[];
  latestUpdates: StatusUpdate[]; corrections: AdminCorrection[]; bookings: BookingRequest[];
  outbox: OutboxMessage[]; threads: ThreadMessage[];
}
/** `fields` comes only with a validation failure (`invalid`): a message per field path. */
export interface ApiErrorBody { error: { code: string; message: string; fields?: Record<string, string> } }
