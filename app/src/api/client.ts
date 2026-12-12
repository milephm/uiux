import type { Role } from '../domain/accounts';
import type { TourConfig } from '../domain/tour';
import type { BookingInput } from '../domain/booking';
import type { BookingRequest, Dish, Stall, StatusUpdate } from '../domain/types';
import type {
  AdminCorrection, AdminDish, AuditEntry, AdminOverview, AdminStall, ApiErrorBody, Registration, RegistrationInput, Snapshot, ThreadMessage, VendorDish, VendorMe, VendorPending,
} from '../shared/api';

/** A failed API call. `code` is the server's error code, or `network` when no JSON answer came back. */
export class ApiFailure extends Error {
  status: number;
  code: string;
  /** A message per field path, with an `invalid` answer. */
  fields: Record<string, string>;
  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiFailure';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const isErrorBody = (v: unknown): v is ApiErrorBody =>
  typeof v === 'object' && v !== null && 'error' in v && typeof v.error === 'object' && v.error !== null
  && 'code' in v.error && typeof v.error.code === 'string'
  && 'message' in v.error && typeof v.error.message === 'string';

async function send(method: string, path: string, headers: Record<string, string>, body?: unknown): Promise<Response> {
  const init: RequestInit = { method, headers: { Accept: 'application/json', ...headers }, credentials: 'same-origin' };
  if (body !== undefined) {
    init.headers = { ...init.headers, 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  try {
    return await fetch(path, init);
  } catch {
    throw new ApiFailure(0, 'network', 'The request did not reach the server.');
  }
}

async function readJsonBody(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    throw new ApiFailure(res.status, 'network', 'The answer was not JSON.');
  }
}

async function failure(res: Response): Promise<ApiFailure> {
  const body = await res.json().catch(() => null) as unknown;
  if (isErrorBody(body)) return new ApiFailure(res.status, body.error.code, body.error.message, body.error.fields);
  return new ApiFailure(res.status, 'network', `The server answered ${res.status}.`);
}

/** Calls the API with a JSON body (when given) and returns the JSON answer. Throws `ApiFailure`. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await send(method, path, {}, body);
  if (!res.ok) throw await failure(res);
  return await readJsonBody(res) as T;
}

/** Uploads one resized image (back office). Returns the address to store in the photo. Throws `ApiFailure`. */
export async function uploadPhoto(kind: 'thumb' | 'large', image: Blob, width: number, height: number): Promise<{ id: string; url: string }> {
  let res: Response;
  try {
    res = await fetch(`/api/admin/photos?kind=${kind}&width=${width}&height=${height}`, {
      method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': image.type }, body: image,
    });
  } catch {
    throw new ApiFailure(0, 'network', 'The request did not reach the server.');
  }
  if (!res.ok) throw await failure(res);
  return await readJsonBody(res) as { id: string; url: string };
}

/** The catalog snapshot, or 'unchanged' when the server's version still matches `etag`. Throws `ApiFailure`. */
export async function fetchSnapshot(etag: string | null): Promise<{ snapshot: Snapshot; etag: string } | 'unchanged'> {
  const res = await send('GET', '/api/snapshot', etag === null ? {} : { 'If-None-Match': etag });
  if (res.status === 304) return 'unchanged';
  if (!res.ok) throw await failure(res);
  const snapshot = await readJsonBody(res) as Snapshot;
  return { snapshot, etag: res.headers.get('ETag') ?? `"v${String(snapshot.version)}"` };
}

export const vendorMe = (): Promise<VendorMe> => api<VendorMe>('GET', '/api/vendor/me');
export const vendorLogin = (stallNumber: number, pin: string): Promise<{ stall: Stall }> =>
  api<{ stall: Stall }>('POST', '/api/vendor/login', { stallNumber, pin });
export const vendorSend = (text: string): Promise<{ reply: string; message: ThreadMessage; latest: StatusUpdate | null }> =>
  api<{ reply: string; message: ThreadMessage; latest: StatusUpdate | null }>('POST', '/api/vendor/messages', { text });
// A POST without a JSON body is refused by the server, so logout sends an empty object.
/** The vendor's one-tap answer to the association's question about a tour group (H7). */
export const answerTourCheck = (id: string, answer: 'yes' | 'no'): Promise<{ reply: string }> =>
  api<{ reply: string }>('POST', `/api/vendor/tour-checks/${id}`, { answer });
/** Asks every stop of the tour whether it can serve this group (H7). */
export const askStalls = (bookingId: string): Promise<unknown> => api<unknown>('POST', `/api/admin/bookings/${bookingId}/ask-stalls`, {});
export const vendorLogout = (): Promise<unknown> => api<unknown>('POST', '/api/vendor/logout', {});
/** The vendor's own price for a dish, in thousand đồng; live at once (note B5). */
/** The vendor says the ingredients visitors see for this dish are right (Phase 5: vendor-confirmed data). */
export const confirmVendorDish = (dishId: string): Promise<{ dish: VendorDish }> =>
  api<{ dish: VendorDish }>('POST', `/api/vendor/dishes/${encodeURIComponent(dishId)}/confirm`, {});
export const setVendorPrice = (dishId: string, price: { min: number; max: number }): Promise<{ dish: VendorDish }> =>
  api<{ dish: VendorDish }>('PUT', `/api/vendor/dishes/${encodeURIComponent(dishId)}/price`, price);
export const setVendorHours = (opens: string, usuallyEndsBy: string): Promise<{ stall: Stall }> =>
  api<{ stall: Stall }>('PUT', '/api/vendor/hours', { opens, usuallyEndsBy });
/** A change the association reviews before visitors see it: ingredients, diet, anything else. */
export const sendVendorChange = (text: string, dishId?: string): Promise<{ pending: VendorPending[] }> =>
  api<{ pending: VendorPending[] }>('POST', '/api/vendor/changes', dishId ? { text, dishId } : { text });

export interface CorrectionInput { stallId: string; dishId?: string; text: string; category?: 'price' | 'hours' | 'ingredients' | 'other' }
export const sendCorrection = async (input: CorrectionInput): Promise<void> => {
  await api<{ id: string }>('POST', '/api/corrections', input);
};
/** Tells the server the order card for this stall was opened (a count, nothing about the visitor). */
export const sendCardView = async (stallId: string): Promise<void> => {
  const res = await send('POST', '/api/card-views', {}, { stallId });
  if (!res.ok) throw await failure(res);
};
/** The visitor's note for the cook in Vietnamese (FR-12); throws when offline or when the service does not answer. */
export const translateNote = async (text: string): Promise<string> =>
  (await api<{ vi: string }>('GET', `/api/translate?q=${encodeURIComponent(text)}`)).vi;

export const sendBooking = (input: BookingInput): Promise<BookingRequest> => api<BookingRequest>('POST', '/api/bookings', input);
/** The request with this id, or null when the server does not know it. Other failures throw `ApiFailure`. */
export async function fetchBooking(id: string): Promise<BookingRequest | null> {
  try {
    return await api<BookingRequest>('GET', `/api/bookings/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof ApiFailure && e.code === 'not_found') return null;
    throw e;
  }
}

export const sendRegistration = async (input: RegistrationInput): Promise<void> => {
  await api<{ id: string }>('POST', '/api/registrations', input);
};

export const adminLogin = (username: string, password: string): Promise<{ username: string }> =>
  api<{ username: string }>('POST', '/api/admin/login', { username, password });
export const adminLogout = (): Promise<unknown> => api<unknown>('POST', '/api/admin/logout', {});
export const adminOverview = (): Promise<AdminOverview> => api<AdminOverview>('GET', '/api/admin/overview');
/** Queues a message asking a stall whether it is open today (the Zalo stand-in's outbox). */
export const askVendor = (stallId: string, text?: string): Promise<{ id: string }> =>
  api<{ id: string }>('POST', `/api/admin/stalls/${encodeURIComponent(stallId)}/ask`, text === undefined ? {} : { text });
export const setCorrectionStatus = (id: string, status: 'rejected' | 'pending'): Promise<AdminCorrection> =>
  api<AdminCorrection>('POST', `/api/admin/corrections/${encodeURIComponent(id)}`, { status });
export const setBookingStatus = (id: string, status: BookingRequest['status']): Promise<BookingRequest> =>
  api<BookingRequest>('POST', `/api/admin/bookings/${encodeURIComponent(id)}`, { status });

export const approveRegistration = (id: string): Promise<{ registration: Registration; stallId: string }> =>
  api<{ registration: Registration; stallId: string }>('POST', `/api/admin/registrations/${encodeURIComponent(id)}/approve`, {});
export const rejectRegistration = async (id: string, reason: string): Promise<Registration> =>
  (await api<{ registration: Registration }>('POST', `/api/admin/registrations/${encodeURIComponent(id)}/reject`, { reason })).registration;

/** What a save of an existing stall or dish carries besides the document. */
export interface SaveOptions { expectedUpdatedAt: string; resolvesCorrectionId?: string }
export const createStall = async (stall: Stall): Promise<AdminStall> =>
  (await api<{ stall: AdminStall }>('POST', '/api/admin/stalls', { stall })).stall;
export const saveStall = async (stall: Stall, opts: SaveOptions): Promise<AdminStall> =>
  (await api<{ stall: AdminStall }>('PUT', `/api/admin/stalls/${encodeURIComponent(stall.id)}`, { stall, ...opts })).stall;
export const createDish = async (dish: Dish): Promise<AdminDish> =>
  (await api<{ dish: AdminDish }>('POST', '/api/admin/dishes', { dish })).dish;
export const saveDish = async (dish: Dish, opts: SaveOptions): Promise<AdminDish> =>
  (await api<{ dish: AdminDish }>('PUT', `/api/admin/dishes/${encodeURIComponent(dish.id)}`, { dish, ...opts })).dish;
/** A new vendor PIN for the stall; the old one stops working. The PIN is shown once. */
export const newPin = async (stallId: string): Promise<string> =>
  (await api<{ pin: string }>('POST', `/api/admin/stalls/${encodeURIComponent(stallId)}/pin`, {})).pin;
/** Plays a vendor's Zalo message, or with `sms` a basic phone's text message, through the stand-in. */
export const zaloSimSend = (stallId: string, text: string, channel: 'zalo' | 'sms' = 'zalo'): Promise<{ reply: string; message: ThreadMessage }> =>
  api<{ reply: string; message: ThreadMessage }>('POST', '/api/admin/zalo-sim/messages', channel === 'sms' ? { stallId, text, channel } : { stallId, text });
/** Sets the shared demo clock (an ISO instant), or returns every device to real time with null. */
export const setDemoClock = (demoNow: string | null): Promise<{ demoNow: string | null }> =>
  api<{ demoNow: string | null }>('PUT', '/api/admin/demo-clock', { demoNow });
/** Restores the sample data and clears every status, message, correction and tour request. */
/** Replaces the walking tour the association offers (FR-19). */
export const saveTour = (tour: TourConfig): Promise<TourConfig> => api<TourConfig>('PUT', '/api/admin/tour', { tour });

export const resetDemoData = (): Promise<{ ok: true }> => api<{ ok: true }>('POST', '/api/admin/reset', { confirm: 'RESET' });

// --- back-office accounts and audit log (Phase 3) ---
export const fetchAudit = (): Promise<{ entries: AuditEntry[] }> => api<{ entries: AuditEntry[] }>('GET', '/api/admin/audit');
export const changeOwnPassword = (current: string, next: string): Promise<unknown> => api<unknown>('POST', '/api/admin/account/password', { current, next });
export const createAccount = (username: string, role: Role): Promise<{ username: string; role: Role; password: string }> =>
  api<{ username: string; role: Role; password: string }>('POST', '/api/admin/accounts', { username, role });
export const resetAccountPassword = (username: string): Promise<{ username: string; password: string }> =>
  api<{ username: string; password: string }>('POST', `/api/admin/accounts/${encodeURIComponent(username)}/password`, {});
export const unlockAccount = (username: string): Promise<unknown> => api<unknown>('POST', `/api/admin/accounts/${encodeURIComponent(username)}/unlock`, {});
export const setAccountRole = (username: string, role: Role): Promise<unknown> =>
  api<unknown>('PUT', `/api/admin/accounts/${encodeURIComponent(username)}/role`, { role });
export const removeAccount = (username: string): Promise<unknown> => api<unknown>('POST', `/api/admin/accounts/${encodeURIComponent(username)}/remove`, {});
