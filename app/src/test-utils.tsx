import { DEFAULT_TOUR } from './domain/tour';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { Mock } from 'vitest';
import App from './App';
import type { Dataset, StatusUpdate } from './domain/types';
import { FIXTURES } from './fixtures';
import type { AdminOverview, Snapshot } from './shared/api';
import { useCatalog } from './state/catalog';

export function renderApp(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

/** A snapshot as the server builds it from `data` (listed stalls and their listed dishes), with `overrides` on top. */
export function fixtureSnapshot(overrides: Partial<Snapshot> = {}, data: Dataset = FIXTURES): Snapshot {
  const stalls = data.stalls.filter((s) => s.listed);
  const ids = new Set(stalls.map((s) => s.id));
  return {
    version: 1,
    serverNow: new Date().toISOString(),
    demoNow: null,
    stalls,
    dishes: data.dishes.filter((d) => d.listed && ids.has(d.stallId)),
    latestUpdates: [],
    entrance: { lat: 21.0335, lng: 105.8497 },
    ...overrides,
  };
}

/** The back-office overview of the fixtures (every stall and dish, none with a PIN, no activity), with `overrides` on top. */
export function fixtureOverview(overrides: Partial<AdminOverview> = {}, data: Dataset = FIXTURES): AdminOverview {
  const updatedAt = '2026-11-20T02:00:00.000Z';
  const now = new Date().toISOString();
  return {
    serverNow: now,
    demoNow: null,
    username: 'hoi',
    role: 'manager',
    accounts: [{ username: 'hoi', lastSignIn: null, locked: false, role: 'manager' }],
    registrations: [],
    tour: DEFAULT_TOUR,
    tourChecks: [],
    stalls: data.stalls.map((s) => ({ ...s, updatedAt, hasPin: false })),
    dishes: data.dishes.map((d) => ({ ...d, updatedAt })),
    latestUpdates: [],
    corrections: [],
    bookings: [],
    outbox: [],
    threads: [],
    dashboard: {
      confirmedOpen: 0, unconfirmed: data.stalls.filter((s) => s.listed).length, closed: 0,
      cardViews: { total: 0, byDay: [] },
      freshness: data.stalls.filter((s) => s.listed).map((s) => ({ stallId: s.id, status: 'unconfirmed' as const, at: null })),
    },
    ...overrides,
  };
}

/** Applies a fixture snapshot with `overrides` as if it had just arrived from the server (the device clock is now). */
export function seedCatalogRaw(overrides: Partial<Snapshot> = {}): void {
  useCatalog.getState().applySnapshot(fixtureSnapshot(overrides), '"v1"', Date.now());
}

/** Fills the catalog with the fixtures, synced just now, with the server clock equal to the device clock. */
export function seedCatalog(opts: { demoNow?: string; updates?: StatusUpdate[]; data?: Dataset; overrides?: Partial<Snapshot> } = {}): void {
  const now = Date.now();
  const demoNow = opts.demoNow === undefined ? null : new Date(opts.demoNow).toISOString();
  const snap = fixtureSnapshot(
    { serverNow: demoNow ?? new Date(now).toISOString(), demoNow, latestUpdates: opts.updates ?? [], ...opts.overrides },
    opts.data,
  );
  useCatalog.getState().applySnapshot(snap, '"v1"', now);
}

/** A status update from the vendor, as the snapshot's `latestUpdates` carries it. */
export function statusUpdate(stallId: string, status: StatusUpdate['status'], at: string): StatusUpdate {
  return { stallId, status, at: new Date(at).toISOString(), source: 'vendor' };
}

/** Replaces `fetch` with a mock for this test and returns it. */
export function stubFetch(): Mock<typeof fetch> {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', mock);
  return mock;
}

/** A 200 answer of the snapshot route. */
export function snapshotResponse(snap: Snapshot = fixtureSnapshot(), etag = '"v1"'): Response {
  return new Response(JSON.stringify(snap), { status: 200, headers: { 'Content-Type': 'application/json', ETag: etag } });
}

/** Makes `navigator.onLine` say `online` and fires the matching event. The test setup undoes it after each test. */
export function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  window.dispatchEvent(new Event(online ? 'online' : 'offline'));
}

const apiAnswers = new Map<string, { status: number; body: unknown }>();
let apiMock: Mock<typeof fetch> | null = null;

/** Answers `fetch` for one route like `'GET /api/vendor/me'` with a JSON body; routes not set fail like a dead network. */
export function mockApi(route: string, status: number, body: unknown): Mock<typeof fetch> {
  if (apiMock === null || fetch !== apiMock) {
    apiAnswers.clear();
    apiMock = stubFetch();
    apiMock.mockImplementation((input, init) => {
      const key = `${init?.method ?? 'GET'} ${String(input)}`;
      const answer = apiAnswers.get(key);
      if (!answer) return Promise.reject(new TypeError(`No mock for ${key}`));
      return Promise.resolve(new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'Content-Type': 'application/json' } }));
    });
  }
  apiAnswers.set(route, { status, body });
  return apiMock;
}

/** The parsed JSON body of the latest request to `route` made through `mockApi`, or undefined. */
export function lastBody(route: string): unknown {
  const call = apiMock?.mock.calls.filter(([input, init]) => `${init?.method ?? 'GET'} ${String(input)}` === route).at(-1);
  return typeof call?.[1]?.body === 'string' ? JSON.parse(call[1].body) as unknown : undefined;
}
