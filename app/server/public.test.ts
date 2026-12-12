// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Snapshot } from '../src/shared/api';
import { DEFAULT_TOUR } from '../src/domain/tour';
import { app } from './app';
import { setDemoNowStmt } from './clock';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv } from './testing';
import type { BookingRequest } from '../src/domain/types';
import type { ApiErrorBody } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
});
afterEach(async () => {
  await dispose();
});

const GOOD_BOOKING = { date: '2026-11-26', slot: '08:30', groupSize: 4, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' };

async function count(table: string): Promise<number> {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>();
  return row?.n ?? 0;
}
async function errorOf(res: Response): Promise<ApiErrorBody['error']> {
  const body: ApiErrorBody = await res.json();
  return body.error;
}
async function version(): Promise<string | undefined> {
  return (await env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>())?.value;
}

test('a visitor report becomes a pending correction and does not change the snapshot version', async () => {
  const before = await version();
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const res = await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', dishId: 'pho-bo', text: ' Giá nay 55k ', category: 'price' } });
  expect(res.status).toBe(201);
  const { id }: { id: string } = await res.json();
  const row = await env.DB.prepare('SELECT * FROM corrections').first();
  expect(row).toMatchObject({
    id, stall_id: 's01', dish_id: 'pho-bo', text: 'Giá nay 55k', category: 'price', source: 'visitor', status: 'pending',
    created_at: '2026-11-23T03:40:00.000Z',
  });
  expect(await version()).toBe(before);
});

test('a report without a dish or a category is accepted and stores nulls', async () => {
  const res = await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', text: 'Closed today' } });
  expect(res.status).toBe(201);
  expect(await env.DB.prepare('SELECT dish_id, category FROM corrections').first()).toEqual({ dish_id: null, category: null });
});

test('Review Focus 4: bad input is a 400 that writes nothing', async () => {
  await env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'").run();
  const bad = [
    {}, { stallId: 's01', text: '' }, { stallId: 's01', text: '   ' }, { stallId: 's01', text: 'x'.repeat(281) }, { stallId: 'nope', text: 'x' },
    { stallId: 's02', text: 'x' }, // exists but is not listed
    { stallId: 's01', dishId: 'com-chay', text: 'x' }, // a dish of another stall
    { stallId: 's01', dishId: 'nope', text: 'x' }, { stallId: 's01', dishId: 5, text: 'x' },
    { stallId: 's01', text: 'x', category: 'spam' }, { stallId: 's01', text: 'x', category: 5 }, { stallId: 1, text: ['x'] },
    { stallId: 's01', text: null },
  ];
  for (const body of bad) {
    const res = await call(env, 'POST', '/api/corrections', { body });
    expect(res.status, JSON.stringify(body)).toBe(400);
    expect((await errorOf(res)).code).toBe('invalid');
  }
  expect(await count('corrections')).toBe(0);
});

test('Review Focus 4: a body that is not JSON, or not an object, is a 400', async () => {
  const raw = (path: string, body: string) =>
    app.request('http://test.local' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://test.local' }, body }, env);
  for (const body of ['{oops', '', '[]', 'null', '"x"', '5']) {
    for (const path of ['/api/corrections', '/api/bookings']) {
      const res = await raw(path, body);
      expect(res.status, `${path} ${body}`).toBe(400);
      expect((await errorOf(res)).code).toBe('invalid');
    }
  }
  expect(await count('corrections')).toBe(0);
  expect(await count('bookings')).toBe(0);
});

test('Review Focus 4: bad bookings are a 400 with the first error as message and write nothing', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const bad = [
    {}, { ...GOOD_BOOKING, date: '2026-11-23' }, { ...GOOD_BOOKING, date: 'tomorrow' }, { ...GOOD_BOOKING, slot: '10:00' },
    { ...GOOD_BOOKING, groupSize: 13 }, { ...GOOD_BOOKING, groupSize: '4' }, { ...GOOD_BOOKING, contactName: '  ' },
    { ...GOOD_BOOKING, contact: 'nope' }, { ...GOOD_BOOKING, contactName: 5 }, { ...GOOD_BOOKING, dietNote: ['x'] },
    { ...GOOD_BOOKING, dietNote: 'x'.repeat(1001) }, { ...GOOD_BOOKING, contactName: 'x'.repeat(201) },
  ];
  for (const body of bad) {
    const res = await call(env, 'POST', '/api/bookings', { body });
    expect(res.status, JSON.stringify(body)).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('invalid');
    expect(error.message).not.toBe('');
  }
  expect((await errorOf(await call(env, 'POST', '/api/bookings', { body: { ...GOOD_BOOKING, date: '2026-11-23' } }))).message).toBe('err.date');
  expect(await count('bookings')).toBe(0);
  expect(await count('outbox')).toBe(0);
});

test('the 61st public write in an hour from one address is rate limited; another address is not', async () => {
  for (let i = 0; i < 60; i++) await call(env, 'POST', '/api/corrections', { ip: '1.1.1.1', body: { stallId: 's01', text: 'x' } });
  const res = await call(env, 'POST', '/api/corrections', { ip: '1.1.1.1', body: { stallId: 's01', text: 'x' } });
  expect(res.status).toBe(429);
  expect((await errorOf(res)).code).toBe('rate_limited');
  expect(await count('corrections')).toBe(60);
  expect((await call(env, 'POST', '/api/corrections', { ip: '2.2.2.2', body: { stallId: 's01', text: 'x' } })).status).toBe(201);
}, 30_000);

test('the limit is shared between corrections and bookings', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  // Room for every request on the one date, so only the rate limit can refuse.
  await env.DB.prepare("UPDATE settings SET value = ? WHERE key = 'tour'").bind(JSON.stringify({ ...DEFAULT_TOUR, seatsPerDay: 1000 })).run();
  for (let i = 0; i < 30; i++) await call(env, 'POST', '/api/corrections', { ip: '3.3.3.3', body: { stallId: 's01', text: 'x' } });
  for (let i = 0; i < 30; i++) expect((await call(env, 'POST', '/api/bookings', { ip: '3.3.3.3', body: GOOD_BOOKING })).status).toBe(201);
  expect((await call(env, 'POST', '/api/bookings', { ip: '3.3.3.3', body: GOOD_BOOKING })).status).toBe(429);
  expect((await call(env, 'POST', '/api/corrections', { ip: '3.3.3.3', body: { stallId: 's01', text: 'x' } })).status).toBe(429);
}, 30_000);

test('with 200 pending corrections a new one is refused with too_many_pending', async () => {
  const rows = Array.from({ length: 200 }, (_, i) =>
    env.DB.prepare("INSERT INTO corrections (id, stall_id, text, source, status, created_at) VALUES (?, 's01', 'x', 'visitor', 'pending', '2026-11-23T00:00:00.000Z')").bind(`c${String(i)}`));
  await env.DB.batch(rows);
  const res = await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', text: 'one more' } });
  expect(res.status).toBe(429);
  expect((await errorOf(res)).code).toBe('too_many_pending');
  expect(await count('corrections')).toBe(200);
  // a decided one frees a place
  await env.DB.prepare("UPDATE corrections SET status = 'approved' WHERE id = 'c0'").run();
  expect((await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', text: 'one more' } })).status).toBe(201);
});

test('with 200 pending tour requests a new one is refused with too_many_pending', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const rows = Array.from({ length: 200 }, (_, i) =>
    env.DB.prepare("INSERT INTO bookings (id, date, slot, group_size, contact_name, contact, diet_note, status, created_at) VALUES (?, '2026-12-01', '08:30', 2, 'A', 'a@b.vn', '', 'pending', '2026-11-23T00:00:00.000Z')").bind(`b${String(i)}`));
  await env.DB.batch(rows);
  const res = await call(env, 'POST', '/api/bookings', { body: GOOD_BOOKING });
  expect(res.status).toBe(429);
  expect((await errorOf(res)).code).toBe('too_many_pending');
  expect(await count('bookings')).toBe(200);
  expect(await count('outbox')).toBe(0);
});

test('a valid tour request is stored as pending, stamped with the service clock, and announced in the outbox', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const res = await call(env, 'POST', '/api/bookings', { body: { ...GOOD_BOOKING, contactName: ' Alex ' } });
  expect(res.status).toBe(201);
  const b: BookingRequest = await res.json();
  expect(b).toMatchObject({ ...GOOD_BOOKING, status: 'pending', createdAt: '2026-11-23T03:40:00.000Z' });
  expect(b.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(await env.DB.prepare('SELECT text, recipient, channel, created_at FROM outbox').first()).toEqual({
    text: 'Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex', recipient: 'association', channel: 'zalo', created_at: '2026-11-23T03:40:00.000Z',
  });
  expect(await env.DB.prepare('SELECT status, contact_name FROM bookings WHERE id = ?').bind(b.id).first()).toEqual({ status: 'pending', contact_name: 'Alex' });
});

test('a tour date in the past by the service clock is refused', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const res = await call(env, 'POST', '/api/bookings', { body: { ...GOOD_BOOKING, date: '2026-11-22' } });
  expect(res.status).toBe(400);
  expect(await count('bookings')).toBe(0);
  expect(await count('outbox')).toBe(0);
});

test('a booking is readable by its id and by nothing else', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const made: BookingRequest = await (await call(env, 'POST', '/api/bookings', { body: GOOD_BOOKING })).json();
  const res = await call(env, 'GET', `/api/bookings/${made.id}`);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual(made);
  expect((await call(env, 'GET', '/api/bookings/00000000-0000-4000-8000-000000000000')).status).toBe(404);
  expect((await call(env, 'GET', '/api/bookings')).status).toBe(404);
  expect((await call(env, 'GET', '/api/corrections')).status).toBe(404);
});

describe('bookings for the configured tour', () => {
  const TOUR_BOOKING = { date: '2026-12-13', slot: '08:30', groupSize: 2, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' };
  beforeEach(async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-12-08T03:00:00.000Z')]); // a Tuesday
  });

  test('a booking for the tour start time on an allowed date is accepted', async () => {
    const res = await call(env, 'POST', '/api/bookings', { body: TOUR_BOOKING });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ date: '2026-12-13', slot: '08:30', groupSize: 2, status: 'pending' });
  });
  test('the first form\'s rules are gone: 09:30, 06:30 and groups over 8 are refused', async () => {
    for (const body of [{ ...TOUR_BOOKING, slot: '09:30' }, { ...TOUR_BOOKING, slot: '06:30' }, { ...TOUR_BOOKING, groupSize: 12 }]) {
      expect((await call(env, 'POST', '/api/bookings', { body })).status).toBe(400);
    }
    expect(await count('bookings')).toBe(0);
  });
  test('a booking on a Wednesday is rejected with 400', async () => {
    const res = await call(env, 'POST', '/api/bookings', { body: { ...TOUR_BOOKING, date: '2026-12-09' } });
    expect(res.status).toBe(400);
  });
  test('someone alone may book', async () => {
    const res = await call(env, 'POST', '/api/bookings', { body: { ...TOUR_BOOKING, groupSize: 1 } });
    expect(res.status).toBe(201);
  });
  test('a date with no places left is a 409 "full"; the snapshot shows the places taken', async () => {
    expect((await call(env, 'POST', '/api/bookings', { body: { ...TOUR_BOOKING, groupSize: 6 } })).status).toBe(201);
    const full = await call(env, 'POST', '/api/bookings', { body: { ...TOUR_BOOKING, groupSize: 3 } });
    expect(full.status).toBe(409);
    expect(await errorOf(full)).toMatchObject({ code: 'full', message: 'err.full' });
    expect((await call(env, 'POST', '/api/bookings', { body: { ...TOUR_BOOKING, groupSize: 2 } })).status).toBe(201);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.tourTaken).toEqual({ '2026-12-13': 8 });
  });
  test('a stored old booking with slot 09:30 and 12 people still loads', async () => {
    await env.DB.prepare("INSERT INTO bookings (id, date, slot, group_size, contact_name, contact, diet_note, status, created_at) VALUES ('11111111-1111-4111-8111-111111111111', '2026-12-20', '09:30', 12, 'Old', 'old@example.com', '', 'pending', '2026-12-01T00:00:00.000Z')").run();
    const res = await call(env, 'GET', '/api/bookings/11111111-1111-4111-8111-111111111111');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ slot: '09:30', groupSize: 12 });
  });
});
