import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { BookingRequest } from '../../domain/types';
import { useMyBookings, useSettings } from '../../state/stores';
import { useTourDraft } from '../../state/useTourDraft';
import { resetAllStores } from '../../state/reset';
import { lastBody, mockApi, renderApp, seedCatalog, setOnline } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
});
afterEach(() => { vi.useRealTimers(); });

const booking = (over: Partial<BookingRequest> = {}): BookingRequest => ({
  id: 'b1', date: '2026-11-28', slot: '09:30', groupSize: 4, contactName: 'Linh', contact: 'l@x.vn', dietNote: '',
  status: 'pending', createdAt: '2026-11-23T01:00:00.000Z', ...over,
});
const notFound = { error: { code: 'not_found', message: 'Not found' } };

/** Fills the form. No delay between keystrokes: user-event otherwise waits on a timer after each one; the timer queue made this long form slow enough to time out in a loaded full run. */
async function fillForm() {
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText('Date'), '2026-11-28');
  await user.click(screen.getByRole('radio', { name: '08:30' }));
  for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'Increase group size' })); // starts at 2
  await user.type(screen.getByLabelText('Contact name'), 'Linh');
  await user.type(screen.getByLabelText('Phone or email'), '0901234567');
}

test('S8: a sent request is added to My requests and opens its page showing Pending', async () => {
  const sent = booking({ slot: '08:30', groupSize: 6, contact: '0901234567' });
  mockApi('POST /api/bookings', 201, sent);
  mockApi('GET /api/bookings/b1', 200, sent);
  renderApp('/tour');
  await fillForm();
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(lastBody('POST /api/bookings')).toEqual({ date: '2026-11-28', slot: '08:30', groupSize: 6, contactName: 'Linh', contact: '0901234567', dietNote: '' });
  // Wait for the request's own page. The Tour page lists the new request ("Pending") for a moment before the
  // navigation, which React Router runs as a transition, replaces it; a bare findByText('Pending') could grab that chip.
  const summary = (await screen.findByRole('heading', { name: 'Your request' })).closest('section')!;
  expect(within(summary).getByText('Pending')).toBeInTheDocument();
  expect(screen.getByText('The association will confirm by phone or email.')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'My requests' })).toBeNull();
  expect(useMyBookings.getState().ids).toEqual(['b1']);
  expect(useTourDraft.getState().draft.contactName).toBe('');
});

test('errors appear next to the fields and nothing is sent', async () => {
  const fetchMock = mockApi('POST /api/bookings', 201, booking());
  renderApp('/tour');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(screen.getByText('Choose a date from tomorrow up to 60 days ahead.')).toBeInTheDocument();
  expect(screen.getByText('Enter a phone number or email.')).toBeInTheDocument();
  expect(screen.getByLabelText('Date')).toHaveAttribute('aria-invalid', 'true');
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(0);
  expect(useMyBookings.getState().ids).toEqual([]);
});

test('offline, Send request is disabled, the connection line shows and the draft survives leaving the page', async () => {
  mockApi('POST /api/bookings', 201, booking());
  const first = renderApp('/tour');
  await fillForm();
  act(() => { setOnline(false); });
  expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
  expect(screen.getByText('This needs a connection. What you typed is kept.')).toBeInTheDocument();
  first.unmount();
  renderApp('/tour');
  expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
  expect(screen.getByLabelText('Date')).toHaveValue('2026-11-28');
});

test('a 429 shows the too-many line and keeps the draft', async () => {
  mockApi('POST /api/bookings', 429, { error: { code: 'too_many_pending', message: 'Too many' } });
  renderApp('/tour');
  await fillForm();
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests from this phone. Try again in an hour.');
  expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
  expect(useMyBookings.getState().ids).toEqual([]);
});

test('any other failure says it could not send and keeps the draft', async () => {
  mockApi('POST /api/bookings', 400, { error: { code: 'invalid', message: 'err.date' } });
  renderApp('/tour');
  await fillForm();
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send. Try again.');
  expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
});

test('My requests reads each state from the server: a confirmed request shows Confirmed', async () => {
  useMyBookings.setState({ ids: ['b1', 'b2'] });
  mockApi('GET /api/bookings/b1', 200, booking({ status: 'confirmed' }));
  mockApi('GET /api/bookings/b2', 200, booking({ id: 'b2', status: 'pending', createdAt: '2026-11-23T02:00:00.000Z' }));
  renderApp('/tour');
  const heading = await screen.findByRole('heading', { name: 'My requests' });
  const list = heading.closest('section')!;
  await within(list).findByText('Confirmed');
  expect(within(list).getByText('Pending')).toBeInTheDocument();
  expect(within(list).getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/tour/requests/b2', '/tour/requests/b1']);
});

test('a request the server no longer knows is removed from My requests', async () => {
  useMyBookings.setState({ ids: ['b1', 'gone'] });
  mockApi('GET /api/bookings/b1', 200, booking());
  mockApi('GET /api/bookings/gone', 404, notFound);
  renderApp('/tour');
  await waitFor(() => { expect(useMyBookings.getState().ids).toEqual(['b1']); });
});

test('a request that cannot be read right now is kept', async () => {
  useMyBookings.setState({ ids: ['b1'] });
  const fetchMock = mockApi('GET /api/bookings/b1', 500, { error: { code: 'internal', message: 'Internal error' } });
  renderApp('/tour');
  await waitFor(() => { expect(fetchMock).toHaveBeenCalledWith('/api/bookings/b1', expect.anything()); });
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  expect(useMyBookings.getState().ids).toEqual(['b1']);
});

test('the request page follows the association decision, and checks again every 10 seconds', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  useMyBookings.setState({ ids: ['b1'] });
  mockApi('GET /api/bookings/b1', 200, booking());
  renderApp('/tour/requests/b1');
  expect(await screen.findByText('Pending')).toBeInTheDocument();
  mockApi('GET /api/bookings/b1', 200, booking({ status: 'declined' }));
  await act(async () => { await vi.advanceTimersByTimeAsync(10_500); });
  expect(await screen.findByText('Declined')).toBeInTheDocument();
});

test('an unknown request page shows Not found and forgets the id', async () => {
  useMyBookings.setState({ ids: ['gone'] });
  mockApi('GET /api/bookings/gone', 404, notFound);
  renderApp('/tour/requests/gone');
  expect(await screen.findByRole('heading', { name: 'Not found' })).toBeInTheDocument();
  expect(useMyBookings.getState().ids).toEqual([]);
});

test('the request page shows the contact the visitor entered, and the diet note when there is one', async () => {
  mockApi('GET /api/bookings/b1', 200, booking({ contact: '0901234567', dietNote: 'Two vegetarians' }));
  mockApi('GET /api/bookings/b2', 200, booking({ id: 'b2', contact: 'ann@example.com', contactName: 'Ann', groupSize: 2 }));
  const first = renderApp('/tour/requests/b1');
  const contact = (await screen.findByText('Contact')).closest('div')!;
  expect(within(contact).getByText('0901234567')).toBeInTheDocument();
  expect(within(screen.getByText('Diet notes').closest('div')!).getByText('Two vegetarians')).toBeInTheDocument();
  first.unmount();
  renderApp('/tour/requests/b2');
  expect(await screen.findByText('ann@example.com')).toBeInTheDocument();
  expect(screen.queryByText('Diet notes')).toBeNull();
});

test('guide lists the five stall steps in order', () => {
  renderApp('/guide');
  const steps = within(screen.getByRole('list', { name: 'At the stall' })).getAllByRole('listitem');
  expect(steps).toHaveLength(5);
  expect(steps[0]).toHaveTextContent('Find a free stool and sit down');
  expect(steps[2]).toHaveTextContent('Taste first');
});

test('F13: one person is "1 person", not "1 people"', async () => {
  mockApi('GET /api/bookings/b1', 200, booking({ groupSize: 1 }));
  renderApp('/tour/requests/b1');
  expect(await screen.findByText('1 person')).toBeInTheDocument();
});

test('C8: the Start time group is marked invalid after a failed send, and the contact field has no email autofill', async () => {
  renderApp('/tour');
  const group = screen.getByRole('radiogroup', { name: 'Start time' });
  expect(group).not.toHaveAttribute('aria-invalid');
  expect(screen.getByLabelText('Phone or email')).not.toHaveAttribute('autocomplete', 'email');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(group).toHaveAttribute('aria-invalid', 'true');
});
