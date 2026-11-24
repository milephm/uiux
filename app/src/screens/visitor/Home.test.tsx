import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PRESETS } from '../../domain/substances';
import { fixtureDish as dishById } from '../../fixtures/lookup';
import { useCatalog } from '../../state/catalog';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { useFilters } from '../../state/useFilters';
import { renderApp, seedCatalog, setOnline, snapshotResponse, statusUpdate, stubFetch } from '../../test-utils';

const DEMO = '2026-11-23T01:00:00Z';
/** s02 closed, s03 sold out, s11 closed: no open stall has a dish a vegetarian can eat. */
const NOTHING_FITS = [
  statusUpdate('s02', 'closed', '2026-11-23T00:00:00Z'),
  statusUpdate('s03', 'sold_out', '2026-11-23T00:00:00Z'),
  statusUpdate('s11', 'closed', '2026-11-23T00:00:00Z'),
];

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useFilters.getState().clear();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: DEMO });
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
});

afterEach(() => { vi.unstubAllGlobals(); });

/** A page the service worker controls (real browsers: after the precache finished). */
function controlledPage() {
  vi.stubGlobal('navigator', {
    ...navigator, onLine: true, serviceWorker: { controller: {}, addEventListener: () => undefined, removeEventListener: () => undefined },
  });
}

test('S1: two taps narrow Home to open dishes that fit', async () => {
  controlledPage();
  renderApp('/');
  expect(screen.getByText('Saved offline · 8 stalls ready without data')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  const dishes = within(screen.getByRole('region', { name: 'Good right now' })).getAllByRole('link');
  expect(dishes.map((a) => a.getAttribute('href'))).toEqual(['/dish/ca-phe-trung', '/dish/banh-mi-chay', '/dish/xoi-xeo']); // fits first, then ask first
});

test('stalls are listed in the fair order of the day', () => {
  renderApp('/');
  const rows = within(screen.getByRole('region', { name: 'Stalls' })).getAllByRole('link');
  expect(rows[0]).toHaveTextContent('Cơm chay Chị Mai'); // 23 Nov 2026 starts at stall 5
  expect(rows).toHaveLength(8);
});

test('no match shows the empty state with a way out', async () => {
  seedCatalog({ demoNow: DEMO, updates: NOTHING_FITS });
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  expect(screen.getByText('Nothing matches right now')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.queryByText('Nothing matches right now')).toBeNull();
});

test('"Fits my diet" is absent without a profile', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/');
  expect(screen.queryByRole('button', { name: 'Fits my diet' })).toBeNull();
});

test('header shows greeting, profile summary and links', () => {
  renderApp('/');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("It's breakfast time. What would you like to eat?");
  expect(screen.getByRole('link', { name: 'Vegetarian' })).toHaveAttribute('href', '/welcome');
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  expect(screen.getByRole('link', { name: 'How to eat at a stall' })).toHaveAttribute('href', '/guide');
  expect(screen.getByRole('link', { name: 'Walking food tour' })).toHaveAttribute('href', '/tour');
});

test('Explore: search lists dishes; map pins carry the status in words', async () => {
  renderApp('/explore');
  await userEvent.type(screen.getByRole('searchbox'), 'banh mi');
  expect(screen.getAllByRole('link', { name: /Bánh mì/ })).toHaveLength(2);
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(await screen.findByRole('button', { name: 'Stall 1: Phở Cô Hồng, Usually open now · not confirmed today' })).toBeInTheDocument();
});

test('Explore: tapping a pin shows its stall row; Home search hands focus to Explore', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('searchbox'));
  expect(screen.getByRole('searchbox')).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'List' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  await userEvent.click(await screen.findByRole('button', { name: /^Stall 1: Phở Cô Hồng,/ }));
  expect(screen.getByRole('link', { name: /Phở Cô Hồng/ })).toHaveAttribute('href', '/stall/s01');
});

test('Explore: Nearest without location stays on the fair order and says why', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('button', { name: 'Nearest' }));
  expect(screen.getByText('Could not get your location — showing the fair order.')).toBeInTheDocument();
});

test('F3: chips narrow the Home stall list too, keeping the fair order', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  const rows = within(screen.getByRole('region', { name: 'Stalls' })).getAllByRole('link');
  expect(rows).toHaveLength(5); // 08:00: stalls 1-4 and 11
  expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/stall/s11', '/stall/s01', '/stall/s02', '/stall/s03', '/stall/s04']);
});

test('F3: with no stall matching, Home says so', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  act(() => { seedCatalog({ demoNow: DEMO, updates: NOTHING_FITS }); });
  expect(await screen.findByText('No stalls match right now')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Stalls' })).queryAllByRole('link')).toHaveLength(0);
});

test('F9: Good right now puts open, fitting dishes first and removes nothing', () => {
  renderApp('/');
  const hrefs = within(screen.getByRole('region', { name: 'Good right now' })).getAllByRole('link').map((a) => a.getAttribute('href'));
  expect(hrefs).toHaveLength(12);
  expect(hrefs[0]).toBe('/dish/ca-phe-trung');
  expect(hrefs.slice(0, 2)).not.toContain('/dish/pho-bo');
  // a vegetarian at 08:00 sees dishes of closed stalls after the open ones
  expect(hrefs.indexOf('/dish/com-chay')).toBeGreaterThan(hrefs.indexOf('/dish/pho-bo'));
});

test('Explore: the chips filter the stall list and the map pins', async () => {
  renderApp('/explore');
  expect(screen.getAllByRole('link', { name: /Phở Cô Hồng|Cơm chay Chị Mai/ })).toHaveLength(2);
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  expect(screen.queryByRole('link', { name: /Cơm chay Chị Mai/ })).toBeNull();
  expect(screen.getByRole('link', { name: /Phở Cô Hồng/ })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(await screen.findByRole('button', { name: /^Stall 1: Phở Cô Hồng,/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Stall 5: Cơm chay Chị Mai,/ })).toBeNull();
});

test('Explore: no stall matching shows an empty state, only when a chip is on', async () => {
  renderApp('/explore');
  expect(screen.queryByText('No stalls match right now')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  act(() => { seedCatalog({ demoNow: DEMO, updates: NOTHING_FITS }); });
  expect(await screen.findByText('No stalls match right now')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.queryByText('No stalls match right now')).toBeNull();
  expect(screen.getAllByRole('link', { name: /Cơm chay Chị Mai|Phở Cô Hồng/ })).toHaveLength(2);
});

test('F8: no offline claim before a service worker controls the page', () => {
  renderApp('/');
  expect(screen.queryByText(/Saved offline/)).toBeNull();
  expect(screen.getByText('8 stalls loaded')).toBeInTheDocument();
  expect(screen.getByText('8 stalls loaded').closest('p')).toHaveClass('vis-offline--pending');
});

test('F8: Settings says the offline copy is not ready yet', () => {
  renderApp('/settings');
  expect(screen.getByText('Offline copy: not ready yet')).toBeInTheDocument();
});

test('F8: Settings says the copy is saved once a service worker controls the page', () => {
  controlledPage();
  renderApp('/settings');
  expect(screen.getByText('Saved offline · 8 stalls ready without data')).toBeInTheDocument();
});

test('the vendor cards carry no "Works offline" pill, whether or not the page is offline-ready', () => {
  useOrder.getState().add(dishById('bun-cha')!);
  const first = renderApp('/order/card');
  expect(screen.queryByText(/offline/i)).toBeNull();
  first.unmount();
  controlledPage();
  const second = renderApp('/order/card');
  expect(screen.queryByText(/offline/i)).toBeNull();
  second.unmount();
  renderApp('/diet-card/pho-bo');
  expect(screen.queryByText(/offline/i)).toBeNull();
});

test('F6: dish cards describe the dish in the chosen language', () => {
  useSettings.getState().setLang('vi');
  renderApp('/');
  expect(screen.getByText(dishById('pho-bo')!.desc.vi)).toBeInTheDocument();
  expect(screen.queryByText(dishById('pho-bo')!.desc.en)).toBeNull();
});

test('with no snapshot the app shows the loading state, then the retry button when the load fails', async () => {
  const fetchMock = stubFetch();
  fetchMock.mockRejectedValue(new TypeError('offline'));
  useCatalog.getState().clear();
  renderApp('/');
  expect(screen.getByText('Loading the stalls…')).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(screen.getByText('Could not load the stalls. Check your connection.')).toBeInTheDocument();
  fetchMock.mockImplementation(async () => snapshotResponse());
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('region', { name: 'Stalls' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('a stale catalog shows the staleness line with the Vietnam time of the last sync', () => {
  seedCatalog(); useCatalog.setState({ lastSyncAt: Date.parse('2026-11-23T03:42:00Z') }); setOnline(false);
  renderApp('/');
  expect(screen.getByText('Offline · showing what we knew at 10:42')).toBeInTheDocument();
});

test('a fresh catalog shows no staleness line', () => {
  renderApp('/');
  expect(screen.queryByText(/showing what we knew/)).toBeNull();
});

test('Settings credits the map and menu sources', () => {
  renderApp('/settings');
  expect(screen.getByRole('heading', { name: 'About the data' })).toBeInTheDocument();
  expect(screen.getByText("Map and place data © OpenStreetMap contributors. Menus and prices from the stalls' own pages, beFood and the press, collected in November 2026.")).toBeInTheDocument();
});
