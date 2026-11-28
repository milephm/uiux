// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin } from './testing';
import type { AdminOverview, ApiErrorBody, Registration } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
});
afterEach(async () => {
  await dispose();
});

const VALID = {
  stallName: 'Bún Ốc Cô Lan', ownerName: 'Nguyễn Thị Lan', phone: '0912 345 678', address: 'Ngõ 12 Hàng Bạc',
  foodKind: 'noodles', hours: '6h đến 11h', consentListing: true, allowOwnerPhotos: true,
};
const send = (body: unknown, ip?: string) => call(env, 'POST', '/api/registrations', { body, ...(ip ? { ip } : {}) });
async function fields(res: Response): Promise<Record<string, string>> {
  return ((await res.json()) as ApiErrorBody).error.fields ?? {};
}
async function overview(cookie: string): Promise<AdminOverview> {
  return (await call(env, 'GET', '/api/admin/overview', { cookie })).json();
}
async function register(): Promise<string> {
  return ((await (await send(VALID)).json()) as { id: string }).id;
}

describe('creating', () => {
  test('a valid registration is stored as pending and announced in the Zalo outbox', async () => {
    const res = await send(VALID);
    expect(res.status).toBe(201);
    const row = await env.DB.prepare('SELECT * FROM registrations').first<Record<string, unknown>>();
    expect(row).toMatchObject({ stall_name: 'Bún Ốc Cô Lan', status: 'pending', allow_owner_photos: 1, food_kind: 'noodles' });
    const out = await env.DB.prepare('SELECT text, recipient FROM outbox').first<{ text: string; recipient: string }>();
    expect(out?.recipient).toBe('association');
    expect(out?.text).toContain('Bún Ốc Cô Lan');
  });

  test('each missing or wrong field is named, and nothing is stored', async () => {
    const res = await send({ ...VALID, stallName: ' ', phone: 'abc', foodKind: 'pizza', consentListing: false, hours: '' });
    expect(res.status).toBe(400);
    expect(Object.keys(await fields(res)).sort()).toEqual(['consentListing', 'foodKind', 'hours', 'phone', 'stallName']);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM registrations').first<{ n: number }>())?.n).toBe(0);
  });

  test('a body that is not an object is refused', async () => {
    expect((await call(env, 'POST', '/api/registrations', { body: '[1]' })).status).toBe(400);
  });

  test('the sixth registration in an hour from one address is rate limited; another address is not', async () => {
    for (let i = 0; i < 5; i++) expect((await send(VALID, '1.1.1.1')).status).toBe(201);
    const res = await send(VALID, '1.1.1.1');
    expect(res.status).toBe(429);
    expect((await send(VALID, '2.2.2.2')).status).toBe(201);
  });

  test('the public cannot read or decide registrations', async () => {
    const id = await register();
    expect((await call(env, 'POST', `/api/admin/registrations/${id}/approve`, { body: {} })).status).toBe(401);
    expect((await call(env, 'POST', `/api/admin/registrations/${id}/reject`, { body: {} })).status).toBe(401);
  });
});

describe('deciding', () => {
  test('approving makes an unlisted stall with the next free number and the details copied', async () => {
    const id = await register();
    const cookie = await signInAdmin(env);
    const before = (await overview(cookie)).stalls.length;
    const res = await call(env, 'POST', `/api/admin/registrations/${id}/approve`, { cookie, body: {} });
    expect(res.status).toBe(200);
    const { stallId, registration } = (await res.json()) as { stallId: string; registration: Registration };
    const o = await overview(cookie);
    expect(o.stalls).toHaveLength(before + 1);
    const stall = o.stalls.find((s) => s.id === stallId)!;
    expect(stall.number).toBe(Math.max(...o.stalls.map((s) => s.number)));
    expect(stall).toMatchObject({ name: 'Bún Ốc Cô Lan', listed: false, foodKind: 'noodles', allowOwnerPhotos: true, landmark: { vi: 'Ngõ 12 Hàng Bạc' } });
    expect(registration).toMatchObject({ status: 'approved', resolvedBy: 'hoi', stallId });
    expect(o.registrations[0]).toMatchObject({ status: 'approved', stallId });
    const sender = await env.DB.prepare('SELECT stall_id FROM zalo_senders WHERE sender_id = ?').bind('zalo-sim-' + stallId).first();
    expect(sender).not.toBeNull();
    // An unlisted stall is not in the public snapshot.
    const snap = (await (await call(env, 'GET', '/api/snapshot')).json()) as { stalls: { id: string }[] };
    expect(snap.stalls.some((s) => s.id === stallId)).toBe(false);
  });

  test('a registration can be decided once', async () => {
    const id = await register();
    const cookie = await signInAdmin(env);
    expect((await call(env, 'POST', `/api/admin/registrations/${id}/approve`, { cookie, body: {} })).status).toBe(200);
    expect((await call(env, 'POST', `/api/admin/registrations/${id}/approve`, { cookie, body: {} })).status).toBe(409);
    expect((await call(env, 'POST', `/api/admin/registrations/${id}/reject`, { cookie, body: {} })).status).toBe(409);
    expect((await call(env, 'POST', '/api/admin/registrations/nope/reject', { cookie, body: {} })).status).toBe(404);
  });

  test('rejecting keeps the optional reason and the resolver, and makes no stall', async () => {
    const id = await register();
    const cookie = await signInAdmin(env);
    const before = (await overview(cookie)).stalls.length;
    const res = await call(env, 'POST', `/api/admin/registrations/${id}/reject`, { cookie, body: { reason: 'Quán ngoài phường' } });
    expect(res.status).toBe(200);
    const o = await overview(cookie);
    expect(o.stalls).toHaveLength(before);
    expect(o.registrations[0]).toMatchObject({ status: 'rejected', rejectReason: 'Quán ngoài phường', resolvedBy: 'hoi' });
  });

  test('rejecting without a reason is fine', async () => {
    const id = await register();
    const cookie = await signInAdmin(env);
    const res = await call(env, 'POST', `/api/admin/registrations/${id}/reject`, { cookie, body: {} });
    expect(res.status).toBe(200);
    expect(((await res.json()) as { registration: Registration }).registration.rejectReason).toBeUndefined();
  });

  test('resetting the demo data clears registrations', async () => {
    await register();
    const cookie = await signInAdmin(env);
    expect((await call(env, 'POST', '/api/admin/reset', { cookie, body: { confirm: 'RESET' } })).status).toBe(200);
    expect((await overview(cookie)).registrations).toEqual([]);
  });
});
