import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PRESETS } from '../../domain/substances';
import { FIXTURES } from '../../fixtures';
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

/** The dish in the hero, then the tiles under "More to try" (or "Good right now" when there is no hero), as hrefs. */
function goodNow(): { hero: string | null; more: string[] } {
  const hero = screen.queryByTestId('hero-dish');
  const region = screen.queryByRole('region', { name: hero ? 'More to try' : 'Good right now' });
  return {
    hero: hero?.getAttribute('href') ?? null,
    more: region ? within(region).queryAllByRole('link').map((a) => a.getAttribute('href')!) : [],
  };
}
const rowsOf = (name: string | RegExp) =>
  within(screen.getByRole('region', { name })).getAllByRole('link').map((a) => a.getAttribute('href'));

test('S1: two taps narrow Home to open dishes that fit', async () => {
  controlledPage();
  renderApp('/');
  expect(screen.getByText('8 stalls · saved offline')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  // Of the three that fit and are open (fits first, then ask first), the first with a wide photo is the hero.
  expect(goodNow()).toEqual({ hero: '/dish/banh-mi-chay', more: ['/dish/ca-phe-trung', '/dish/xoi-xeo'] });
});

test('the hero shows the dish, its stall, its price, its fit and the meal of the hour', () => {
  seedCatalog({ demoNow: '2026-11-23T05:00:00Z' }); // 12:00 Vietnam
  renderApp('/');
  const hero = screen.getByTestId('hero-dish');
  const dish = dishById(hero.getAttribute('href')!.replace('/dish/', ''))!;
  expect(dish.photo!.width).toBeGreaterThanOrEqual(640);
  expect(hero).toHaveTextContent('Good right now · lunch');
  expect(within(hero).getByText(dish.nameVi)).toHaveAttribute('lang', 'vi');
  expect(hero).toHaveTextContent(`${dish.price.min}–${dish.price.max}k`);
  expect(within(hero).getByText(/Fits you|Ask first|Not for you/)).toBeInTheDocument();
  expect(within(hero).getByRole('img', { name: dish.nameVi })).toBeInTheDocument();
});

test.each([
  ['2026-11-23T01:00:00Z', 'breakfast'], ['2026-11-23T05:00:00Z', 'lunch'],
  ['2026-11-23T08:00:00Z', 'afternoon snack'], ['2026-11-23T12:00:00Z', 'dinner'],
])('at %s the hero names %s', (demoNow, meal) => {
  seedCatalog({ demoNow });
  renderApp('/');
  expect(screen.getByTestId('hero-dish')).toHaveTextContent(`Good right now · ${meal}`);
});

test('the hero dish is not repeated under "More to try"', () => {
  renderApp('/');
  const { hero, more } = goodNow();
  expect(hero).not.toBeNull();
  expect(more).not.toContain(hero);
  expect(more).toHaveLength(11);
});

test('with no wide photo there is no hero, and the header still has the place, the profile and Settings', () => {
  const data = { stalls: FIXTURES.stalls, dishes: FIXTURES.dishes.map((d) => ({ ...d, photo: undefined })) };
  seedCatalog({ demoNow: DEMO, data });
  renderApp('/');
  expect(screen.queryByTestId('hero-dish')).toBeNull();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Old Quarter, Hà Nội');
  expect(screen.getByRole('link', { name: 'Vegetarian' })).toHaveAttribute('href', '/welcome');
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  expect(goodNow().more).toHaveLength(12);
});

test('the profile chip and Settings are links of their own, not inside the hero link', () => {
  renderApp('/');
  const hero = screen.getByTestId('hero-dish');
  expect(hero.contains(screen.getByRole('link', { name: 'Vegetarian' }))).toBe(false);
  expect(hero.contains(screen.getByRole('link', { name: 'Settings' }))).toBe(false);
});

test('stalls are in two groups, each in the fair order of the day', () => {
  renderApp('/');
  // 23 Nov 2026 starts at stall 5: 5, 7, 11, 15, 1, 2, 3, 4. At 08:00 stalls 11 and 1-4 are open.
  expect(rowsOf('Open now · 5')).toEqual(['/stall/s11', '/stall/s01', '/stall/s02', '/stall/s03', '/stall/s04']);
  expect(rowsOf('Not open now · 3')).toEqual(['/stall/s05', '/stall/s07', '/stall/s15']);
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

test('header shows the place, not a greeting sentence, with the profile summary and links', () => {
  renderApp('/');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Old Quarter, Hà Nội');
  expect(screen.queryByText(/What would you like to eat/)).toBeNull();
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
  await userEvent.click(screen.getByRole('button', { name: /^Filters,/ }));
  await userEvent.click(screen.getByRole('radio', { name: 'Nearest' }));
  expect(screen.getByText('Could not get your location — showing the fair order.')).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Fair order' })).toBeChecked();
});

test('F3: chips narrow the Home stall list too, keeping the fair order', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  // 08:00: stalls 1-4 and 11; with "Open now" on, the second group is not shown.
  expect(rowsOf('Open now · 5')).toEqual(['/stall/s11', '/stall/s01', '/stall/s02', '/stall/s03', '/stall/s04']);
  expect(screen.queryByRole('region', { name: /Not open now/ })).toBeNull();
});

test('F3: with no stall matching, Home says so', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  act(() => { seedCatalog({ demoNow: DEMO, updates: NOTHING_FITS }); });
  expect(await screen.findByText('No stalls match right now')).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: /Open now|Not open now/ })).toBeNull();
});

test('F9: Good right now puts open, fitting dishes first and removes nothing', () => {
  renderApp('/');
  const { hero, more } = goodNow();
  const hrefs = [hero, ...more];
  expect(new Set(hrefs).size).toBe(12);
  // The hero is the first in that order with a wide photo; the tiles keep the order.
  expect(hero).toBe('/dish/banh-mi-chay');
  expect(more[0]).toBe('/dish/ca-phe-trung');
  expect(more.slice(0, 2)).not.toContain('/dish/pho-bo');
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

test('F6: Home is worded in the chosen language', () => {
  useSettings.getState().setLang('vi');
  renderApp('/');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Phố cổ, Hà Nội');
  expect(screen.getByTestId('hero-dish')).toHaveTextContent('Món hợp giờ này · bữa sáng');
  expect(screen.getByRole('region', { name: 'Món khác nên thử' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Đang mở · 5' })).toBeInTheDocument();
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
  expect(await screen.findByRole('heading', { level: 1, name: 'Old Quarter, Hà Nội' })).toBeInTheDocument();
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
