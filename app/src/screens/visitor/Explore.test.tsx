import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { useFilters } from '../../state/useFilters';
import { renderApp, seedCatalog } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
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

function stubGeolocation() {
  const getCurrentPosition = vi.fn();
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

test('Nearest asks with an 8 second timeout and says it is looking while pending', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await userEvent.click(screen.getByRole('button', { name: 'Nearest' }));
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0]![2]).toEqual(expect.objectContaining({ timeout: 8000 }));
  expect(screen.getByRole('status')).toHaveTextContent('Finding your location…');
});

test('Nearest: a refusal falls back to the fair order and says so', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await userEvent.click(screen.getByRole('button', { name: 'Nearest' }));
  act(() => { (get.mock.calls[0]![1] as () => void)(); });
  expect(screen.getByText('Could not get your location — showing the fair order.')).toBeInTheDocument();
  expect(screen.queryByText('Finding your location…')).toBeNull();
  expect(screen.getByRole('button', { name: 'Fair order' })).toHaveAttribute('aria-pressed', 'true');
});

test('Nearest: a position sorts the stalls by distance', async () => {
  const get = stubGeolocation();
  renderApp('/explore');
  await userEvent.click(screen.getByRole('button', { name: 'Nearest' }));
  // Right on the doorstep of s03 (lat 21.0348, lng 105.8523).
  act(() => { (get.mock.calls[0]![0] as (p: unknown) => void)({ coords: { latitude: 21.0348, longitude: 105.8523 } }); });
  expect(screen.getByRole('button', { name: 'Nearest' })).toHaveAttribute('aria-pressed', 'true');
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
