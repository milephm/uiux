import type { Dashboard } from '../domain/dashboard';
import type { TourConfig } from '../domain/tour';
import type { BookingRequest, Correction, Dish, FoodKind, Stall, StatusUpdate } from '../domain/types';

export interface Snapshot {
  version: number; serverNow: string; demoNow: string | null;
  stalls: Stall[]; dishes: Dish[]; latestUpdates: StatusUpdate[];
  entrance: { lat: number; lng: number };
  /** Absent from a snapshot cached before the new design; readers fall back on the defaults. */
  tour?: TourConfig;
  /** People asked for or confirmed on each coming tour date. Absent from an old cached snapshot. */
  tourTaken?: Record<string, number>;
  /** Dong per dollar. Absent from an old cached snapshot. */
  usdRate?: number;
}
export interface ThreadMessage { id: string; stallId: string; channel: 'web' | 'zalo_sim'; text: string; reply: string; at: string }
export interface VendorMe { stall: Stall; thread: ThreadMessage[]; latest: StatusUpdate | null; serverNow: string; demoNow: string | null }
export type AdminStall = Stall & { updatedAt: string; hasPin: boolean };
export type AdminDish = Dish & { updatedAt: string };
export type AdminCorrection = Correction & { resolvedAt?: string; resolvedBy?: string };
export interface OutboxMessage { id: string; channel: 'zalo'; recipient: string; text: string; createdAt: string }
export interface AdminAccount { username: string; lastSignIn: string | null; locked: boolean }
/** A vendor's request to be listed (FR-35). `stallId` is the stall made when it was approved. */
export interface Registration {
  id: string; stallName: string; ownerName: string; phone: string; address: string; foodKind: FoodKind; hours: string;
  allowOwnerPhotos: boolean; status: 'pending' | 'approved' | 'rejected'; createdAt: string;
  rejectReason?: string; stallId?: string; resolvedAt?: string; resolvedBy?: string;
}
/** What the public form sends. `consentListing` must be true. */
export interface RegistrationInput {
  stallName: string; ownerName: string; phone: string; address: string; foodKind: FoodKind; hours: string;
  consentListing: boolean; allowOwnerPhotos: boolean;
}
export interface AdminOverview {
  /** The signed-in account. */
  username: string;
  accounts: AdminAccount[];
  registrations: Registration[];
  serverNow: string; demoNow: string | null; stalls: AdminStall[]; dishes: AdminDish[];
  latestUpdates: StatusUpdate[]; corrections: AdminCorrection[]; bookings: BookingRequest[];
  outbox: OutboxMessage[]; threads: ThreadMessage[];
  tour: TourConfig;
  dashboard: Dashboard;
}
export type { Dashboard, DashboardStall } from '../domain/dashboard';
/** `fields` comes only with a validation failure (`invalid`): a message per field path. */
export interface ApiErrorBody { error: { code: string; message: string; fields?: Record<string, string> } }
