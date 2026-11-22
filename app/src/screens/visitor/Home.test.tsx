import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { PRESETS } from '../../domain/substances';
import { resetAllStores, useProfile, useService, useSettings } from '../../state/stores';
import { useFilters } from '../../state/useFilters';
import { renderApp } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useFilters.getState().clear();
  useSettings.getState().setOnboarded(true);
  useSettings.getState().setDemoNow('2026-11-23T01:00:00Z');
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
});

test('S1: two taps narrow Home to open dishes that fit', async () => {
  renderApp('/');
  expect(screen.getByText('Saved offline · 8 stalls ready without data')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  const dishes = within(screen.getByRole('region', { name: 'Right for now' })).getAllByRole('link');
  expect(dishes.map((a) => a.getAttribute('href'))).toEqual(['/dish/banh-mi-chay', '/dish/xoi-xeo', '/dish/ca-phe-trung']);
});

test('stalls are listed in the fair order of the day', () => {
  renderApp('/');
  const rows = within(screen.getByRole('region', { name: 'Stalls' })).getAllByRole('link');
  expect(rows[0]).toHaveTextContent('Cơm chay Chị Mai'); // 23 Nov 2026 starts at stall 5
  expect(rows).toHaveLength(8);
});

test('no match shows the empty state with a way out', async () => {
  useService.getState().receiveMessage('s02', '3', new Date('2026-11-23T00:00:00Z'));
  useService.getState().receiveMessage('s03', '2', new Date('2026-11-23T00:00:00Z'));
  useService.getState().receiveMessage('s11', '3', new Date('2026-11-23T00:00:00Z'));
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
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("It's breakfast time. What are you craving?");
  expect(screen.getByRole('link', { name: 'Vegetarian' })).toHaveAttribute('href', '/welcome');
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  expect(screen.getByRole('link', { name: 'How to eat at a stall' })).toHaveAttribute('href', '/guide');
  expect(screen.getByRole('link', { name: 'Food-walk tour' })).toHaveAttribute('href', '/tour');
});

test('Explore: search lists dishes; map pins carry the status in words', async () => {
  renderApp('/explore');
  await userEvent.type(screen.getByRole('searchbox'), 'banh mi');
  expect(screen.getAllByRole('link', { name: /Bánh mì/ })).toHaveLength(2);
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(screen.getByRole('button', { name: 'Phở Cô Hồng, Usually open now · not confirmed today' })).toBeInTheDocument();
});

test('Explore: tapping a pin shows its stall row; Home search hands focus to Explore', async () => {
  renderApp('/');
  await userEvent.click(screen.getByRole('searchbox'));
  expect(screen.getByRole('searchbox')).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'List' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  await userEvent.click(screen.getByRole('button', { name: /^Phở Cô Hồng,/ }));
  expect(screen.getByRole('link', { name: /Phở Cô Hồng/ })).toHaveAttribute('href', '/stall/s01');
});

test('Explore: Nearest without location stays on the fair order and says why', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('button', { name: 'Nearest' }));
  expect(screen.getByText('Location is off — showing the fair order.')).toBeInTheDocument();
});
