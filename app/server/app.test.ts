// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Env } from './env';
import { call, makeTestEnv } from './testing';

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ env, dispose } = await makeTestEnv());
});
afterAll(async () => {
  await dispose();
});

test('GET /api/health answers ok with no-store', async () => {
  const res = await call(env, 'GET', '/api/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(res.headers.get('Cache-Control')).toBe('no-store');
});
test('an unknown API path gets the error shape', async () => {
  const res = await call(env, 'GET', '/api/nope');
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: { code: 'not_found', message: expect.any(String) } });
});
test('a POST without Origin is refused', async () => {
  const res = await call(env, 'POST', '/api/health', { body: {}, origin: null });
  expect(res.status).toBe(403);
  expect(((await res.json()) as { error: { code: string } }).error.code).toBe('forbidden_origin');
});
test('a POST that is not JSON is refused', async () => {
  const res = await call(env, 'POST', '/api/health', { body: 'x', contentType: 'text/plain' });
  expect(((await res.json()) as { error: { code: string } }).error.code).toBe('invalid');
});
test('the migration created every table', async () => {
  const rows = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all<{ name: string }>();
  expect(rows.results.map((r) => r.name)).toEqual(
    expect.arrayContaining([
      'stalls', 'dishes', 'status_updates', 'messages', 'corrections', 'bookings', 'outbox',
      'vendor_access', 'admins', 'sessions', 'settings', 'rate_limits', 'zalo_senders',
    ]),
  );
});
