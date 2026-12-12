import { buildDashboard } from './dashboard';
import type { StatusUpdate } from './types';

const NOW = new Date('2026-12-08T03:00:00Z'); // 10:00 on Tuesday 8 December in Vietnam
const upd = (stallId: string, status: StatusUpdate['status'], at: string): StatusUpdate => ({ stallId, status, at, source: 'vendor' });
const stall = (id: string, listed = true) => ({ id, listed });

test('the dashboard counts confirmed open, unconfirmed and closed stalls, and lists freshness oldest first', () => {
  const d = buildDashboard({
    now: NOW,
    stalls: [stall('a'), stall('b'), stall('c'), stall('d'), stall('e'), stall('f'), stall('u', false)],
    updates: [
      upd('a', 'open', '2026-12-08T02:00:00Z'),      // an hour ago
      upd('b', 'open', '2026-12-07T23:00:00Z'),      // 06:00 today in Vietnam, but four hours ago
      upd('c', 'sold_out', '2026-12-08T01:00:00Z'),
      upd('e', 'open', '2026-12-07T16:00:00Z'),      // 23:00 yesterday in Vietnam
      upd('f', 'closed', '2026-12-07T16:00:00Z'),    // yesterday: no longer counts as closed
      upd('u', 'open', '2026-12-08T02:30:00Z'),      // not listed
    ],
    cardViewRows: [{ day: '2026-12-05', count: 6 }, { day: '2026-12-08', count: 1 }],
  });
  expect(d.confirmedOpen).toBe(1);
  expect(d.unconfirmed).toBe(3);
  expect(d.closed).toBe(1);
  expect(d.cardViews).toEqual({ total: 7, byDay: [{ day: '2026-12-05', count: 6 }, { day: '2026-12-08', count: 1 }] });
  expect(d.freshness).toEqual([
    { stallId: 'd', status: 'unconfirmed', at: null },
    { stallId: 'e', status: 'unconfirmed', at: '2026-12-07T16:00:00Z' },
    { stallId: 'f', status: 'unconfirmed', at: '2026-12-07T16:00:00Z' },
    { stallId: 'b', status: 'open', at: '2026-12-07T23:00:00Z' },
    { stallId: 'c', status: 'sold_out', at: '2026-12-08T01:00:00Z' },
    { stallId: 'a', status: 'open', at: '2026-12-08T02:00:00Z' },
  ]);
});
test('a stall with no update at all is unconfirmed with no time, and comes first', () => {
  const d = buildDashboard({ now: NOW, stalls: [stall('a'), stall('b')], updates: [upd('a', 'open', '2026-12-08T02:00:00Z')], cardViewRows: [] });
  expect(d.freshness[0]).toEqual({ stallId: 'b', status: 'unconfirmed', at: null });
  expect(d.unconfirmed).toBe(1);
  expect(d.cardViews).toEqual({ total: 0, byDay: [] });
});
test('an open update exactly three hours old counts as confirmed open, one second older does not', () => {
  const edge = buildDashboard({ now: NOW, stalls: [stall('a')], updates: [upd('a', 'open', '2026-12-08T00:00:00Z')], cardViewRows: [] });
  const past = buildDashboard({ now: NOW, stalls: [stall('a')], updates: [upd('a', 'open', '2026-12-07T23:59:59Z')], cardViewRows: [] });
  expect(edge.confirmedOpen).toBe(1);
  expect(past.confirmedOpen).toBe(0);
});
test('a sold-out update from today does not count as unconfirmed', () => {
  const d = buildDashboard({ now: NOW, stalls: [stall('a')], updates: [upd('a', 'closed', '2026-12-08T01:00:00Z')], cardViewRows: [] });
  expect(d).toMatchObject({ confirmedOpen: 0, unconfirmed: 0, closed: 1 });
});

test('a stall with few portions left is still selling: confirmed open, not closed', () => {
  const d = buildDashboard({ now: NOW, stalls: [stall('a')], updates: [upd('a', 'few_left', '2026-12-08T02:00:00Z')], cardViewRows: [] });
  expect(d.confirmedOpen).toBe(1);
  expect(d.closed).toBe(0);
});
