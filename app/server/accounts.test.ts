// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Env } from './env';
import { hashSecret } from './password';
import { ensureSeeded } from './seed';
import { call, makeTestEnv } from './testing';
import type { AdminOverview } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
});
afterEach(async () => {
  await dispose();
});

const STAFF = ['hoi', 'lan', 'minh', 'thu'];

async function addStaff(): Promise<void> {
  for (const username of STAFF) {
    const { hash, salt } = await hashSecret(`password-of-${username}`);
    await env.DB.prepare('INSERT INTO admins (username, password_hash, salt, failed_attempts, locked_until) VALUES (?, ?, ?, 0, NULL)')
      .bind(username, hash, salt).run();
  }
}
const login = (username: string, password: string) => call(env, 'POST', '/api/admin/login', { body: { username, password } });
async function signIn(username: string): Promise<string> {
  const res = await login(username, `password-of-${username}`);
  expect(res.status).toBe(200);
  return res.headers.get('Set-Cookie')!.split(';')[0];
}
async function overview(cookie: string): Promise<AdminOverview> {
  return (await call(env, 'GET', '/api/admin/overview', { cookie })).json();
}

test('each staff account signs in with its own password only', async () => {
  await addStaff();
  for (const user of STAFF) expect((await login(user, `password-of-${user}`)).status).toBe(200);
  expect((await login('lan', 'password-of-minh')).status).toBe(401);
});

test('five wrong passwords lock that account only, for the others stay open', async () => {
  await addStaff();
  for (let i = 0; i < 5; i++) await login('lan', 'wrong-password');
  expect((await login('lan', 'password-of-lan')).status).toBe(423);
  expect((await login('minh', 'password-of-minh')).status).toBe(200);
  expect((await login('hoi', 'password-of-hoi')).status).toBe(200);
});

test('the overview names the signed-in account and lists every account with its last sign-in and lock', async () => {
  await addStaff();
  for (let i = 0; i < 5; i++) await login('thu', 'wrong-password');
  const cookie = await signIn('lan');
  const o = await overview(cookie);
  expect(o.username).toBe('lan');
  expect(o.accounts.map((a) => a.username)).toEqual(['hoi', 'lan', 'minh', 'thu']);
  const by = Object.fromEntries(o.accounts.map((a) => [a.username, a]));
  expect(by.lan.lastSignIn).not.toBeNull();
  expect(by.minh.lastSignIn).toBeNull();
  expect(by.thu.locked).toBe(true);
  expect(by.lan.locked).toBe(false);
  expect(JSON.stringify(o)).not.toContain('password_hash');
});

test('a decision is recorded under the signed-in username', async () => {
  await addStaff();
  await env.DB.prepare(
    "INSERT INTO corrections (id, stall_id, text, source, status, created_at) VALUES ('c1', 's01', 'Giá nay 55k', 'visitor', 'pending', '2026-11-23T00:40:00.000Z')",
  ).run();
  await env.DB.prepare(
    "INSERT INTO bookings (id, date, slot, group_size, contact_name, contact, diet_note, status, created_at) VALUES ('b1', '2026-12-01', '08:30', 4, 'Alex', 'a@example.com', '', 'pending', '2026-11-23T00:40:00.000Z')",
  ).run();
  const minh = await signIn('minh');
  const thu = await signIn('thu');
  expect((await call(env, 'POST', '/api/admin/corrections/c1', { cookie: minh, body: { status: 'rejected' } })).status).toBe(200);
  expect((await call(env, 'POST', '/api/admin/bookings/b1', { cookie: thu, body: { status: 'confirmed' } })).status).toBe(200);
  const o = await overview(minh);
  expect(o.corrections[0].resolvedBy).toBe('minh');
  const booking = await env.DB.prepare("SELECT resolved_by FROM bookings WHERE id = 'b1'").first<{ resolved_by: string }>();
  expect(booking?.resolved_by).toBe('thu');
});

// --- roles, own password, managing accounts, audit log (Phase 3) ---

async function withManager(): Promise<void> {
  await addStaff();
  await env.DB.prepare("UPDATE admins SET role = 'manager' WHERE username = 'hoi'").run();
}
const log = async (cookie: string) =>
  ((await (await call(env, 'GET', '/api/admin/audit', { cookie })).json()) as { entries: { username: string; action: string; target: string | null; detail: string | null }[] }).entries;

test('/admin/me and the overview give each account its role; staff cannot do what only a manager may', async () => {
  await withManager();
  const lan = await signIn('lan');
  expect(await (await call(env, 'GET', '/api/admin/me', { cookie: lan })).json()).toEqual({ username: 'lan', role: 'staff' });
  expect((await overview(lan)).accounts.find((a) => a.username === 'hoi')?.role).toBe('manager');
  for (const [method, path, body] of [
    ['POST', '/api/admin/reset', { confirm: 'RESET' }],
    ['PUT', '/api/admin/tour', { tour: {} }],
    ['POST', '/api/admin/accounts', { username: 'mai', role: 'staff' }],
    ['POST', '/api/admin/accounts/minh/password', {}],
    ['POST', '/api/admin/accounts/minh/unlock', {}],
    ['PUT', '/api/admin/accounts/minh/role', { role: 'manager' }],
    ['POST', '/api/admin/accounts/minh/remove', {}],
  ] as const) {
    const res = await call(env, method, path, { cookie: lan, body });
    expect(res.status, path).toBe(403);
  }
});

test('anyone changes their own password with the current one; their other sessions end, this one stays', async () => {
  await withManager();
  const here = await signIn('lan');
  const elsewhere = await signIn('lan');
  const change = (body: unknown) => call(env, 'POST', '/api/admin/account/password', { cookie: here, body });
  expect((await change({ current: 'wrong', next: 'rau-muong-xao-toi' })).status).toBe(400);
  expect((await change({ current: 'password-of-lan', next: 'short' })).status).toBe(400);
  expect((await change({ current: 'password-of-lan', next: 'lan-is-my-name-2026' })).status).toBe(400);
  expect((await change({ current: 'password-of-lan', next: 'rau-muong-xao-toi' })).status).toBe(200);
  expect((await call(env, 'GET', '/api/admin/me', { cookie: here })).status).toBe(200);
  expect((await call(env, 'GET', '/api/admin/me', { cookie: elsewhere })).status).toBe(401);
  expect((await login('lan', 'password-of-lan')).status).toBe(401);
  expect((await login('lan', 'rau-muong-xao-toi')).status).toBe(200);
  expect((await log(here)).map((e) => [e.username, e.action])).toContainEqual(['lan', 'account.password']);
  expect(JSON.stringify(await log(here))).not.toContain('rau-muong');
});

test('a manager adds an account with a one-time password, resets a password, unlocks, changes a role and removes it', async () => {
  await withManager();
  const hoi = await signIn('hoi');
  const add = await call(env, 'POST', '/api/admin/accounts', { cookie: hoi, body: { username: 'mai', role: 'staff' } });
  expect(add.status).toBe(201);
  const { password } = (await add.json()) as { password: string };
  expect(password).toMatch(/^[a-z2-9]{4}-[a-z2-9]{5}-[a-z2-9]{5}$/);
  expect((await login('mai', password)).status).toBe(200);
  expect((await call(env, 'POST', '/api/admin/accounts', { cookie: hoi, body: { username: 'mai', role: 'staff' } })).status).toBe(409);
  expect((await call(env, 'POST', '/api/admin/accounts', { cookie: hoi, body: { username: 'Mai Anh', role: 'staff' } })).status).toBe(400);

  const mai = await signIn2('mai', password);
  const reset = await call(env, 'POST', '/api/admin/accounts/mai/password', { cookie: hoi, body: {} });
  const fresh = ((await reset.json()) as { password: string }).password;
  expect(fresh).not.toBe(password);
  expect((await call(env, 'GET', '/api/admin/me', { cookie: mai })).status).toBe(401); // signed out everywhere
  expect((await login('mai', fresh)).status).toBe(200);

  for (let i = 0; i < 5; i++) await login('minh', 'wrong-password');
  expect((await login('minh', 'password-of-minh')).status).toBe(423);
  expect((await call(env, 'POST', '/api/admin/accounts/minh/unlock', { cookie: hoi, body: {} })).status).toBe(200);
  expect((await login('minh', 'password-of-minh')).status).toBe(200);

  expect(await (await call(env, 'PUT', '/api/admin/accounts/mai/role', { cookie: hoi, body: { role: 'manager' } })).json()).toEqual({ username: 'mai', role: 'manager' });
  expect((await call(env, 'POST', '/api/admin/accounts/mai/remove', { cookie: hoi, body: {} })).status).toBe(200);
  expect((await login('mai', fresh)).status).toBe(401);
  expect((await call(env, 'POST', '/api/admin/accounts/nobody/unlock', { cookie: hoi, body: {} })).status).toBe(404);

  const entries = await log(hoi);
  expect(entries.map((e) => [e.action, e.target]).reverse()).toEqual([
    ['account.create', 'mai'], ['account.resetPassword', 'mai'], ['account.unlock', 'minh'], ['account.role', 'mai'], ['account.remove', 'mai'],
  ]);
  expect(JSON.stringify(entries)).not.toContain(fresh);
});

async function signIn2(username: string, password: string): Promise<string> {
  const res = await login(username, password);
  return res.headers.get('Set-Cookie')!.split(';')[0];
}

test('the last manager cannot be made staff or removed, and nobody removes themselves', async () => {
  await withManager();
  const hoi = await signIn('hoi');
  expect((await call(env, 'PUT', '/api/admin/accounts/hoi/role', { cookie: hoi, body: { role: 'staff' } })).status).toBe(409);
  expect((await call(env, 'POST', '/api/admin/accounts/hoi/remove', { cookie: hoi, body: {} })).status).toBe(400);
  expect((await call(env, 'POST', '/api/admin/accounts/hoi/password', { cookie: hoi, body: {} })).status).toBe(400);
  await call(env, 'PUT', '/api/admin/accounts/lan/role', { cookie: hoi, body: { role: 'manager' } });
  expect((await call(env, 'PUT', '/api/admin/accounts/hoi/role', { cookie: hoi, body: { role: 'staff' } })).status).toBe(200);
  // hoi is staff now, at once.
  expect((await call(env, 'POST', '/api/admin/accounts', { cookie: hoi, body: { username: 'mai', role: 'staff' } })).status).toBe(403);
});

test('the audit log records back-office changes with who made them, and survives a reset of the demo data', async () => {
  await withManager();
  await env.DB.prepare(
    "INSERT INTO corrections (id, stall_id, text, source, status, created_at) VALUES ('c1', 's01', 'Giá nay 55k', 'visitor', 'pending', '2026-11-23T00:40:00.000Z')",
  ).run();
  const lan = await signIn('lan');
  const hoi = await signIn('hoi');
  await call(env, 'POST', '/api/admin/corrections/c1', { cookie: lan, body: { status: 'rejected' } });
  await call(env, 'PUT', '/api/admin/demo-clock', { cookie: lan, body: { demoNow: '2026-11-23T01:00:00.000Z' } });
  await call(env, 'POST', '/api/admin/stalls/s01/pin', { cookie: lan, body: {} });
  expect((await call(env, 'POST', '/api/admin/reset', { cookie: hoi, body: { confirm: 'RESET' } })).status).toBe(200);
  const entries = await log(lan);
  expect(entries.map((e) => [e.username, e.action, e.target]).reverse()).toEqual([
    ['lan', 'correction.decide', 'c1'], ['lan', 'demo.clock', null], ['lan', 'stall.pin', 's01'], ['hoi', 'demo.reset', null],
  ]);
  expect(entries.find((e) => e.action === 'correction.decide')?.detail).toBe('rejected: Giá nay 55k');
  expect(JSON.stringify(entries)).not.toMatch(/"\d{6}"/); // no PIN in the log
  expect((await call(env, 'GET', '/api/admin/audit')).status).toBe(401);
});
