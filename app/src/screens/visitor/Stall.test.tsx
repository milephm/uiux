import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { DEMO as DEMO_DATA } from '../../demo/places';
import type { Dataset, Stall } from '../../domain/types';
import { PRESETS } from '../../domain/substances';
import { resetAllStores } from '../../state/reset';
import { useProfile, useSettings } from '../../state/stores';
import { useFilters } from '../../state/useFilters';
import { renderApp, seedCatalog, statusUpdate } from '../../test-utils';

const AT_8 = '2026-11-23T01:00:00Z'; // 08:00 in Vietnam, a Monday: d01 has just opened

/** The demo places with `patch` applied to one stall. */
function demoWith(id: string, patch: Partial<Stall>): Dataset {
  return { ...DEMO_DATA, stalls: DEMO_DATA.stalls.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
}

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useFilters.getState().clear();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: AT_8, data: DEMO_DATA });
});

describe('the stall page (Figma: Stall)', () => {
  test('the cover has a "Since" pill only when the founding year is known, and the typical price with "Cash" for a cash-only stall', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { foundedYear: 1965, cashOnly: true }) });
    renderApp('/stall/d01');
    expect(screen.getByText('Since 1965')).toBeInTheDocument();
    expect(screen.getByText('Cash · Price range: 80,000₫')).toBeInTheDocument();
    expect(screen.queryByText('Stall #1')).toBeNull();
  });
  test('without a founding year or cash-only, the cover shows just the typical price', () => {
    renderApp('/stall/d01');
    expect(screen.queryByText(/^Since /)).toBeNull();
    expect(screen.getByText('Price range: 80,000₫')).toBeInTheDocument();
  });
  test('the title and the line under it: the address, then the kind, and the walk only once the position is known', () => {
    renderApp('/stall/d01');
    expect(screen.getByRole('heading', { level: 1, name: 'Bún Chả Ta' })).toBeInTheDocument();
    expect(screen.getByText('21 Nguyễn Hữu Huân street · Grilled pork with noodles')).toBeInTheDocument();
  });
  test('the status card says "Open now · until", who confirmed and when, and "Wrong?" opens the report sheet', async () => {
    seedCatalog({ demoNow: AT_8, data: DEMO_DATA, updates: [statusUpdate('d01', 'open', '2026-11-23T00:55:00Z')] });
    renderApp('/stall/d01');
    expect(screen.getByText('Open now · until 22:00')).toBeInTheDocument();
    expect(screen.getByText('Owner confirmed at 07:55 today')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Wrong?' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  test('an unconfirmed stall keeps its usual-hours line and has no "confirmed" line', () => {
    renderApp('/stall/d01');
    expect(screen.queryByText(/^Owner confirmed/)).toBeNull();
    expect(screen.getByText('Usually open until 22:00')).toBeInTheDocument();
  });
  test('"Busy hours today" draws a bar per open hour with its level, and names the quietest hour', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { busyProfile: { 11: 2, 12: 3, 13: 3 } }) });
    renderApp('/stall/d01');
    expect(screen.getByText('Busy hours today')).toBeInTheDocument();
    expect(screen.getByText('Quietest 09:00')).toBeInTheDocument();
    const bars = [...document.querySelectorAll('[data-level]')];
    expect(bars).toHaveLength(14); // 08:00 to 22:00
    expect(bars.map((b) => b.getAttribute('data-level')).slice(3, 6)).toEqual(['2', '3', '3']);
  });
  test('a stall with no busy data shows no chart and no empty frame', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { busyHours: [], busyProfile: undefined }) });
    renderApp('/stall/d01');
    expect(screen.queryByText('Busy hours today')).toBeNull();
    expect(document.querySelectorAll('[data-level]')).toHaveLength(0);
  });
  test('the menu says when prices were checked (day and month), and leaves it out when only a year is known', () => {
    renderApp('/stall/d04');
    expect(screen.getByText('Prices checked 24 Nov')).toBeInTheDocument();
  });
  test('a stall whose prices are known only by year has no "Prices checked" line', () => {
    renderApp('/stall/d01');
    expect(screen.queryByText(/^Prices checked/)).toBeNull();
  });
  test('a menu row has the description, the price and the fit with its reason', () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/stall/d04');
    const row = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/dish/d04-bun-cha')!;
    expect(within(row).getByText(/^[\d,]+₫$/)).toBeInTheDocument();
    expect(within(row).getByText(/Not for you/)).toBeInTheDocument();
  });
  test('the closing note asks before filming, with the owner’s name when it is set', () => {
    const { unmount } = renderApp('/stall/d01');
    expect(screen.getByText('Ask before filming. The owner is happy with photos of the food, not of their face.')).toBeInTheDocument();
    unmount();
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { ownerName: 'Kim' }) });
    renderApp('/stall/d01');
    expect(screen.getByText('Ask before filming. Kim is happy with photos of the food, not of their face.')).toBeInTheDocument();
  });
  test('there is no tab bar of page sections, and Directions is with the map', () => {
    renderApp('/stall/d01');
    expect(screen.queryByRole('navigation', { name: 'On this page' })).toBeNull();
    const where = screen.getByRole('region', { name: 'Where to find it' });
    expect(within(where).getByRole('link', { name: 'Directions' })).toBeInTheDocument();
  });
});

describe('review fixes on the stall page', () => {
  test('a stall that sells out does not promise a closing time', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { pattern: { opens: '08:00', usuallyEndsBy: '11:30', untilSoldOut: true } }), updates: [statusUpdate('d01', 'open', '2026-11-23T00:55:00Z')] });
    renderApp('/stall/d01');
    expect(screen.getByText('Open now \u00b7 until sold out')).toBeInTheDocument();
    expect(screen.queryByText('Open now \u00b7 until 11:30')).toBeNull();
  });
  test('"Quietest" counts from the hour it is now, not from when the stall opened', () => {
    seedCatalog({ demoNow: '2026-11-23T05:00:00Z', data: demoWith('d01', { busyProfile: { 12: 3, 13: 3, 14: 2 } }) }); // 12:00
    renderApp('/stall/d01');
    expect(screen.getByText('Quietest 15:00')).toBeInTheDocument();
    expect(screen.queryByText('Quietest 08:00')).toBeNull();
  });
  test('the chart has no quietest hour once none is left today', () => {
    seedCatalog({ demoNow: '2026-11-23T14:30:00Z', data: demoWith('d01', { busyProfile: { 12: 3 } }) }); // 21:30, open to 22:00
    renderApp('/stall/d01');
    expect(screen.getByText('Busy hours today')).toBeInTheDocument();
    expect(screen.queryByText(/^Quietest/)).toBeNull();
  });
  test('a screen reader is told the busiest hours, since the bars are only a picture', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith('d01', { busyProfile: { 11: 2, 12: 3, 13: 3, 18: 3 } }) });
    renderApp('/stall/d01');
    expect(screen.getByText('Busiest: 12:00\u201314:00, 18:00\u201319:00')).toBeInTheDocument();
    expect(document.querySelector('ol[data-level-list]')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('who confirmed the status', () => {
  test('a status the association set says so, not "Owner confirmed"', () => {
    seedCatalog({ demoNow: AT_8, data: DEMO_DATA, updates: [{ ...statusUpdate('d01', 'open', '2026-11-23T00:55:00Z'), source: 'association' }] });
    renderApp('/stall/d01');
    expect(screen.getByText('Association confirmed at 07:55 today')).toBeInTheDocument();
    expect(screen.queryByText(/^Owner confirmed/)).toBeNull();
  });
});
