import type { AuditAction, Role } from '../domain/accounts';
import type { Dashboard } from '../domain/dashboard';
import type { TourConfig } from '../domain/tour';
import type { BookingRequest, Correction, Dish, FoodKind, Stall, StatusUpdate, Substance } from '../domain/types';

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
export interface ThreadMessage { id: string; stallId: string; channel: 'web' | 'zalo_sim' | 'sms_sim' | 'zalo' | 'sms'; text: string; reply: string; at: string }
export interface VendorMe {
  stall: Stall; thread: ThreadMessage[]; latest: StatusUpdate | null; serverNow: string; demoNow: string | null;
  /** Questions about tour groups waiting for this stall's answer; absent from an older server. */
  checks?: VendorCheck[];
  /** The real channels the association has connected (Phase 4), so the page can say how to link them. */
  channels?: ('zalo' | 'sms')[];
  /** Messages from the association to this stall, newest first; absent from an older server. */
  notices?: VendorNotice[];
  /** The stall's dishes, for the vendor's own price edits; absent from an older server. */
  dishes?: VendorDish[];
  /** The vendor's changes still waiting for the association (ingredients, diet, anything not price or hours). */
  pending?: VendorPending[];
}
export interface VendorDish {
  id: string; nameVi: string; price: { min: number; max: number };
  /** What visitors are told is in the dish, for the vendor to confirm; absent from an older server. */
  facts?: { ingredients: string[]; contains: Substance[]; mayContain: Substance[]; removable: Substance[]; stallConfirmedOn?: string };
}
export interface VendorPending { id: string; dishId?: string; text: string; createdAt: string }
export type AdminStall = Stall & { updatedAt: string; hasPin: boolean };
export type AdminDish = Dish & { updatedAt: string };
export type AdminCorrection = Correction & { resolvedAt?: string; resolvedBy?: string };
/**
 * A message the service sent (simulated: nothing leaves the server). `zalo` goes to the association ('association') or
 * to a vendor ('zalo-sim-<stallId>'); `sms` and `email` go to a visitor's or a registering vendor's contact.
 */
export interface OutboxMessage { id: string; channel: 'zalo' | 'sms' | 'email'; recipient: string; text: string; createdAt: string }
/** The association's question to one tour stop about one request (H7): can the stall serve the group? */
export interface TourCheck { id: string; bookingId: string; stallId: string; askedAt: string; answer: 'yes' | 'no' | null; answeredAt: string | null }
/** An open question as the vendor sees it, with the group it is about. */
export interface VendorCheck { id: string; date: string; slot: string; groupSize: number; askedAt: string }
/** What the association sent this stall lately, newest first. */
export interface VendorNotice { id: string; text: string; createdAt: string }
export interface AdminAccount { username: string; lastSignIn: string | null; locked: boolean; /** Absent from an older server: staff. */ role?: Role }
/** One change made in the back office (Phase 3 audit log). `at` is real time. */
export interface AuditEntry { id: string; at: string; username: string; action: AuditAction | string; target: string | null; detail: string | null }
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
  /** Its role; absent from an older server (treated as staff). */
  role?: Role;
  accounts: AdminAccount[];
  registrations: Registration[];
  serverNow: string; demoNow: string | null; stalls: AdminStall[]; dishes: AdminDish[];
  latestUpdates: StatusUpdate[]; corrections: AdminCorrection[]; bookings: BookingRequest[];
  outbox: OutboxMessage[]; threads: ThreadMessage[];
  tour: TourConfig;
  tourChecks: TourCheck[];
  dashboard: Dashboard;
}
export type { Dashboard, DashboardStall } from '../domain/dashboard';
/** `fields` comes only with a validation failure (`invalid`): a message per field path. */
export interface ApiErrorBody { error: { code: string; message: string; fields?: Record<string, string> } }
