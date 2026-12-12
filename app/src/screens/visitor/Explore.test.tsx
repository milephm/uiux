import { act, screen, within } from '@testing-library/react';
import { distanceM } from '../../domain/geo';
import { fixtureStall } from '../../fixtures/lookup';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { useFilters } from '../../state/useFilters';
import { renderApp, seedCatalog } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setDemoLocation(false); // these tests use the phone's real location; the demo point has tests of its own
  useFilters.getState().clear();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
});

afterEach(() => { vi.unstubAllGlobals(); });

test('List/Map tabs: roving tabindex, arrow keys, and the panel is labelled by its tab', async () => {
  renderApp('/explore');
  const list = screen.getByRole('tab', { name: 'List' });
  const map = screen.getByRole('tab', { name: 'Map' });
  expect(list).toHaveAttribute('tabindex', '0');
  expect(map).toHaveAttribute('tabindex', '-1');
  expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', list.id);
  expect(list).toHaveAttribute('aria-controls', screen.getByRole('tabpanel').id);
  list.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(map).toHaveAttribute('aria-selected', 'true');
  expect(map).toHaveFocus();
  expect(map).toHaveAttribute('tabindex', '0');
  expect(list).toHaveAttribute('tabindex', '-1');
  expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', map.id);
  await userEvent.keyboard('{ArrowRight}');
  expect(list).toHaveAttribute('aria-selected', 'true');
  expect(list).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(map).toHaveAttribute('aria-selected', 'true');
});

/** "Nearest" lives in the filter sheet, under "Order of the list". The sheet stays open. */
async function chooseNearest() {
  await userEvent.click(screen.getByRole('button', { name: /^Filters,/ }));
  await userEvent.click(within(screen.getByRole('group', { name: 'Order of the list' })).getByRole('radio', { name: 'Nearest' }));
}

function stubGeolocation() {
  const getCurrentPosition = vi.fn();
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

test('Nearest asks with an 8 second timeout and says it is looking while pending', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await chooseNearest();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0]![2]).toEqual(expect.objectContaining({ timeout: 8000 }));
  expect(screen.getByRole('status')).toHaveTextContent('Finding your location…');
});

test('Nearest: a refusal falls back to the fair order and says so', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await chooseNearest();
  act(() => { (get.mock.calls[0]![1] as () => void)(); });
  expect(screen.getByText('Could not get your location — showing the fair order.')).toBeInTheDocument();
  expect(screen.queryByText('Finding your location…')).toBeNull();
  expect(screen.getByRole('radio', { name: 'Fair order' })).toBeChecked();
});

test('Nearest: a position sorts the stalls by distance', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await chooseNearest();
  // Right on the doorstep of s03 (lat 21.0348, lng 105.8523).
  act(() => { (get.mock.calls[0]![0] as (p: unknown) => void)({ coords: { latitude: 21.0348, longitude: 105.8523 } }); });
  expect(screen.getByRole('radio', { name: 'Nearest' })).toBeChecked();
  expect(screen.queryByText('Finding your location…')).toBeNull();
  const first = screen.getAllByRole('link').find((a) => a.getAttribute('href')?.startsWith('/stall/'));
  expect(first).toHaveAttribute('href', '/stall/s03');
});

test('typing a stall name finds that stall\'s dishes', async () => {
  renderApp('/explore');
  await userEvent.type(screen.getByRole('searchbox'), 'co hong');
  const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/dish/'));
  expect(links.map((a) => a.getAttribute('href'))).toEqual(['/dish/pho-bo', '/dish/pho-ga']);
});

const stallRows = (name: string | RegExp) =>
  within(screen.getByRole('region', { name })).getAllByRole('link').map((a) => a.getAttribute('href'));

test('with nothing typed the list is the two groups, each in the fair order', () => {
  renderApp('/explore');
  expect(stallRows('Open now · 5')).toEqual(['/stall/s11', '/stall/s01', '/stall/s02', '/stall/s03', '/stall/s04']);
  expect(stallRows('Not open now · 3')).toEqual(['/stall/s05', '/stall/s07', '/stall/s15']);
});

test('rows show no distance until the visitor chooses Nearest and shares a location', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  expect(screen.queryByText(/about \d+ m/)).toBeNull();
  await chooseNearest();
  act(() => { (get.mock.calls[0]![0] as (p: unknown) => void)({ coords: { latitude: 21.0348, longitude: 105.8523 } }); });
  // Every row now ends with how far it is.
  for (const row of screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/stall/'))) {
    expect(row).toHaveTextContent(/about [\d.]+ k?m$/);
  }
});

test('Nearest orders each group by distance and keeps the groups', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await chooseNearest();
  // On the doorstep of s03.
  const here = { lat: 21.0348, lng: 105.8523 };
  act(() => { (get.mock.calls[0]![0] as (p: unknown) => void)({ coords: { latitude: here.lat, longitude: here.lng } }); });
  const byDistance = (ids: string[]) => [...ids].sort((a, b) =>
    distanceM(here, fixtureStall(a)!.geo) - distanceM(here, fixtureStall(b)!.geo)).map((id) => `/stall/${id}`);
  expect(stallRows(/^Open now/)).toEqual(byDistance(['s11', 's01', 's02', 's03', 's04']));
  expect(stallRows(/^Not open now/)).toEqual(byDistance(['s05', 's07', 's15']));
  expect(stallRows(/^Open now/)[0]).toBe('/stall/s03');
});

test('a search lists dishes as rows with their photo, and no stall groups', async () => {
  renderApp('/explore');
  await userEvent.type(screen.getByRole('searchbox'), 'pho bo');
  const row = screen.getByRole('link', { name: /Phở bò/ });
  expect(row).toHaveAttribute('href', '/dish/pho-bo');
  expect(within(row).getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/pho-bo-thumb.webp');
  expect(row).toHaveTextContent('Phở Cô Hồng');
  expect(screen.queryByRole('region', { name: /Open now|Not open now/ })).toBeNull();
});

test('"Open now" hides the stalls that are not open', async () => {
  renderApp('/explore');
  act(() => { useFilters.getState().toggle('openNow'); });
  expect(stallRows(/^Open now/)).toHaveLength(5);
  expect(screen.queryByRole('region', { name: /^Not open now/ })).toBeNull();
});

test('the stall shown for a tapped pin is a stall row with its status and place', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  await userEvent.click(await screen.findByRole('button', { name: /^Stall 1: Phở Cô Hồng,/ }));
  const row = screen.getByRole('link', { name: /Phở Cô Hồng/ });
  expect(row).toHaveTextContent('Usually open · until sold out');
  expect(row).toHaveTextContent('#1 · Opposite the market gate');
});
