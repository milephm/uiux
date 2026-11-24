import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { useService, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
});

test('S8: book for six', async () => {
  renderApp('/tour');
  await userEvent.type(screen.getByLabelText('Date'), '2026-11-28');
  await userEvent.click(screen.getByRole('radio', { name: '08:30' }));
  for (let i = 0; i < 4; i++) await userEvent.click(screen.getByRole('button', { name: 'Increase group size' })); // starts at 2
  await userEvent.type(screen.getByLabelText('Contact name'), 'Linh');
  await userEvent.type(screen.getByLabelText('Phone or email'), '0901234567');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(useService.getState().bookings).toMatchObject([{ date: '2026-11-28', slot: '08:30', groupSize: 6, status: 'pending' }]);
  expect(screen.getByText('Pending')).toBeInTheDocument();
  expect(screen.getByText('The association will confirm by phone or email.')).toBeInTheDocument();
});

test('errors appear next to the fields and nothing is sent', async () => {
  renderApp('/tour');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(screen.getByText('Choose a date from tomorrow up to 60 days ahead.')).toBeInTheDocument();
  expect(screen.getByText('Enter a phone number or email.')).toBeInTheDocument();
  expect(screen.getByLabelText('Date')).toHaveAttribute('aria-invalid', 'true');
  expect(useService.getState().bookings).toEqual([]);
});

test('the request page follows the association’s decision', () => {
  const b = useService.getState().submitBooking({ date: '2026-11-28', slot: '09:30', groupSize: 4, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' }, new Date('2026-11-23T01:00:00Z'));
  useService.getState().resolveBooking(b.id, 'declined');
  renderApp(`/tour/requests/${b.id}`);
  expect(screen.getByText('Declined')).toBeInTheDocument();
});

test('the request page shows the contact the visitor entered, and the diet note when there is one', () => {
  const at = new Date('2026-11-23T01:00:00Z');
  const withNote = useService.getState().submitBooking({ date: '2026-11-28', slot: '09:30', groupSize: 4, contactName: 'Linh', contact: '0901234567', dietNote: 'Two vegetarians' }, at);
  const first = renderApp(`/tour/requests/${withNote.id}`);
  const contact = screen.getByText('Contact').closest('div')!;
  expect(within(contact).getByText('0901234567')).toBeInTheDocument();
  expect(within(screen.getByText('Diet notes').closest('div')!).getByText('Two vegetarians')).toBeInTheDocument();
  first.unmount();
  const without = useService.getState().submitBooking({ date: '2026-11-28', slot: '09:30', groupSize: 2, contactName: 'Ann', contact: 'ann@example.com', dietNote: '' }, at);
  renderApp(`/tour/requests/${without.id}`);
  expect(screen.getByText('ann@example.com')).toBeInTheDocument();
  expect(screen.queryByText('Diet notes')).toBeNull();
});

test('guide lists the five stall steps in order', () => {
  renderApp('/guide');
  const steps = within(screen.getByRole('list', { name: 'At the stall' })).getAllByRole('listitem');
  expect(steps).toHaveLength(5);
  expect(steps[0]).toHaveTextContent('Find a free stool and sit down');
  expect(steps[2]).toHaveTextContent('Taste first');
});

test('F13: one person is "1 person", not "1 people"', () => {
  const b = useService.getState().submitBooking({ date: '2026-11-28', slot: '09:30', groupSize: 1, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' }, new Date('2026-11-23T01:00:00Z'));
  renderApp(`/tour/requests/${b.id}`);
  expect(screen.getByText('1 person')).toBeInTheDocument();
});

test('C8: the Start time group is marked invalid after a failed send, and the contact field has no email autofill', async () => {
  renderApp('/tour');
  const group = screen.getByRole('radiogroup', { name: 'Start time' });
  expect(group).not.toHaveAttribute('aria-invalid');
  expect(screen.getByLabelText('Phone or email')).not.toHaveAttribute('autocomplete', 'email');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(group).toHaveAttribute('aria-invalid', 'true');
});
