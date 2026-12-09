// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { app } from './app';
import { setDemoNowStmt } from './clock';
import { bumpVersion } from './db';
import type { Env } from './env';
import { DEMO_OPENED, standingAt } from './demoStatus';
import { ensureSeeded, seedDatabase } from './seed';
import { call, makeTestEnv } from './testing';
import type { Snapshot } from '../src/shared/api';
import { DEMO } from '../src/demo/places';
import { DEFAULT_TOUR } from '../src/domain/tour';
import { FIXTURES } from '../src/fixtures';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
});
afterEach(async () => {
  await dispose();
});

test('the first request seeds an empty database and returns the listed fixtures', async () => {
  const res = await call(env, 'GET', '/api/snapshot');
  const snap: Snapshot = await res.json();
  expect(res.status).toBe(200);
  expect(snap.version).toBe(1);
  expect(snap.stalls).toHaveLength(8);
  expect(snap.dishes.every((d) => d.listed)).toBe(true);
  expect(snap.demoNow).toBeNull();
  expect(Math.abs(Date.parse(snap.serverNow) - Date.now())).toBeLessThan(5000);
  expect(snap.entrance).toEqual({ lat: 21.0318, lng: 105.8523 });
  expect(res.headers.get('ETag')).toBe('"v1"');
});
test('dishes come in seed order, not sorted by id; stalls by number', async () => {
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  const seedOrder = FIXTURES.dishes.filter((d) => d.listed).map((d) => d.id);
  expect(snap.dishes.map((d) => d.id)).toEqual(seedOrder);
  expect(seedOrder).not.toEqual([...seedOrder].sort());
  const numbers = snap.stalls.map((s) => s.number);
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
});
test('a matching If-None-Match gets 304 with no body', async () => {
  await call(env, 'GET', '/api/snapshot');
  const res = await app.request('http://test.local/api/snapshot', { headers: { 'If-None-Match': '"v1"' } }, env);
  expect(res.status).toBe(304);
  expect(await res.text()).toBe('');
});
const withEtag = (value: string) => app.request('http://test.local/api/snapshot', { headers: { 'If-None-Match': value } }, env);

test('a weak or listed If-None-Match that includes the current version gets 304', async () => {
  await call(env, 'GET', '/api/snapshot');
  for (const v of ['W/"v1"', '"v0", W/"v1"', '*']) expect((await withEtag(v)).status).toBe(304);
  expect((await withEtag('W/"v1"')).headers.get('ETag')).toBe('"v1"');
});
test('a different or malformed If-None-Match gets the full snapshot, never an error', async () => {
  await call(env, 'GET', '/api/snapshot');
  for (const v of ['W/"v0"', 'v1', '', ',', 'W/']) {
    const res = await withEtag(v);
    expect(res.status).toBe(200);
    expect(res.headers.get('ETag')).toBe('"v1"');
  }
});
test('two resets in a row give strictly increasing versions', async () => {
  await ensureSeeded(env);
  const a = (await (await call(env, 'GET', '/api/snapshot')).json() as Snapshot).version;
  await seedDatabase(env.DB, FIXTURES);
  const b = (await (await call(env, 'GET', '/api/snapshot')).json() as Snapshot).version;
  await seedDatabase(env.DB, FIXTURES);
  const c = (await (await call(env, 'GET', '/api/snapshot')).json() as Snapshot).version;
  expect(a).toBe(1);
  expect(b).toBeGreaterThan(a);
  expect(c).toBeGreaterThan(b);
});
test('an unlisted stall and its dishes are left out', async () => {
  await ensureSeeded(env);
  await env.DB.batch([
    env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'"),
    bumpVersion(env.DB),
  ]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.stalls.map((s) => s.id)).not.toContain('s02');
  expect(snap.dishes.some((d) => d.stallId === 's02')).toBe(false);
  expect(snap.version).toBe(2);
});
test('only the newest update per stall is sent', async () => {
  await ensureSeeded(env);
  const ins = env.DB.prepare('INSERT INTO status_updates (stall_id, status, at, source) VALUES (?, ?, ?, ?)');
  await env.DB.batch([
    ins.bind('s01', 'open', '2026-11-23T01:00:00.000Z', 'vendor'),
    ins.bind('s01', 'sold_out', '2026-11-23T02:00:00.000Z', 'vendor'),
    ins.bind('s03', 'open', '2026-11-23T01:30:00.000Z', 'vendor'),
  ]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.latestUpdates.find((u) => u.stallId === 's01')?.status).toBe('sold_out');
  expect(snap.latestUpdates).toHaveLength(2);
});
test('with the demo clock set, serverNow is the demo instant', async () => {
  await ensureSeeded(env);
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T01:00:00.000Z'), bumpVersion(env.DB)]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.demoNow).toBe('2026-11-23T01:00:00.000Z');
  expect(snap.serverNow).toBe('2026-11-23T01:00:00.000Z');
});
test('with SEED = demo the first snapshot has the 27 demo places, all marked demo', async () => {
  const demo = await makeTestEnv({ seed: 'demo' });
  try {
    const snap: Snapshot = await (await call(demo.env, 'GET', '/api/snapshot')).json();
    expect(snap.stalls).toHaveLength(27);
    expect(snap.stalls.map((s) => s.id)).toEqual(DEMO.stalls.map((s) => s.id));
    expect(snap.stalls.every((s) => s.demo === true)).toBe(true);
    expect(snap.dishes).toHaveLength(DEMO.dishes.length);
  } finally {
    await demo.dispose();
  }
});

test('the snapshot carries tour and usdRate, with defaults on a database that never had them', async () => {
  await ensureSeeded(env);
  await env.DB.batch([env.DB.prepare("DELETE FROM settings WHERE key IN ('tour', 'usd_rate')")]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.tour).toEqual(DEFAULT_TOUR);
  expect(snap.usdRate).toBe(26000);
});
test('the snapshot carries a stored tour and rate', async () => {
  await ensureSeeded(env);
  const tour = { ...DEFAULT_TOUR, price: 750 };
  await env.DB.batch([
    env.DB.prepare("INSERT INTO settings (key, value) VALUES ('tour', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(tour)),
    env.DB.prepare("INSERT INTO settings (key, value) VALUES ('usd_rate', '25500') ON CONFLICT(key) DO UPDATE SET value = excluded.value"),
  ]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.tour).toEqual(tour);
  expect(snap.usdRate).toBe(25500);
});

test('seeding the demo data writes the tour and the dollar rate, and a reset puts them back', async () => {
  const demo = await makeTestEnv({ seed: 'demo' });
  try {
    await ensureSeeded(demo.env);
    const first: Snapshot = await (await call(demo.env, 'GET', '/api/snapshot')).json();
    expect(first.tour).toEqual(DEMO.tour);
    expect(first.tour?.stops).toHaveLength(4);
    const row = (key: string) => demo.env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first<{ value: string }>();
    expect((await row('usd_rate'))?.value).toBe('26000');
    await demo.env.DB.batch([demo.env.DB.prepare("UPDATE settings SET value = '1' WHERE key = 'usd_rate'")]);
    await seedDatabase(demo.env.DB, DEMO);
    expect((await row('usd_rate'))?.value).toBe('26000');
    expect(JSON.parse((await row('tour'))?.value ?? 'null')).toEqual(DEMO.tour);
  } finally {
    await demo.dispose();
  }
});
test('with SEED = demo nine places start with an owner "open" report, dated by the day; fixtures start with none', async () => {
  const demo = await makeTestEnv({ seed: 'demo' });
  try {
    await ensureSeeded(demo.env);
    const snap: Snapshot = await (await call(demo.env, 'GET', '/api/snapshot')).json();
    expect(snap.latestUpdates.map((u) => u.stallId).sort()).toEqual(Object.keys(DEMO_OPENED).sort());
    expect(snap.latestUpdates.every((u) => u.status === 'open' && u.source === 'vendor')).toBe(true);
    // never stale: dated by the service day, whichever day that is
    await demo.env.DB.batch([setDemoNowStmt(demo.env.DB, '2027-03-05T03:00:00.000Z'), bumpVersion(demo.env.DB)]);
    const later: Snapshot = await (await call(demo.env, 'GET', '/api/snapshot')).json();
    expect(later.latestUpdates.find((u) => u.stallId === 'd04')?.at).toBe('2027-03-05T00:40:00.000Z');
    expect(later.latestUpdates.find((u) => u.stallId === 'd14')?.at).toBe('2027-03-04T23:55:00.000Z');
    expect(standingAt(new Date('2026-12-09T06:00:00+07:00'), '07:40')).toBe('2026-12-08T23:00:00.000Z');
  } finally {
    await demo.dispose();
  }
  await ensureSeeded(env);
  expect(((await (await call(env, 'GET', '/api/snapshot')).json()) as Snapshot).latestUpdates).toHaveLength(0);
});
