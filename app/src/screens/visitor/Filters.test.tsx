import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { distanceM } from '../../domain/geo';
import { PRESETS } from '../../domain/substances';
import { FIXTURES } from '../../fixtures';
import { useProfile, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog } from '../../test-utils';
import { useFilters } from '../../state/useFilters';

const DEMO = '2026-11-23T01:00:00Z'; // 08:00 Vietnam: s01–s04 and s11 usually open
/** West of the market: s01 and s05 are within 500 m. */
const WEST = { lat: 21.0348, lng: 105.845 };

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setDemoLocation(false); // these tests use the phone's real location; the demo point has tests of its own
  useFilters.getState().clear(); // these tests start with no filter on; Home's own starting filters have a test of their own
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: DEMO });
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
});

afterEach(() => { vi.unstubAllGlobals(); });

function stubGeolocation() {
  const getCurrentPosition = vi.fn();
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}
const grant = (get: ReturnType<typeof vi.fn>, at: { lat: number; lng: number }, call = 0) =>
  act(() => { (get.mock.calls[call]![0] as (p: unknown) => void)({ coords: { latitude: at.lat, longitude: at.lng } }); });
const refuse = (get: ReturnType<typeof vi.fn>, call = 0) =>
  act(() => { (get.mock.calls[call]![1] as () => void)(); });

const filtersButton = () => screen.getByRole('button', { name: /^Filters,/ });
async function openSheet() {
  await userEvent.click(filtersButton());
  return screen.getByRole('dialog', { name: 'Filters' });
}
const section = (sheet: HTMLElement, name: string) => within(sheet).getByRole('group', { name });
const stallLinks = () => screen.getAllByRole('link').map((a) => a.getAttribute('href')).filter((h) => h?.startsWith('/stall/'));
const rowsOf = (name: string | RegExp) =>
  within(screen.getByRole('region', { name })).getAllByRole('link').map((a) => a.getAttribute('href'));
const geoOf = (id: string) => FIXTURES.stalls.find((s) => s.id === id)!.geo;
const byDistance = (ids: string[]) =>
  [...ids].sort((a, b) => distanceM(WEST, geoOf(a)) - distanceM(WEST, geoOf(b))).map((id) => `/stall/${id}`);

test('with nothing on, the bar is the Filters button alone: no loose toggles beside it', () => {
  renderApp('/');
  expect(filtersButton()).toHaveAccessibleName('Filters, none on');
  expect(filtersButton()).toHaveTextContent(/^Filters$/);
  expect(screen.queryByRole('button', { name: 'Open now' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Fits my diet' })).toBeNull();
  expect(screen.getByTestId('filter-bar').querySelectorAll('button')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /^Remove filter/ })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Under 50,000₫' })).toBeNull();
});

test('a filter turned on in the sheet becomes a chip in the bar that turns it off again', async () => {
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Open now' }));
  await userEvent.click(within(sheet).getByRole('button', { name: /^Show / }));
  expect(filtersButton()).toHaveAccessibleName('Filters, 1 on');
  expect(filtersButton()).toHaveTextContent('Filters · 1');
  await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Open now' }));
  expect(filtersButton()).toHaveAccessibleName('Filters, none on');
  expect(screen.getByTestId('filter-bar').querySelectorAll('button')).toHaveLength(1);
});

test('the bar counts the filters on and has one removable chip for each', async () => {
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Open now' }));
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Under 30,000₫' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Bánh mì' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Drinks and desserts' }));
  await userEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(filtersButton()).toHaveAccessibleName('Filters, 4 on');
  expect(filtersButton()).toHaveTextContent('Filters · 4');
  expect(screen.getAllByRole('button', { name: /^Remove filter: / }).map((b) => b.getAttribute('aria-label'))).toEqual([
    'Remove filter: Open now', 'Remove filter: Under 30,000₫', 'Remove filter: Bánh mì', 'Remove filter: Drinks and desserts',
  ]);
  await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Bánh mì' }));
  expect(filtersButton()).toHaveAccessibleName('Filters, 3 on');
  expect(screen.queryByRole('button', { name: 'Remove filter: Bánh mì' })).toBeNull();
  // Open now and under 30k: only the egg coffee stall is left.
  expect(rowsOf('Open now · 1')).toEqual(['/stall/s11']);
});

test('the sheet has a labelled group for each section, and nothing that ranks stalls', async () => {
  renderApp('/');
  const sheet = await openSheet();
  for (const name of ['Open', 'My diet', 'Price of a dish', 'Kind of food', 'Distance', 'Order of the list']) {
    expect(section(sheet, name)).toBeInTheDocument();
  }
  expect(within(section(sheet, 'Price of a dish')).getAllByRole('radio').map((r) => r.closest('label')!.textContent))
    .toEqual(['Any', 'Under 30,000₫', 'Under 50,000₫', 'Under 100,000₫']);
  expect(within(section(sheet, 'Price of a dish')).getByRole('radio', { name: 'Any' })).toBeChecked();
  expect(within(section(sheet, 'Kind of food')).getAllByRole('checkbox').map((r) => r.closest('label')!.textContent))
    .toEqual(['Noodles and soups', 'Bánh mì', 'Fresh rolls', 'Porridge', 'Drinks and desserts', 'Rice, sticky rice and porridge', 'Rolls and snacks']);
  expect(within(section(sheet, 'Distance')).getAllByRole('radio').map((r) => r.closest('label')!.textContent))
    .toEqual(['Any', 'Within 500 m', 'Within 1 km']);
  expect(within(section(sheet, 'Order of the list')).getAllByRole('radio').map((r) => r.closest('label')!.textContent))
    .toEqual(['Fair order', 'Nearest']);
  expect(within(section(sheet, 'Order of the list')).getByRole('radio', { name: 'Fair order' })).toBeChecked();
  expect(sheet).not.toHaveTextContent(/popular|rating|best|promot|cheapest|price order/i);
});

test('"Show n stalls" counts the stalls the choices leave, and closes the sheet', async () => {
  renderApp('/');
  const sheet = await openSheet();
  expect(within(sheet).getByRole('button', { name: 'Show 8 stalls' })).toBeInTheDocument();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Open now' }));
  expect(within(sheet).getByRole('button', { name: 'Show 5 stalls' })).toBeInTheDocument();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Bánh mì' }));
  expect(within(sheet).getByRole('button', { name: 'Show 1 stall' })).toBeInTheDocument();
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 1 stall' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(stallLinks()).toEqual(['/stall/s02']);
});

test('choices apply as they are made: the list behind the sheet changes at once', async () => {
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Rolls and snacks' }));
  expect(rowsOf('Open now · 1')).toEqual(['/stall/s04']);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(filtersButton()).toHaveAccessibleName('Filters, 1 on');
});

test('"Clear all" turns every filter off and goes back to the fair order', async () => {
  renderApp('/explore');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Open now' }));
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Under 50,000₫' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Noodles and soups' }));
  // Open at 08:00, a noodle stall, with a dish at 50k or less: the phở stall alone (bún chả opens later).
  expect(within(sheet).getByRole('button', { name: 'Show 1 stall' })).toBeInTheDocument();
  await userEvent.click(within(sheet).getByRole('button', { name: 'Clear all' }));
  expect(within(sheet).getByRole('button', { name: 'Show 8 stalls' })).toBeInTheDocument();
  expect(within(sheet).getByRole('checkbox', { name: 'Open now' })).not.toBeChecked();
  expect(within(section(sheet, 'Price of a dish')).getByRole('radio', { name: 'Any' })).toBeChecked();
  expect(within(sheet).getByRole('checkbox', { name: 'Noodles and soups' })).not.toBeChecked();
  expect(within(sheet).getByRole('radio', { name: 'Fair order' })).toBeChecked();
  expect(filtersButton()).toHaveAccessibleName('Filters, none on');
});

test('with a profile, "My diet" offers "Fits my diet", which hides dishes that are not for you', async () => {
  renderApp('/');
  const sheet = await openSheet();
  const diet = section(sheet, 'My diet');
  await userEvent.click(within(diet).getByRole('checkbox', { name: 'Fits my diet' }));
  // A vegetarian: no phở bò, no bún chả; the stalls with nothing that fits are gone.
  expect(within(sheet).getByRole('button', { name: /^Show \d+ stalls?$/ })).toHaveAccessibleName('Show 5 stalls');
  expect(screen.queryByRole('link', { name: /Phở Cô Hồng/ })).toBeNull();
  expect(screen.queryByRole('link', { name: /Bún chả Cô Hằng/ })).toBeNull();
});

test('without a profile, "My diet" says a Safety Profile is needed and links to it', async () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/');
  expect(screen.queryByRole('button', { name: 'Fits my diet' })).toBeNull();
  const sheet = await openSheet();
  const diet = section(sheet, 'My diet');
  expect(within(diet).queryByRole('checkbox')).toBeNull();
  expect(diet).toHaveTextContent('To hide dishes that are not for you, the app needs your Safety Profile.');
  expect(within(diet).getByRole('link', { name: 'Set up my Safety Profile' })).toHaveAttribute('href', '/welcome/profile');
});

test('a distance asks for the location only when chosen, then keeps the stalls that near and shows how far', async () => {
  const get = stubGeolocation();
  renderApp('/');
  const sheet = await openSheet();
  expect(get).not.toHaveBeenCalled();
  expect(screen.queryByText(/about \d+ m/)).toBeNull();
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Within 500 m' }));
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0]![2]).toEqual(expect.objectContaining({ timeout: 8000 }));
  expect(within(sheet).getByRole('status')).toHaveTextContent('Finding your location…');
  grant(get, WEST);
  expect(within(sheet).queryByRole('status')).toBeNull();
  expect(within(sheet).getByRole('button', { name: 'Show 2 stalls' })).toBeInTheDocument();
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 2 stalls' }));
  expect(screen.getByRole('button', { name: 'Remove filter: Within 500 m' })).toBeInTheDocument();
  const near = FIXTURES.stalls.filter((s) => distanceM(WEST, s.geo) <= 500).map((s) => `/stall/${s.id}`);
  expect(new Set(stallLinks())).toEqual(new Set(near));
  for (const row of screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/stall/'))) {
    expect(row).toHaveTextContent(/about [\d.]+ k?m/);
  }
});

test('a distance with the location refused goes back to Any and says why', async () => {
  const get = stubGeolocation();
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Within 1 km' }));
  refuse(get);
  expect(within(sheet).getByRole('status')).toHaveTextContent('Could not get your location — showing every distance.');
  expect(within(section(sheet, 'Distance')).getByRole('radio', { name: 'Any' })).toBeChecked();
  expect(within(sheet).getByRole('button', { name: 'Show 8 stalls' })).toBeInTheDocument();
  expect(filtersButton()).toHaveAccessibleName('Filters, none on');
});

test('a distance on a phone with no location at all goes back to Any and says why', async () => {
  expect('geolocation' in navigator).toBe(false); // jsdom has none
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Within 500 m' }));
  expect(within(sheet).getByRole('status')).toHaveTextContent('Could not get your location — showing every distance.');
  expect(within(section(sheet, 'Distance')).getByRole('radio', { name: 'Any' })).toBeChecked();
});

test('Nearest with the location refused goes back to the fair order and says why', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Nearest' }));
  expect(get).toHaveBeenCalledTimes(1);
  refuse(get);
  expect(within(sheet).getByRole('status')).toHaveTextContent('Could not get your location — showing the fair order.');
  expect(within(sheet).getByRole('radio', { name: 'Fair order' })).toBeChecked();
});

test('Distance and Nearest share the location; a refusal undoes only the choice that asked', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Nearest' }));
  grant(get, WEST);
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Within 500 m' }));
  expect(get).toHaveBeenCalledTimes(2);
  // While the new answer is awaited, the location already known applies.
  expect(within(sheet).getByRole('button', { name: 'Show 2 stalls' })).toBeInTheDocument();
  refuse(get, 1);
  expect(within(sheet).getByRole('status')).toHaveTextContent('Could not get your location — showing every distance.');
  expect(within(section(sheet, 'Distance')).getByRole('radio', { name: 'Any' })).toBeChecked();
  expect(within(sheet).getByRole('radio', { name: 'Nearest' })).toBeChecked();
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 8 stalls' }));
  // Still nearest first in each group, with the distance on every row.
  expect(rowsOf(/^Open now/)).toEqual(byDistance(['s01', 's02', 's03', 's04', 's11']));
  for (const row of screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/stall/'))) {
    expect(row).toHaveTextContent(/about [\d.]+ k?m/);
  }
});

test('Home and Explore share the filters', async () => {
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Bánh mì' }));
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 1 stall' }));
  await userEvent.click(screen.getByRole('link', { name: 'Explore' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Explore' })).toBeInTheDocument();
  expect(filtersButton()).toHaveAccessibleName('Filters, 1 on');
  expect(stallLinks()).toEqual(['/stall/s02']);
  await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Bánh mì' }));
  await userEvent.click(screen.getByRole('link', { name: 'Home' }));
  expect(filtersButton()).toHaveAccessibleName('Filters, none on');
});

test('the fair order of the day survives inside each group', async () => {
  renderApp('/');
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Rolls and snacks' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Drinks and desserts' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Noodles and soups' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Rice, sticky rice and porridge' }));
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 7 stalls' }));
  // 23 Nov starts at stall 5: 5, 7, 11, 15, 1, 2, 3, 4; without the bánh mì stall (2).
  expect(rowsOf('Open now · 4')).toEqual(['/stall/s11', '/stall/s01', '/stall/s03', '/stall/s04']);
  expect(rowsOf('Not open now · 3')).toEqual(['/stall/s05', '/stall/s07', '/stall/s15']);
});

test('the map pins follow the filters', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(await screen.findByRole('button', { name: /^Stall 5: Cơm chay Chị Mai,/ })).toBeInTheDocument();
  const sheet = await openSheet();
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Bánh mì' }));
  await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Drinks and desserts' }));
  // The bánh mì stall, the egg-coffee stall and the chè stall.
  await userEvent.click(within(sheet).getByRole('button', { name: 'Show 3 stalls' }));
  expect(screen.getAllByRole('button', { name: /^Stall \d+: / }).map((b) => b.getAttribute('aria-label')!.split(':')[0]))
    .toEqual(['Stall 2', 'Stall 11', 'Stall 15']);
});

test('the filters are worded in Vietnamese', async () => {
  useSettings.getState().setLang('vi');
  renderApp('/');
  expect(screen.getByRole('button', { name: 'Bộ lọc, chưa bật cái nào' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Đang mở' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Bộ lọc, chưa bật cái nào' }));
  const sheet = screen.getByRole('dialog', { name: 'Bộ lọc' });
  for (const name of ['Giờ mở cửa', 'Chế độ ăn của tôi', 'Giá một món', 'Loại món', 'Khoảng cách', 'Thứ tự danh sách']) {
    expect(within(sheet).getByRole('group', { name })).toBeInTheDocument();
  }
  await userEvent.click(within(sheet).getByRole('radio', { name: 'Dưới 30,000₫' }));
  expect(within(sheet).getByRole('button', { name: 'Xem 4 quán' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Bỏ lọc: Dưới 30,000₫' })).toBeInTheDocument();
});
