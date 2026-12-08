import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { BookingRequest } from '../../domain/types';
import { DEMO } from '../../demo/places';
import { useCatalog } from '../../state/catalog';
import { useMyBookings, useProfile, useSettings } from '../../state/stores';
import { useTourDraft } from '../../state/useTourDraft';
import { resetAllStores } from '../../state/reset';
import { fixtureSnapshot, lastBody, mockApi, renderApp, seedCatalog, setOnline } from '../../test-utils';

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

test('F13: one person is "1 person", not "1 people"', async () => {
  mockApi('GET /api/bookings/b1', 200, booking({ groupSize: 1 }));
  renderApp('/tour/requests/b1');
  expect(await screen.findByText('1 person')).toBeInTheDocument();
});

const NOW = '2026-11-23T01:00:00Z'; // Monday 08:00 in Vietnam: the next tour days are Thu 26, Sat 28, Sun 29 and Tue 1 December
/** The demo places with their tour, as the server sends them. */
function seedDemoTour() {
  useCatalog.getState().applySnapshot({ ...fixtureSnapshot({ serverNow: NOW, demoNow: NOW }, DEMO), tour: DEMO.tour }, '"v1"', Date.now());
}

/** The contact part of the form. No delay between keystrokes: user-event otherwise waits on a timer after each one. */
async function fillContact() {
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText('Contact name'), 'Linh');
  await user.type(screen.getByLabelText('Phone or email'), '0901234567');
  return user;
}
const SEND = { name: /^Send request/ };

describe('the tour page (Figma: Tour)', () => {
  test('the hero names the tour, who leads it and what kind of outing it is', () => {
    renderApp('/tour');
    expect(screen.getByRole('heading', { level: 1, name: 'Eat the Old Quarter at dawn' })).toBeInTheDocument();
    expect(screen.getByText('WALKING TOUR \u00b7 WITH A LOCAL')).toBeInTheDocument();
    expect(screen.getByText('Led by Ms. Hoa from the ward food association')).toBeInTheDocument();
  });
  test('the stats card gives the hours, the start, the stalls and the group size from the tour', () => {
    seedDemoTour();
    renderApp('/tour');
    for (const text of ['3 hours', '06:30 start', '4 stalls', 'all family-run', '2\u20138', 'people']) expect(screen.getByText(text)).toBeInTheDocument();
  });
  test('the route lists the stops in order with their notes, and is left out when the tour has none', () => {
    seedDemoTour();
    const first = renderApp('/tour');
    const route = screen.getByRole('region', { name: 'The route' });
    expect(within(route).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '1B\u00e1nh M\u00ec Bami BreadBaguette sandwiches to start',
      '2B\u00e1nh Cu\u1ed1n Thanh V\u00e2nSteamed rice rolls',
      '3B\u00fan Ri\u00eau H\u00e0ng B\u1ea1cCrab noodle soup',
      '4Ch\u00e8 H\u01b0\u01a1ng H\u1ea3iSweet soup to finish',
    ]);
    first.unmount();
    seedCatalog({ demoNow: NOW });
    renderApp('/tour');
    expect(screen.queryByRole('region', { name: 'The route' })).toBeNull();
    expect(screen.queryByText(/stalls$/)).toBeNull();
  });
  test('four date chips come from the tour days, the first is chosen, and another can be chosen', async () => {
    renderApp('/tour');
    const group = screen.getByRole('radiogroup', { name: 'Request a date' });
    const chips = within(group).getAllByRole('radio');
    expect(chips.map((c) => c.getAttribute('aria-label'))).toEqual(['Thu 26', 'Sat 28', 'Sun 29', 'Tue 1']);
    expect(chips[0]).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(chips[2]!);
    expect(chips[2]).toHaveAttribute('aria-checked', 'true');
    expect(chips[0]).toHaveAttribute('aria-checked', 'false');
  });
  test('people start at the tour minimum and stop at its limits', async () => {
    renderApp('/tour');
    const less = screen.getByRole('button', { name: 'Decrease group size' });
    const more = screen.getByRole('button', { name: 'Increase group size' });
    expect(less).toBeDisabled();
    for (let i = 0; i < 10; i++) if (!more.hasAttribute('disabled')) await userEvent.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByText('8')).toBeInTheDocument();
  });
  test('the button shows the price, and the small print says nothing is paid now', () => {
    renderApp('/tour');
    expect(screen.getByRole('button', SEND)).toHaveTextContent('Send request \u00b7 900k');
    expect(screen.getByText('No payment now. Ms. Hoa replies within a day. Your diet profile goes with the request.')).toBeInTheDocument();
  });
  test('S8: a sent request goes at the tour time with the diet profile, is added to My requests and opens its page', async () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat', 'fish_sauce'], allergies: ['peanut'] });
    const sent = booking({ date: '2026-11-26', slot: '06:30', groupSize: 2, contact: '0901234567' });
    mockApi('POST /api/bookings', 201, sent);
    mockApi('GET /api/bookings/b1', 200, sent);
    renderApp('/tour');
    await fillContact();
    await userEvent.click(screen.getByRole('button', SEND));
    expect(lastBody('POST /api/bookings')).toEqual({
      date: '2026-11-26', slot: '06:30', groupSize: 2, contactName: 'Linh', contact: '0901234567',
      dietNote: 'Allergic to: peanuts. Vegetarian. Avoids: meat, fish sauce.',
    });
    const summary = (await screen.findByRole('heading', { name: 'Your request' })).closest('section')!;
    expect(within(summary).getByText('Pending')).toBeInTheDocument();
    expect(useMyBookings.getState().ids).toEqual(['b1']);
    expect(useTourDraft.getState().draft.contactName).toBe('');
  });
  test('what the visitor adds about the diet goes after the profile', async () => {
    mockApi('POST /api/bookings', 201, booking());
    renderApp('/tour');
    const user = await fillContact();
    await user.type(screen.getByLabelText(/Anything about food/), 'No coriander');
    await user.click(screen.getByRole('button', SEND));
    expect((lastBody('POST /api/bookings') as { dietNote: string }).dietNote).toBe('No coriander');
  });
  test('errors appear next to the fields and nothing is sent', async () => {
    const fetchMock = mockApi('POST /api/bookings', 201, booking());
    renderApp('/tour');
    await userEvent.click(screen.getByRole('button', SEND));
    expect(screen.getByText('Tell us who to ask for.')).toBeInTheDocument();
    expect(screen.getByText('Enter a phone number or email.')).toBeInTheDocument();
    expect(screen.getByLabelText('Contact name')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(0);
    expect(useMyBookings.getState().ids).toEqual([]);
  });
  test('offline, the button is disabled, the connection line shows and the draft survives leaving the page', async () => {
    mockApi('POST /api/bookings', 201, booking());
    const first = renderApp('/tour');
    await fillContact();
    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Request a date' })).getAllByRole('radio')[1]!);
    act(() => { setOnline(false); });
    expect(screen.getByRole('button', SEND)).toBeDisabled();
    expect(screen.getByText('This needs a connection. What you typed is kept.')).toBeInTheDocument();
    first.unmount();
    renderApp('/tour');
    expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
    expect(within(screen.getByRole('radiogroup', { name: 'Request a date' })).getAllByRole('radio')[1]).toHaveAttribute('aria-checked', 'true');
  });
  test('a 429 shows the too-many line and keeps the draft', async () => {
    mockApi('POST /api/bookings', 429, { error: { code: 'too_many_pending', message: 'Too many' } });
    renderApp('/tour');
    await fillContact();
    await userEvent.click(screen.getByRole('button', SEND));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests from this phone. Try again in an hour.');
    expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
    expect(useMyBookings.getState().ids).toEqual([]);
  });
  test('any other failure says it could not send and keeps the draft', async () => {
    mockApi('POST /api/bookings', 400, { error: { code: 'invalid', message: 'err.date' } });
    renderApp('/tour');
    await fillContact();
    await userEvent.click(screen.getByRole('button', SEND));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not send. Try again.');
    expect(screen.getByLabelText('Contact name')).toHaveValue('Linh');
  });
  test('the contact field has no email autofill', () => {
    renderApp('/tour');
    expect(screen.getByLabelText('Phone or email')).not.toHaveAttribute('autocomplete', 'email');
  });
});

test('the allergy leads the diet note, so a long list of foods to avoid never pushes it out of sight', async () => {
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat', 'fish', 'shellfish', 'bone_broth', 'fish_sauce'], allergies: ['peanut'] });
  mockApi('POST /api/bookings', 201, booking());
  renderApp('/tour');
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText('Contact name'), 'Linh');
  await user.type(screen.getByLabelText('Phone or email'), '0901234567');
  await user.click(screen.getByRole('button', { name: /^Send request/ }));
  expect((lastBody('POST /api/bookings') as { dietNote: string }).dietNote.startsWith('Allergic to: peanuts.')).toBe(true);
});

describe('the tour request form guards', () => {
  test('a saved date that is no longer offered falls back to the first day, which is shown as chosen', () => {
    useTourDraft.getState().patch({ date: '2020-01-01' });
    renderApp('/tour');
    const chips = within(screen.getByRole('radiogroup', { name: 'Request a date' })).getAllByRole('radio');
    expect(chips.filter((c) => c.getAttribute('aria-checked') === 'true')).toHaveLength(1);
    expect(chips[0]).toHaveAttribute('aria-checked', 'true');
  });
  test('the food note stops where the server would refuse it, counting the profile note that goes with it', () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat'], allergies: ['peanut'] });
    renderApp('/tour');
    const max = Number(screen.getByLabelText(/^Anything about food/).getAttribute('maxlength'));
    expect(max).toBeGreaterThan(900);
    expect(max).toBeLessThan(1000 - 'Allergic to: peanuts. Vegetarian. Avoids: meat.'.length + 1);
  });
});
