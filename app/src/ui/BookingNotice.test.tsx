import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import type { BookingRequest } from '../domain/types';
import { useBookingTold } from '../state/bookingNotices';
import { resetAllStores } from '../state/reset';
import { useMyBookings, useSettings } from '../state/stores';
import { mockApi, renderApp, seedCatalog } from '../test-utils';

const answered = (status: BookingRequest['status']): BookingRequest => ({
  id: 'b1', date: '2026-11-28', slot: '08:30', groupSize: 2, contactName: 'Sarah', contact: 's@x.vn', dietNote: '',
  status, createdAt: '2026-11-23T01:00:00.000Z',
});

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  useMyBookings.getState().add('b1');
});

test('an answered tour request is announced on any screen, once', async () => {
  mockApi('GET /api/bookings/b1', 200, answered('confirmed'));
  renderApp('/explore');
  expect(await screen.findByText('Your walking tour on 28 Nov 2026 is confirmed.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'See the request' })).toHaveAttribute('href', '/tour/requests/b1');
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByText('Your walking tour on 28 Nov 2026 is confirmed.')).toBeNull();
  expect(useBookingTold.getState().told).toEqual({ b1: 'confirmed' });
});

test('a request still waiting says nothing', async () => {
  mockApi('GET /api/bookings/b1', 200, answered('pending'));
  renderApp('/');
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByRole('link', { name: 'See the request' })).toBeNull();
});

test('a declined request is announced too', async () => {
  mockApi('GET /api/bookings/b1', 200, answered('declined'));
  renderApp('/saved');
  expect(await screen.findByText('The association cannot take your group on 28 Nov 2026.')).toBeInTheDocument();
});
