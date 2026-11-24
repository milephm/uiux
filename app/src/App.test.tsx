import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import type { BookingRequest } from './domain/types';
import { resetAllStores } from './state/reset';
import { useBookingCache } from './state/bookingSync';
import { useSettings } from './state/stores';
import { fixtureOverview, mockApi, renderApp, seedCatalog } from './test-utils';

beforeEach(() => { localStorage.clear(); resetAllStores(); seedCatalog(); });

test('shell shows the five tabs in order', () => {
  render(<MemoryRouter initialEntries={['/explore']}><App /></MemoryRouter>);
  const labels = within(screen.getByRole('navigation')).getAllByRole('link').map((a) => a.textContent);
  expect(labels).toEqual(['Home', 'Explore', 'Order', 'Tour', 'Saved']);
  expect(screen.getByRole('link', { name: 'Explore' })).toHaveAttribute('aria-current', 'page');
});

test('card screens have no bottom bar', () => {
  render(<MemoryRouter initialEntries={['/order/card']}><App /></MemoryRouter>);
  expect(screen.queryByRole('navigation')).toBeNull();
});

describe('where the bottom bar shows and which tab is current (doc 03 §2)', () => {
  beforeEach(() => { useSettings.getState().setOnboarded(true); });

  const current = () => within(screen.getByRole('navigation', { name: 'Main' })).queryAllByRole('link')
    .filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent);

  test.each([
    ['/', ['Home']],
    ['/explore', ['Explore']],
    ['/order', ['Order']],
    ['/tour', ['Tour']],
    ['/saved', ['Saved']],
    ['/stall/s01', ['Explore']],
    ['/dish/pho-bo', ['Explore']],
    ['/guide', []],
    ['/settings', []],
    ['/welcome', []],
    ['/nowhere', []],
  ])('%s shows the bar, current tab %j', (path, tabs) => {
    renderApp(path);
    expect(current()).toEqual(tabs);
  });

  test('a tour request shows the bar with Tour current', () => {
    const b: BookingRequest = { id: 'b1', date: '2026-11-28', slot: '09:30', groupSize: 2, contactName: 'Ann', contact: 'ann@example.com', dietNote: '', status: 'pending', createdAt: '2026-11-23T01:00:00.000Z' };
    useBookingCache.getState().put(b);
    renderApp(`/tour/requests/${b.id}`);
    expect(current()).toEqual(['Tour']);
  });

  test.each(['/order/card', '/diet-card/pho-bo', '/admin', '/admin/corrections', '/admin/bookings'])(
    '%s has no bottom bar', (path) => {
      renderApp(path);
      expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
    });

  test.each([
    ['/explore/', ['Explore']],
    ['/Explore', ['Explore']],
    ['/stall/s01/', ['Explore']],
    ['/Order', ['Order']],
  ])('%s is matched like its canonical path, current tab %j', (path, tabs) => {
    renderApp(path);
    expect(current()).toEqual(tabs);
  });

  test.each(['/ORDER/CARD', '/order/card/', '/Admin', '/admin/', '/Diet-Card/pho-bo'])(
    '%s has no bottom bar however it is spelled', (path) => {
      renderApp(path);
      expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
    });

  test.each(['/welcome/', '/WELCOME'])('first-launch %s has no bottom bar', (path) => {
    useSettings.getState().setOnboarded(false);
    renderApp(path);
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });

  test('first-launch Safety Profile has no bottom bar', () => {
    useSettings.getState().setOnboarded(false);
    renderApp('/welcome');
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });
});

describe('without a catalog snapshot', () => {
  beforeEach(() => { resetAllStores(); useSettings.getState().setOnboarded(true); });

  test.each(['/', '/explore', '/stall/s01', '/settings'])('%s shows the first-load screen', (path) => {
    renderApp(path);
    expect(screen.getByText('Loading the stalls…')).toBeInTheDocument();
  });

  test.each(['/admin', '/admin/corrections'])('%s does not wait for it', async (path) => {
    mockApi('GET /api/admin/overview', 200, fixtureOverview());
    renderApp(path);
    expect(screen.queryByText('Loading the stalls…')).toBeNull();
    expect(await screen.findByRole('navigation', { name: 'Hội' })).toBeInTheDocument();
  });
});

describe('appearance', () => {
  test('dark appearance puts the dark class on the root', () => {
    useSettings.setState({ onboarded: true, appearance: 'dark', sunMode: false });
    renderApp('/');
    expect(document.documentElement).toHaveClass('dark');
  });

  test('sun mode wins over dark appearance', () => {
    useSettings.setState({ onboarded: true, appearance: 'dark', sunMode: true });
    renderApp('/');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.dataset.sun).toBe('true');
  });

  test('light appearance has no dark class', () => {
    useSettings.setState({ onboarded: true, appearance: 'light', sunMode: false });
    renderApp('/');
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
