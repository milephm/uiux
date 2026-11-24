// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin, signInVendor } from './testing';
import type { ApiErrorBody, Snapshot } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;
let admin: string;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  admin = await signInAdmin(env);
});
afterEach(async () => {
  await dispose();
});

async function snapshot(): Promise<Snapshot> {
  return (await call(env, 'GET', '/api/snapshot')).json();
}
async function count(table: string): Promise<number> {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>();
  return row?.n ?? 0;
}
const putClock = (demoNow: unknown, cookie: string | null = admin) =>
  call(env, 'PUT', '/api/admin/demo-clock', { cookie: cookie ?? undefined, body: { demoNow } });
const reset = (body: unknown, cookie: string | null = admin) =>
  call(env, 'POST', '/api/admin/reset', { cookie: cookie ?? undefined, body });

test('setting the demo clock changes serverNow for everyone and bumps the version; null returns to real time', async () => {
  const before = await snapshot();
  expect(before.demoNow).toBeNull();

  const set = await putClock('2026-11-23T08:00:00+07:00');
  expect(set.status).toBe(200);
  expect(await set.json()).toEqual({ demoNow: '2026-11-23T01:00:00.000Z' });
  const during = await snapshot();
  expect(during.demoNow).toBe('2026-11-23T01:00:00.000Z');
  expect(during.serverNow).toBe('2026-11-23T01:00:00.000Z');
  expect(during.version).toBe(before.version + 1);

  const cleared = await putClock(null);
  expect(cleared.status).toBe(200);
  expect(await cleared.json()).toEqual({ demoNow: null });
  const after = await snapshot();
  expect(after.demoNow).toBeNull();
  expect(Math.abs(Date.parse(after.serverNow) - Date.now())).toBeLessThan(60_000);
  expect(after.version).toBe(during.version + 1);
});

test('a demo clock that is not a date is refused', async () => {
  const before = await snapshot();
  for (const bad of ['tomorrow', '', 42, undefined]) {
    const res = await putClock(bad);
    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('invalid');
  }
  const after = await snapshot();
  expect(after.demoNow).toBeNull();
  expect(after.version).toBe(before.version);
});

test('setting the clock needs an admin session', async () => {
  const res = await putClock('2026-11-23T01:00:00.000Z', null);
  expect(res.status).toBe(401);
  expect((await snapshot()).demoNow).toBeNull();
});

test('reset restores the seed and clears activity but keeps the admin and the PINs', async () => {
  const vendor = await signInVendor(env, 's05', '482913');
  await putClock('2026-11-23T01:00:00.000Z');
  await env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'").run();
  expect((await call(env, 'POST', '/api/vendor/messages', { cookie: vendor, body: { text: '2' } })).status).toBe(200);
  expect((await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', dishId: 'pho-bo', text: 'Giá nay 55k', category: 'price' } })).status).toBe(201);
  expect((await call(env, 'POST', '/api/bookings', {
    body: { date: '2026-11-26', slot: '08:30', groupSize: 4, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' },
  })).status).toBe(201);
  const before = await snapshot();
  expect(before.stalls.find((s) => s.id === 's02')).toBeUndefined();
  expect(before.latestUpdates).toHaveLength(1);
  expect(await count('corrections')).toBe(1);
  expect(await count('bookings')).toBe(1);

  const res = await reset({ confirm: 'RESET' });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });

  const snap = await snapshot();
  expect(snap.stalls).toHaveLength(8);
  expect(snap.stalls.find((s) => s.id === 's02')).toBeDefined();
  expect(snap.latestUpdates).toEqual([]);
  expect(snap.demoNow).toBeNull();
  for (const t of ['corrections', 'bookings', 'messages', 'outbox']) expect(await count(t)).toBe(0);
  expect((await call(env, 'GET', '/api/admin/me', { cookie: admin })).status).toBe(200);
  expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '482913' } })).status).toBe(200);
  expect(snap.version).toBeGreaterThan(before.version);
});

test('reset clears the public write limit so a used-up address can write again', async () => {
  const write = () => call(env, 'POST', '/api/corrections', { ip: '9.9.9.9', body: { stallId: 's01', text: 'x' } });
  for (let i = 0; i < 60; i++) expect((await write()).status).toBe(201);
  expect((await write()).status).toBe(429);
  expect((await reset({ confirm: 'RESET' })).status).toBe(200);
  expect((await write()).status).toBe(201);
}, 30_000);

test('reset without the confirm word, or without an admin session, does nothing', async () => {
  await env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'").run();
  const before = await snapshot();
  for (const body of [{}, { confirm: 'reset' }, { confirm: true }, { confirm: 'RESET ' }]) {
    const res = await reset(body);
    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe('invalid');
  }
  expect((await reset({ confirm: 'RESET' }, null)).status).toBe(401);
  const after = await snapshot();
  expect(after.stalls).toHaveLength(before.stalls.length);
  expect(after.version).toBe(before.version);
});
