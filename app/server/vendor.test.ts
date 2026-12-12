// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createSession, endVendorSessions, setPin } from './auth';
import { setDemoNowStmt } from './clock';
import type { Env } from './env';
import { clientKey, hitLimit } from './rateLimit';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInVendor } from './testing';
import type { StatusUpdate } from '../src/domain/types';
import type { ApiErrorBody, Snapshot, ThreadMessage, VendorMe } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
});
afterEach(async () => {
  await dispose();
});

const DAY_MS = 86_400_000;
const WRONG_LOGIN = 'Số quán hoặc mã PIN chưa đúng.';
const SIGN_IN_AGAIN = 'Cô chú vui lòng đăng nhập lại.';

interface SendBody { reply: string; message: ThreadMessage; latest: StatusUpdate | null }

function login(body: unknown): Promise<Response> {
  return call(env, 'POST', '/api/vendor/login', { body });
}
async function errorOf(res: Response): Promise<ApiErrorBody['error']> {
  const body: ApiErrorBody = await res.json();
  return body.error;
}
async function count(sql: string, ...args: unknown[]): Promise<number> {
  const row = await env.DB.prepare(sql).bind(...args).first<{ n: number }>();
  return row?.n ?? 0;
}
function tokenOf(cookie: string): string {
  return cookie.split(';')[0].split('=')[1];
}
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function access(stallId: string): Promise<{ failed_attempts: number; locked_until: string | null }> {
  const row = await env.DB.prepare('SELECT failed_attempts, locked_until FROM vendor_access WHERE stall_id = ?')
    .bind(stallId)
    .first<{ failed_attempts: number; locked_until: string | null }>();
  return row!;
}

describe('sign-in', () => {
  test('the right stall number and PIN sign in and set an HttpOnly, Secure, SameSite=Lax __Host- cookie', async () => {
    await setPin(env.DB, 's05', '482913');
    const res = await login({ stallNumber: 5, pin: '482913' });
    expect(res.status).toBe(200);
    const cookie = res.headers.get('Set-Cookie')!;
    expect(cookie).toMatch(/^__Host-sb_vendor=[\w-]{20,}; /);
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000']) expect(cookie).toContain(part);
    const body: { stall: { id: string; number: number } } = await res.json();
    expect(body.stall).toMatchObject({ id: 's05', number: 5 });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  test('the stored session is a hash, not the token', async () => {
    const cookie = await signInVendor(env, 's05');
    const token = tokenOf(cookie);
    const rows = await env.DB.prepare('SELECT token_hash, kind, stall_id, expires_at FROM sessions')
      .all<{ token_hash: string; kind: string; stall_id: string; expires_at: string }>();
    expect(rows.results).toHaveLength(1);
    const row = rows.results[0];
    expect(row.token_hash).not.toBe(token);
    expect(row.token_hash).toHaveLength(64);
    expect(row.token_hash).toBe(await sha256Hex(token));
    expect(await count('SELECT COUNT(*) AS n FROM sessions WHERE token_hash = ?', token)).toBe(0);
    expect(row).toMatchObject({ kind: 'vendor', stall_id: 's05' });
    expect(Math.abs(Date.parse(row.expires_at) - (Date.now() + 30 * DAY_MS))).toBeLessThan(10_000);
  });

  test('the PIN is stored as a salted hash, not in the clear', async () => {
    await setPin(env.DB, 's05', '482913');
    const row = await env.DB.prepare('SELECT pin_hash, pin_salt FROM vendor_access WHERE stall_id = ?')
      .bind('s05')
      .first<{ pin_hash: string; pin_salt: string }>();
    expect(row!.pin_hash).not.toContain('482913');
    expect(row!.pin_salt.length).toBeGreaterThan(0);
  });

  test('Review Focus 5: five wrong PINs lock the stall for 15 minutes, even for the right PIN', async () => {
    await setPin(env.DB, 's05', '482913');
    await setPin(env.DB, 's01', '111111');
    for (let i = 0; i < 5; i++) {
      const wrong = await login({ stallNumber: 5, pin: '000000' });
      expect(wrong.status).toBe(401);
      expect(await errorOf(wrong)).toEqual({ code: 'unauthorized', message: WRONG_LOGIN });
    }
    const res = await login({ stallNumber: 5, pin: '482913' });
    expect(res.status).toBe(423);
    expect(await errorOf(res)).toEqual({ code: 'locked', message: 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.' });
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM sessions')).toBe(0);
    const { locked_until } = await access('s05');
    expect(Math.abs(Date.parse(locked_until!) - (Date.now() + 15 * 60_000))).toBeLessThan(10_000);
    // another stall is not locked
    expect((await login({ stallNumber: 1, pin: '111111' })).status).toBe(200);
  });

  test('Review Focus 5: ten guesses sent at once still get at most five tries', async () => {
    await setPin(env.DB, 's05', '482913');
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => login({ stallNumber: 5, pin: String(100000 + i) })),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 401)).toHaveLength(5);
    expect(statuses.filter((s) => s === 423)).toHaveLength(5);
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(423);
  });

  test('after the lock-out has passed, the right PIN signs in and clears the counter', async () => {
    await setPin(env.DB, 's05', '482913');
    for (let i = 0; i < 5; i++) await login({ stallNumber: 5, pin: '000000' });
    const past = new Date(Date.now() - 1000).toISOString();
    await env.DB.prepare('UPDATE vendor_access SET locked_until = ? WHERE stall_id = ?').bind(past, 's05').run();
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(200);
    expect(await access('s05')).toEqual({ failed_attempts: 0, locked_until: null });
  });

  test('after the lock-out has passed, one more wrong PIN does not lock again at once', async () => {
    await setPin(env.DB, 's05', '482913');
    for (let i = 0; i < 5; i++) await login({ stallNumber: 5, pin: '000000' });
    const past = new Date(Date.now() - 1000).toISOString();
    await env.DB.prepare('UPDATE vendor_access SET locked_until = ? WHERE stall_id = ?').bind(past, 's05').run();
    expect((await login({ stallNumber: 5, pin: '000000' })).status).toBe(401);
    expect(await access('s05')).toEqual({ failed_attempts: 1, locked_until: null });
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(200);
  });

  test('a successful sign-in resets the count of wrong PINs', async () => {
    await setPin(env.DB, 's05', '482913');
    for (let i = 0; i < 4; i++) expect((await login({ stallNumber: 5, pin: '000000' })).status).toBe(401);
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await login({ stallNumber: 5, pin: '000000' })).status).toBe(401);
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(200);
  });

  test('setPin replaces the PIN and lifts a lock', async () => {
    await setPin(env.DB, 's05', '482913');
    for (let i = 0; i < 5; i++) await login({ stallNumber: 5, pin: '000000' });
    await setPin(env.DB, 's05', '222222');
    expect(await access('s05')).toEqual({ failed_attempts: 0, locked_until: null });
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(401);
    expect((await login({ stallNumber: 5, pin: '222222' })).status).toBe(200);
  });

  test('a stall with no PIN, an unknown stall number and a non-numeric body all get 401 or 400, never 500', async () => {
    await setPin(env.DB, 's05', '482913');
    const noPin = await login({ stallNumber: 1, pin: '482913' });
    expect(noPin.status).toBe(401);
    expect(await errorOf(noPin)).toEqual({ code: 'unauthorized', message: WRONG_LOGIN });
    const unknown = await login({ stallNumber: 99, pin: '482913' });
    expect(unknown.status).toBe(401);
    expect(await errorOf(unknown)).toEqual({ code: 'unauthorized', message: WRONG_LOGIN });
    for (const body of [
      { stallNumber: 'abc', pin: '482913' },
      { stallNumber: '5', pin: '482913' },
      { stallNumber: 5.5, pin: '482913' },
      { stallNumber: 5, pin: 482913 },
      { stallNumber: 5 },
      { stallNumber: 5, pin: 'x'.repeat(10_000) },
      [5, '482913'],
      null,
      'not json at all',
    ]) {
      const res = await login(body);
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe('invalid');
    }
    expect((await call(env, 'POST', '/api/vendor/login', {})).status).toBe(400);
    expect(await count('SELECT COUNT(*) AS n FROM sessions')).toBe(0);
    // bad bodies are not counted as wrong PINs
    expect(await access('s05')).toEqual({ failed_attempts: 0, locked_until: null });
  });

  test('lock-out and session expiry run on real time, not the demo clock', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2035-01-01T00:00:00.000Z')]);
    const cookie = await signInVendor(env, 's05');
    expect((await call(env, 'GET', '/api/vendor/me', { cookie })).status).toBe(200);
    const session = await env.DB.prepare('SELECT expires_at FROM sessions').first<{ expires_at: string }>();
    expect(Math.abs(Date.parse(session!.expires_at) - (Date.now() + 30 * DAY_MS))).toBeLessThan(10_000);

    await env.DB.batch([setDemoNowStmt(env.DB, '2020-01-01T00:00:00.000Z')]);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie })).status).toBe(200);
    for (let i = 0; i < 5; i++) await login({ stallNumber: 5, pin: '000000' });
    const { locked_until } = await access('s05');
    expect(Math.abs(Date.parse(locked_until!) - (Date.now() + 15 * 60_000))).toBeLessThan(10_000);
    expect((await login({ stallNumber: 5, pin: '482913' })).status).toBe(423);
  });
});

describe('messages', () => {
  test('"2" records sold out for the session\'s stall, bumps the version and replies as the prototype did', async () => {
    const cookie = await signInVendor(env, 's05');
    const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '2' } });
    expect(res.status).toBe(200);
    const body: SendBody = await res.json();
    expect(body.reply).toMatch(/^Đã ghi: HẾT HÀNG lúc \d\d:\d\d\. Nhắn nhầm\? Nhắn 1 để mở lại\.$/);
    expect(body.message).toMatchObject({ stallId: 's05', channel: 'web', text: '2', reply: body.reply });
    expect(body.latest).toMatchObject({ stallId: 's05', status: 'sold_out', source: 'vendor' });
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.latestUpdates).toEqual([expect.objectContaining({ stallId: 's05', status: 'sold_out', source: 'vendor' })]);
    expect(snap.version).toBe(2);
    const update = await env.DB.prepare('SELECT message_id FROM status_updates').first<{ message_id: string }>();
    expect(update!.message_id).toBe(body.message.id);
    const msg = await env.DB.prepare('SELECT parsed_kind, channel FROM messages WHERE id = ?')
      .bind(body.message.id)
      .first<{ parsed_kind: string; channel: string }>();
    expect(msg).toEqual({ parsed_kind: 'status', channel: 'web' });
  });

  test('Review Focus 5: a stallId in the body is ignored', async () => {
    const cookie = await signInVendor(env, 's05');
    const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '3', stallId: 's01', stallNumber: 1 } });
    expect(res.status).toBe(200);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.latestUpdates.map((u) => u.stallId)).toEqual(['s05']);
    expect(await count("SELECT COUNT(*) AS n FROM messages WHERE stall_id = 's01'")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM messages WHERE stall_id = 's05'")).toBe(1);
  });

  test('"Sửa: phở chay giá 45 nghìn" creates a pending correction from the vendor, tied to the dish, and does not bump the version', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T01:00:00.000Z')]);
    const cookie = await signInVendor(env, 's05');
    const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: 'Sửa: phở chay giá 45 nghìn' } });
    const body: SendBody = await res.json();
    expect(body.reply).toBe('Cảm ơn. Hội sẽ kiểm tra trước khi sửa.');
    const rows = await env.DB.prepare('SELECT stall_id, dish_id, text, category, source, status, created_at FROM corrections').all();
    expect(rows.results).toEqual([{
      stall_id: 's05', dish_id: 'pho-chay', text: 'phở chay giá 45 nghìn', category: 'price',
      source: 'vendor', status: 'pending', created_at: '2026-11-23T01:00:00.000Z',
    }]);
    expect(await count('SELECT COUNT(*) AS n FROM status_updates')).toBe(0);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.version).toBe(1);
  });

  test('"Sửa" with nothing after it asks for the change and records no correction', async () => {
    const cookie = await signInVendor(env, 's05');
    const body: SendBody = await (await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: 'Sửa:' } })).json();
    expect(body.reply).toMatch(/^Chưa có điều cần sửa\./);
    expect(await count('SELECT COUNT(*) AS n FROM corrections')).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM messages WHERE parsed_kind = 'correction_empty'")).toBe(1);
  });

  test('an unknown message changes nothing and gets the help reply', async () => {
    const cookie = await signInVendor(env, 's05');
    const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: 'xin chào' } });
    expect(res.status).toBe(200);
    const body: SendBody = await res.json();
    expect(body.reply.startsWith('Chưa hiểu tin nhắn, trạng thái chưa đổi.')).toBe(true);
    expect(body.latest).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM status_updates')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM corrections')).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM messages WHERE stall_id = 's05' AND text = 'xin chào' AND parsed_kind = 'unknown'")).toBe(1);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.version).toBe(1);
  });

  test('an empty message and a 501-character message are refused with invalid', async () => {
    const cookie = await signInVendor(env, 's05');
    for (const body of [{ text: '' }, { text: '   ' }, { text: 'a'.repeat(501) }, { text: 2 }, {}, { text: null }]) {
      const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body });
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe('invalid');
    }
    expect(await count('SELECT COUNT(*) AS n FROM messages')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM status_updates')).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM corrections')).toBe(0);
    // 500 characters is still accepted, and text is stored trimmed
    expect((await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: 'a'.repeat(500) } })).status).toBe(200);
    const trimmed: SendBody = await (await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '  2 \n' } })).json();
    expect(trimmed.message.text).toBe('2');
    expect(trimmed.latest?.status).toBe('sold_out');
  });

  test('with the demo clock at 07:40 Vietnam time the reply and the stamp use it', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T00:40:00.000Z')]);
    const cookie = await signInVendor(env, 's05');
    const body: SendBody = await (await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '1' } })).json();
    expect(body.reply).toBe('Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3.');
    expect(body.latest!.at).toBe('2026-11-23T00:40:00.000Z');
    expect(body.message.at).toBe('2026-11-23T00:40:00.000Z');
  });

  test('no cookie, a made-up cookie and an expired session get 401 on /me and /messages', async () => {
    const good = await signInVendor(env, 's05');
    const expired = await signInVendor(env, 's01', '111111');
    await env.DB.prepare("UPDATE sessions SET expires_at = ? WHERE stall_id = 's01'")
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
    const admin = await createSession(env.DB, { kind: 'admin', username: 'hoi' }, Date.now());
    const adminAsVendor = '__Host-sb_vendor=' + tokenOf(admin.cookie);
    for (const cookie of [undefined, '__Host-sb_vendor=made-up-token-made-up-token', 'sb_vendor=' + tokenOf(good), expired, adminAsVendor]) {
      const me = await call(env, 'GET', '/api/vendor/me', { cookie });
      expect(me.status).toBe(401);
      expect(await errorOf(me)).toEqual({ code: 'unauthorized', message: SIGN_IN_AGAIN });
      const send = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '2' } });
      expect(send.status).toBe(401);
      expect((await errorOf(send)).code).toBe('unauthorized');
    }
    expect(await count('SELECT COUNT(*) AS n FROM messages')).toBe(0);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: good })).status).toBe(200);
  });

  test('GET /me returns the stall, today\'s thread oldest first and the latest status', async () => {
    const cookie = await signInVendor(env, 's05');
    await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '1' } });
    await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '2' } });
    const res = await call(env, 'GET', '/api/vendor/me', { cookie });
    expect(res.status).toBe(200);
    const me: VendorMe = await res.json();
    expect(me.stall.id).toBe('s05');
    expect(me.thread.map((m) => m.text)).toEqual(['1', '2']);
    expect(me.thread[1]).toMatchObject({ stallId: 's05', channel: 'web', reply: expect.stringMatching(/^Đã ghi: HẾT HÀNG/) });
    expect(me.latest?.status).toBe('sold_out');
    expect(me.demoNow).toBeNull();
    expect(Math.abs(Date.parse(me.serverNow) - Date.now())).toBeLessThan(5000);
  });

  test('the thread holds only this stall\'s messages of the Vietnam day of the service clock, at most 50', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T05:00:00.000Z')]); // 12:00 on 23 Nov in Vietnam
    const cookie = await signInVendor(env, 's05');
    const ins = env.DB.prepare('INSERT INTO messages (id, stall_id, channel, text, parsed_kind, reply, at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const rows = [
      ins.bind('yesterday', 's05', 'web', 'yesterday', 'unknown', 'r', '2026-11-22T16:59:59.999Z'), // 23:59 on 22 Nov
      ins.bind('tomorrow', 's05', 'web', 'tomorrow', 'unknown', 'r', '2026-11-23T17:00:00.000Z'), // 00:00 on 24 Nov
      ins.bind('other-stall', 's01', 'web', 'other', 'unknown', 'r', '2026-11-23T03:00:00.000Z'),
      ins.bind('midnight', 's05', 'zalo_sim', 'midnight', 'unknown', 'r', '2026-11-22T17:00:00.000Z'), // 00:00 on 23 Nov
    ];
    for (let i = 0; i < 55; i++) {
      const at = new Date(Date.parse('2026-11-23T04:00:00.000Z') + i * 1000).toISOString();
      rows.push(ins.bind(`m${i}`, 's05', 'web', `t${i}`, 'unknown', 'r', at));
    }
    await env.DB.batch(rows);
    const me: VendorMe = await (await call(env, 'GET', '/api/vendor/me', { cookie })).json();
    expect(me.demoNow).toBe('2026-11-23T05:00:00.000Z');
    expect(me.serverNow).toBe('2026-11-23T05:00:00.000Z');
    expect(me.thread).toHaveLength(50);
    expect(me.thread.map((m) => m.id)).toEqual(Array.from({ length: 50 }, (_, i) => `m${i + 5}`));

    await env.DB.prepare("DELETE FROM messages WHERE id LIKE 'm%' AND id != 'midnight'").run();
    const few: VendorMe = await (await call(env, 'GET', '/api/vendor/me', { cookie })).json();
    expect(few.thread.map((m) => m.id)).toEqual(['midnight']);
    expect(few.thread[0].channel).toBe('zalo_sim');
  });

  test('logout ends the session', async () => {
    const cookie = await signInVendor(env, 's05');
    const res = await call(env, 'POST', '/api/vendor/logout', { cookie, body: {} });
    expect(res.status).toBe(200);
    const cleared = res.headers.get('Set-Cookie')!;
    expect(cleared).toMatch(/^__Host-sb_vendor=; /);
    expect(cleared).toContain('Max-Age=0');
    expect(await count('SELECT COUNT(*) AS n FROM sessions')).toBe(0);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie })).status).toBe(401);
    // logging out again, or with no cookie, is harmless
    expect((await call(env, 'POST', '/api/vendor/logout', { cookie, body: {} })).status).toBe(200);
    expect((await call(env, 'POST', '/api/vendor/logout', { body: {} })).status).toBe(200);
  });
});

describe('building blocks', () => {
  test('an admin session gets a 12-hour __Host-sb_admin cookie', async () => {
    const { cookie } = await createSession(env.DB, { kind: 'admin', username: 'hoi' }, Date.now());
    expect(cookie).toMatch(/^__Host-sb_admin=[\w-]{20,}; /);
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=43200']) expect(cookie).toContain(part);
    const row = await env.DB.prepare('SELECT kind, username, stall_id FROM sessions').first();
    expect(row).toEqual({ kind: 'admin', username: 'hoi', stall_id: null });
  });

  test('endVendorSessions ends every session of that stall and no other', async () => {
    const a = await signInVendor(env, 's05');
    const b = await signInVendor(env, 's05');
    const other = await signInVendor(env, 's01', '111111');
    await env.DB.batch([endVendorSessions(env.DB, 's05')]);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: a })).status).toBe(401);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: b })).status).toBe(401);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: other })).status).toBe(200);
  });

  test('hitLimit allows the limit within a window, then refuses until the window has passed', async () => {
    const now = Date.parse('2026-11-23T01:00:00.000Z');
    for (let i = 0; i < 3; i++) expect(await hitLimit(env.DB, 'k', 3, 60, now + i)).toBe(true);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 10)).toBe(false);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 59_000)).toBe(false);
    expect(await hitLimit(env.DB, 'other', 3, 60, now + 59_000)).toBe(true);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 60_000)).toBe(true);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 61_000)).toBe(true);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 62_000)).toBe(true);
    expect(await hitLimit(env.DB, 'k', 3, 60, now + 63_000)).toBe(false);
  });

  test('clientKey is the SHA-256 of the client address, or of "local"', async () => {
    const withIp = (ip?: string) =>
      new Request('http://test.local/', { headers: ip ? { 'CF-Connecting-IP': ip } : {} });
    expect(await clientKey(withIp('203.0.113.7'))).toBe(await sha256Hex('203.0.113.7'));
    expect(await clientKey(withIp('203.0.113.8'))).not.toBe(await clientKey(withIp('203.0.113.7')));
    expect(await clientKey(withIp())).toBe(await sha256Hex('local'));
  });
});

describe('the vendor edits the stall alone (note B5)', () => {
  const version = async () => ((await (await call(env, 'GET', '/api/snapshot')).json()) as Snapshot).version;

  test('a new price goes live at once, dated today, and the association sees it logged as approved', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T01:00:00.000Z')]);
    const cookie = await signInVendor(env, 's05');
    const before = await version();
    const res = await call(env, 'PUT', '/api/vendor/dishes/pho-chay/price', { cookie, body: { min: 45, max: 50 } });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ dish: { id: 'pho-chay', nameVi: 'Phở chay', price: { min: 45, max: 50 } } });
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.version).toBe(before + 1);
    expect(snap.dishes.find((d) => d.id === 'pho-chay')?.price).toEqual({ min: 45, max: 50, confirmedOn: '2026-11-23', source: 'Chủ quán tự sửa' });
    const log = await env.DB.prepare('SELECT dish_id, category, source, status, resolved_by FROM corrections').all();
    expect(log.results).toEqual([{ dish_id: 'pho-chay', category: 'price', source: 'vendor', status: 'approved', resolved_by: 'chủ quán' }]);
  });

  test("a vendor cannot price another stall's dish, nor a price out of range", async () => {
    const cookie = await signInVendor(env, 's05');
    expect((await call(env, 'PUT', '/api/vendor/dishes/pho-bo/price', { cookie, body: { min: 1 } })).status).toBe(404);
    const bad = await call(env, 'PUT', '/api/vendor/dishes/pho-chay/price', { cookie, body: { min: 60, max: 50 } });
    expect(bad.status).toBe(400);
    expect((await errorOf(bad)).message).toBe('Giá cao nhất phải không nhỏ hơn giá thấp nhất.');
    expect(await count('SELECT COUNT(*) AS n FROM corrections')).toBe(0);
    expect((await call(env, 'PUT', '/api/vendor/dishes/pho-chay/price', { body: { min: 45 } })).status).toBe(401);
  });

  test('a vendor confirms what a dish contains: live at once, logged for the association, shown in "me"', async () => {
    await ensureSeeded(env);
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T01:00:00.000Z')]);
    const cookie = await signInVendor(env, 's05');
    let me: VendorMe = await (await call(env, 'GET', '/api/vendor/me', { cookie })).json();
    const before = me.dishes?.find((d) => d.id === 'pho-chay')?.facts;
    expect(before?.stallConfirmedOn).toBeUndefined();
    expect(before?.ingredients.length).toBeGreaterThan(0);
    const version0 = await version();
    const res = await call(env, 'POST', '/api/vendor/dishes/pho-chay/confirm', { cookie, body: {} });
    expect(res.status).toBe(200);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.version).toBe(version0 + 1);
    const dish = snap.dishes.find((d) => d.id === 'pho-chay');
    expect(dish && [dish.vendorConfirmedOn, dish.stallConfirmedOn]).toEqual(['2026-11-23', '2026-11-23']);
    const log = await env.DB.prepare('SELECT dish_id, category, source, status, text FROM corrections').all();
    expect(log.results).toEqual([{ dish_id: 'pho-chay', category: 'ingredients', source: 'vendor', status: 'approved', text: 'Chủ quán xác nhận thành phần Phở chay là đúng' }]);
    me = await (await call(env, 'GET', '/api/vendor/me', { cookie })).json();
    expect(me.dishes?.find((d) => d.id === 'pho-chay')?.facts?.stallConfirmedOn).toBe('2026-11-23');
    // Only the stall's own dishes, and only when signed in.
    expect((await call(env, 'POST', '/api/vendor/dishes/pho-bo/confirm', { cookie, body: {} })).status).toBe(404);
    expect((await call(env, 'POST', '/api/vendor/dishes/pho-chay/confirm', { body: {} })).status).toBe(401);
  });

  test('new hours go live at once; ending before opening is refused', async () => {
    const cookie = await signInVendor(env, 's05');
    const bad = await call(env, 'PUT', '/api/vendor/hours', { cookie, body: { opens: '12:00', usuallyEndsBy: '06:00' } });
    expect(bad.status).toBe(400);
    const res = await call(env, 'PUT', '/api/vendor/hours', { cookie, body: { opens: '06:30', usuallyEndsBy: '13:00' } });
    expect(res.status).toBe(200);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    const pattern = snap.stalls.find((s) => s.id === 's05')?.pattern;
    expect(pattern && [pattern.opens, pattern.usuallyEndsBy]).toEqual(['06:30', '13:00']);
    expect(await count("SELECT COUNT(*) AS n FROM corrections WHERE category = 'hours' AND status = 'approved'")).toBe(1);
  });

  test('an ingredient change waits for the association, shows in "me", and changes nothing visitors see', async () => {
    const cookie = await signInVendor(env, 's05');
    const before = await version();
    const res = await call(env, 'POST', '/api/vendor/changes', { cookie, body: { text: 'nước dùng có thêm nấm', dishId: 'pho-chay' } });
    expect(res.status).toBe(201);
    const row = await env.DB.prepare('SELECT dish_id, category, source, status FROM corrections').first();
    expect(row).toEqual({ dish_id: 'pho-chay', category: 'ingredients', source: 'vendor', status: 'pending' });
    expect(await version()).toBe(before);
    const me: VendorMe = await (await call(env, 'GET', '/api/vendor/me', { cookie })).json();
    expect(me.pending?.map((p) => [p.dishId, p.text])).toEqual([['pho-chay', 'nước dùng có thêm nấm']]);
    expect(me.dishes?.map((d) => d.id)).toEqual(['com-chay', 'pho-chay']);
    expect((await call(env, 'POST', '/api/vendor/changes', { cookie, body: { text: 'x', dishId: 'pho-bo' } })).status).toBe(400);
    expect((await call(env, 'POST', '/api/vendor/changes', { cookie, body: { text: '  ' } })).status).toBe(400);
  });
});
