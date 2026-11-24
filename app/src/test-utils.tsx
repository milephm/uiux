import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { Mock } from 'vitest';
import App from './App';
import type { Dataset, StatusUpdate } from './domain/types';
import { FIXTURES } from './fixtures';
import type { Snapshot } from './shared/api';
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

/** Applies a fixture snapshot with `overrides` as if it had just arrived from the server (the device clock is now). */
export function seedCatalogRaw(overrides: Partial<Snapshot> = {}): void {
  useCatalog.getState().applySnapshot(fixtureSnapshot(overrides), '"v1"', Date.now());
}

/** Fills the catalog with the fixtures, synced just now, with the server clock equal to the device clock. */
export function seedCatalog(opts: { demoNow?: string; updates?: StatusUpdate[]; data?: Dataset } = {}): void {
  const now = Date.now();
  const demoNow = opts.demoNow === undefined ? null : new Date(opts.demoNow).toISOString();
  const snap = fixtureSnapshot(
    { serverNow: demoNow ?? new Date(now).toISOString(), demoNow, latestUpdates: opts.updates ?? [] },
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
