import { beforeEach, expect, test } from 'vitest';
import { OUTBOX_MAX } from '../domain/outbox';
import { mockApi } from '../test-utils';
import { flushOutbox, useOutbox } from './outbox';
import { resetAllStores } from './reset';
import { useMyBookings } from './stores';

const report = { kind: 'correction' as const, input: { stallId: 's01', text: 'Closed on Mondays' } };
const tour = { kind: 'booking' as const, input: { date: '2026-11-28', slot: '08:30', groupSize: 2, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' } };

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('a saved item is kept on the phone across a reload', () => {
  useOutbox.getState().add(report);
  expect(JSON.parse(localStorage.getItem('streetbite.v1.outbox') ?? '[]')).toHaveLength(1);
});

test('with no connection everything waits, in order', async () => {
  mockApi('GET /api/none', 200, {}); // every other route fails like a dead network
  useOutbox.getState().add(report);
  useOutbox.getState().add(tour);
  await flushOutbox();
  expect(useOutbox.getState().items.map((x) => [x.kind, x.stopped])).toEqual([['correction', undefined], ['booking', undefined]]);
});

test('a sent request joins this phone\'s requests; a refused one stops with its reason and the rest still go', async () => {
  mockApi('POST /api/corrections', 400, { error: { code: 'invalid', message: 'That stall is not listed.' } });
  mockApi('POST /api/bookings', 201, { id: 'b7', ...tour.input, status: 'pending', createdAt: '2026-11-23T01:00:00.000Z' });
  useOutbox.getState().add(report);
  useOutbox.getState().add(tour);
  await flushOutbox();
  expect(useOutbox.getState().items.map((x) => [x.kind, x.stopped])).toEqual([['correction', 'refused']]);
  expect(useMyBookings.getState().ids).toEqual(['b7']);
  await flushOutbox(); // a stopped item is not sent again
  expect(useOutbox.getState().items).toHaveLength(1);
});

test('no more than OUTBOX_MAX items wait', () => {
  for (let i = 0; i < OUTBOX_MAX; i++) expect(useOutbox.getState().add(report)).toBe(true);
  expect(useOutbox.getState().add(report)).toBe(false);
  expect(useOutbox.getState().items).toHaveLength(OUTBOX_MAX);
});
