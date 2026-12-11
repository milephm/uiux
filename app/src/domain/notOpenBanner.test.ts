import { fixtureStall as stallById } from '../fixtures/lookup';
import { notOpenBanner } from './notOpenBanner';
import { displayStatus } from './status';
import type { StatusUpdate } from './types';

const s01 = stallById('s01')!; // opens 05:00, usually ends by 11:30
const at = (iso: string) => new Date(iso); // Vietnam is UTC+7
const upd = (status: StatusUpdate['status'], iso: string): StatusUpdate => ({ stallId: 's01', status, at: iso, source: 'vendor' });
const banner = (now: Date, latest?: StatusUpdate) => notOpenBanner(s01, displayStatus(s01, latest, now), now);

test('sold out: says so with the time the stall reported it', () => {
  expect(banner(at('2026-11-23T03:00:00Z'), upd('sold_out', '2026-11-23T02:15:00Z')))
    .toEqual({ title: 'stall.banner.soldOut.title', body: 'stall.banner.reported', t: '09:15' });
});

test('closed today: says so with the time the stall reported it', () => {
  expect(banner(at('2026-11-23T03:00:00Z'), upd('closed', '2026-11-23T01:00:00Z')))
    .toEqual({ title: 'stall.banner.closed.title', body: 'stall.banner.reported', t: '08:00' });
});

test('may be sold out: past the usual end time, never a promise', () => {
  expect(banner(at('2026-11-23T06:00:00Z'), upd('open', '2026-11-22T22:30:00Z')))
    .toEqual({ title: 'stall.banner.maySoldOut.title', body: 'stall.banner.maySoldOut.body' });
});

test('usually closed before the usual opening time: not open yet, with the usual time', () => {
  expect(banner(at('2026-11-22T20:00:00Z'))).toEqual({ title: 'stall.banner.notYet.title', body: 'stall.banner.notYet.body', opens: '05:00' });
});

test('usually closed at any other hour: not open now', () => {
  expect(banner(at('2026-11-23T09:00:00Z'))).toEqual({ title: 'stall.banner.notNow.title', body: 'stall.banner.notNow.body' });
});

test('no banner when the stall is open or usually open', () => {
  expect(banner(at('2026-11-23T01:00:00Z'), upd('open', '2026-11-23T00:00:00Z'))).toBeNull();
  expect(banner(at('2026-11-23T01:00:00Z'))).toBeNull();
});

test('few left: tells visitors the last portions are kept for regulars, with the time (H7)', () => {
  expect(banner(at('2026-11-23T03:00:00Z'), upd('few_left', '2026-11-23T02:15:00Z')))
    .toEqual({ title: 'stall.banner.fewLeft.title', body: 'stall.banner.fewLeft.body', t: '09:15' });
});
