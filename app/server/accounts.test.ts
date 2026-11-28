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
