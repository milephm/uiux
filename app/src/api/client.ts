import type { Stall, StatusUpdate } from '../domain/types';
import type { ApiErrorBody, Snapshot, ThreadMessage, VendorMe } from '../shared/api';

/** A failed API call. `code` is the server's error code, or `network` when no JSON answer came back. */
export class ApiFailure extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiFailure';
    this.status = status;
    this.code = code;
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
  if (isErrorBody(body)) return new ApiFailure(res.status, body.error.code, body.error.message);
  return new ApiFailure(res.status, 'network', `The server answered ${res.status}.`);
}

/** Calls the API with a JSON body (when given) and returns the JSON answer. Throws `ApiFailure`. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await send(method, path, {}, body);
  if (!res.ok) throw await failure(res);
  return await readJsonBody(res) as T;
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
export const vendorLogout = (): Promise<unknown> => api<unknown>('POST', '/api/vendor/logout');
