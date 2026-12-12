// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { DEFAULT_TOUR } from '../src/domain/tour';
import type { Snapshot } from '../src/shared/api';
import { setPin } from './auth';
import { setDemoNowStmt } from './clock';
import type { Env } from './env';
import { hashSecret } from './password';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin, signInVendor } from './testing';
import type { BookingRequest } from '../src/domain/types';
import type { AdminCorrection, AdminOverview, ApiErrorBody } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
});
afterEach(async () => {
  await dispose();
});

const HOUR_MS = 3_600_000;
const WRONG_LOGIN = 'Tên đăng nhập hoặc mật khẩu chưa đúng.';
const LOCKED = 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.';
const SIGN_IN_AGAIN = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';
const DEMO_NOW = '2026-11-23T00:40:00.000Z'; // 07:40 on 23/11 in Vietnam

async function errorOf(res: Response): Promise<ApiErrorBody['error']> {
  const body: ApiErrorBody = await res.json();
  return body.error;
}
async function count(sql: string, ...args: unknown[]): Promise<number> {
  const row = await env.DB.prepare(sql).bind(...args).first<{ n: number }>();
  return row?.n ?? 0;
}
function login(body: unknown): Promise<Response> {
  return call(env, 'POST', '/api/admin/login', { body });
}
async function addAdmin(password = 'test-password'): Promise<void> {
  const { hash, salt } = await hashSecret(password);
  await env.DB.prepare("INSERT OR REPLACE INTO admins (username, password_hash, salt, failed_attempts, locked_until, role) VALUES ('hoi', ?, ?, 0, NULL, 'manager')")
    .bind(hash, salt)
    .run();
}
async function overview(cookie: string): Promise<AdminOverview> {
  const res = await call(env, 'GET', '/api/admin/overview', { cookie });
  expect(res.status).toBe(200);
  return res.json();
}
async function addCorrection(id: string, status: AdminCorrection['status'] = 'pending'): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at) VALUES (?, 's01', 'pho-bo', 'Giá nay 55k', 'price', 'visitor', ?, ?)",
  ).bind(id, status, DEMO_NOW).run();
}
async function addBooking(id: string, date: string): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO bookings (id, date, slot, group_size, contact_name, contact, diet_note, status, created_at) VALUES (?, ?, '08:30', 4, 'Alex', 'alex@example.com', '', 'pending', ?)",
  ).bind(id, date, DEMO_NOW).run();
}

describe('access', () => {
  test('every admin route refuses a visitor and a vendor session', async () => {
    const vendor = await signInVendor(env, 's05');
    const routes = [
      ['GET', '/api/admin/overview'], ['GET', '/api/admin/me'], ['POST', '/api/admin/logout'],
      ['POST', '/api/admin/corrections/x'], ['POST', '/api/admin/bookings/x'],
    ] as const;
    for (const [m, p] of routes) {
      const visitor = await call(env, m, p, { body: {} });
      expect(visitor.status).toBe(401);
      expect(await errorOf(visitor)).toEqual({ code: 'unauthorized', message: SIGN_IN_AGAIN });
      expect((await call(env, m, p, { body: {}, cookie: vendor })).status).toBe(401);
      // A vendor token sent under the admin cookie's name is not an admin session either.
      expect((await call(env, m, p, { body: {}, cookie: vendor.replace('__Host-sb_vendor', '__Host-sb_admin') })).status).toBe(401);
    }
  });

  test('an expired admin session is refused', async () => {
    const admin = await signInAdmin(env);
    await env.DB.prepare('UPDATE sessions SET expires_at = ?').bind(new Date(Date.now() - 1000).toISOString()).run();
    expect((await call(env, 'GET', '/api/admin/me', { cookie: admin })).status).toBe(401);
  });
});

describe('sign-in', () => {
  test('the right password signs in for 12 hours; five wrong ones lock the account', async () => {
    await addAdmin();
    const res = await login({ username: 'hoi', password: 'test-password' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ username: 'hoi' });
    const cookie = res.headers.get('Set-Cookie')!;
    expect(cookie).toMatch(/^__Host-sb_admin=[\w-]{20,}; /);
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=43200']) expect(cookie).toContain(part);
    const session = await env.DB.prepare("SELECT username, stall_id, expires_at FROM sessions WHERE kind = 'admin'")
      .first<{ username: string; stall_id: string | null; expires_at: string }>();
    expect(session).toMatchObject({ username: 'hoi', stall_id: null });
    expect(Math.abs(Date.parse(session!.expires_at) - (Date.now() + 12 * HOUR_MS))).toBeLessThan(10_000);
    const me = await call(env, 'GET', '/api/admin/me', { cookie: cookie.split(';')[0] });
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ username: 'hoi', role: 'manager' });

    for (let i = 0; i < 5; i++) {
      const wrong = await login({ username: 'hoi', password: 'wrong-password' });
      expect(wrong.status).toBe(401);
      expect(await errorOf(wrong)).toEqual({ code: 'unauthorized', message: WRONG_LOGIN });
    }
    const locked = await login({ username: 'hoi', password: 'test-password' });
    expect(locked.status).toBe(423);
    expect(await errorOf(locked)).toEqual({ code: 'locked', message: LOCKED });
    expect(locked.headers.get('Set-Cookie')).toBeNull();
    const row = await env.DB.prepare("SELECT locked_until FROM admins WHERE username = 'hoi'").first<{ locked_until: string }>();
    expect(Math.abs(Date.parse(row!.locked_until) - (Date.now() + 15 * 60_000))).toBeLessThan(10_000);
  });

  test('a right password before the limit clears the count; a lock that has run out lets the right password in', async () => {
    await addAdmin();
    for (let i = 0; i < 4; i++) await login({ username: 'hoi', password: 'nope-nope-nope' });
    expect((await login({ username: 'hoi', password: 'test-password' })).status).toBe(200);
    expect(await count("SELECT failed_attempts AS n FROM admins WHERE username = 'hoi'")).toBe(0);

    await env.DB.prepare("UPDATE admins SET failed_attempts = 5, locked_until = ? WHERE username = 'hoi'")
      .bind(new Date(Date.now() - 1000).toISOString()).run();
    expect((await login({ username: 'hoi', password: 'test-password' })).status).toBe(200);
  });

  test('five wrong passwords sent at once cannot slip in a sixth try', async () => {
    await addAdmin();
    await Promise.all(Array.from({ length: 5 }, () => login({ username: 'hoi', password: 'wrong-password' })));
    expect((await login({ username: 'hoi', password: 'test-password' })).status).toBe(423);
  });

  test('an unknown username gets the same answer as a wrong password, and creates nothing', async () => {
    await addAdmin();
    const res = await login({ username: 'admin', password: 'test-password' });
    expect(res.status).toBe(401);
    expect(await errorOf(res)).toEqual({ code: 'unauthorized', message: WRONG_LOGIN });
    expect(await count('SELECT COUNT(*) AS n FROM admins')).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM sessions')).toBe(0);
  });

  test('a malformed sign-in body is a 400', async () => {
    await addAdmin();
    for (const body of [{}, { username: 'hoi' }, { username: 'hoi', password: 5 }, { username: 'hoi', password: 'x'.repeat(1001) }, '[]']) {
      const res = await login(body);
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe('invalid');
    }
    expect(await count("SELECT failed_attempts AS n FROM admins WHERE username = 'hoi'")).toBe(0);
  });

  test('signing out ends the session and clears the cookie', async () => {
    const admin = await signInAdmin(env);
    const res = await call(env, 'POST', '/api/admin/logout', { cookie: admin, body: {} });
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toMatch(/^__Host-sb_admin=; .*Max-Age=0/);
    expect(await count("SELECT COUNT(*) AS n FROM sessions WHERE kind = 'admin'")).toBe(0);
    expect((await call(env, 'GET', '/api/admin/me', { cookie: admin })).status).toBe(401);
  });
});

describe('overview', () => {
  test('the overview holds unlisted stalls, all corrections, bookings, outbox and threads', async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, DEMO_NOW)]);
    await env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'").run();
    const vendor = await signInVendor(env, 's05');
    expect((await call(env, 'POST', '/api/vendor/messages', { cookie: vendor, body: { text: '2' } })).status).toBe(200);
    expect((await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', dishId: 'pho-bo', text: 'Giá nay 55k', category: 'price' } })).status).toBe(201);
    await addCorrection('c-old', 'rejected');
    const booked = await call(env, 'POST', '/api/bookings', {
      body: { date: '2026-11-26', slot: '08:30', groupSize: 4, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' },
    });
    expect(booked.status).toBe(201);
    const admin = await signInAdmin(env);

    const o = await overview(admin);
    expect(o.serverNow).toBe(DEMO_NOW);
    expect(o.demoNow).toBe(DEMO_NOW);
    expect(o.stalls).toHaveLength(8);
    expect(o.stalls.map((s) => s.number)).toEqual([...o.stalls.map((s) => s.number)].sort((a, b) => a - b));
    expect(o.stalls.find((s) => s.id === 's02')).toMatchObject({ listed: false, hasPin: false });
    expect(o.stalls.find((s) => s.id === 's05')).toMatchObject({ hasPin: true });
    expect(o.stalls.filter((s) => s.hasPin).map((s) => s.id)).toEqual(['s05']);
    for (const s of o.stalls) expect(Number.isNaN(Date.parse(s.updatedAt))).toBe(false);
    expect(o.dishes.some((d) => d.stallId === 's02')).toBe(true);
    expect(o.dishes.find((d) => d.id === 'pho-bo')?.updatedAt).toEqual(expect.any(String));
    expect(o.latestUpdates).toEqual([{ stallId: 's05', status: 'sold_out', at: DEMO_NOW, source: 'vendor' }]);
    expect(o.corrections).toHaveLength(2);
    expect(o.corrections.find((c) => c.source === 'visitor' && c.status === 'pending')).toMatchObject({
      stallId: 's01', dishId: 'pho-bo', text: 'Giá nay 55k', category: 'price', createdAt: DEMO_NOW,
    });
    expect(o.bookings).toEqual([await booked.json()]);
    expect(o.outbox).toHaveLength(1);
    expect(o.outbox[0]).toMatchObject({ channel: 'zalo', recipient: 'association', text: 'Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex' });
    expect(o.threads).toHaveLength(1);
    expect(o.threads[0]).toMatchObject({ stallId: 's05', channel: 'web', text: '2' });
  });

  test('a correction without a dish or category leaves those fields out', async () => {
    await env.DB.prepare(
      "INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at) VALUES ('r1', 's03', NULL, 'Nghỉ thứ hai', NULL, 'regular', 'pending', ?)",
    ).bind(DEMO_NOW).run();
    const [c] = (await overview(await signInAdmin(env))).corrections;
    expect(c).toEqual({ id: 'r1', stallId: 's03', text: 'Nghỉ thứ hai', source: 'regular', status: 'pending', createdAt: DEMO_NOW });
  });

  test('threads hold the newest 200 messages and the outbox the newest 100, oldest first', async () => {
    const at = (i: number) => new Date(Date.parse(DEMO_NOW) + i * 1000).toISOString();
    const writes: D1PreparedStatement[] = [];
    for (let i = 0; i < 210; i++) {
      writes.push(env.DB.prepare("INSERT INTO messages (id, stall_id, channel, text, parsed_kind, reply, at) VALUES (?, 's01', 'web', ?, 'unknown', '', ?)")
        .bind(`m${String(i)}`, String(i), at(i)));
    }
    for (let i = 0; i < 110; i++) {
      writes.push(env.DB.prepare("INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES (?, 'zalo', 'association', ?, ?)")
        .bind(`o${String(i)}`, String(i), at(i)));
    }
    await env.DB.batch(writes);
    const o = await overview(await signInAdmin(env));
    expect(o.threads).toHaveLength(200);
    expect(o.threads[0].id).toBe('m10');
    expect(o.threads.at(-1)?.id).toBe('m209');
    expect(o.outbox).toHaveLength(100);
    expect(o.outbox[0].id).toBe('o10');
    expect(o.outbox.at(-1)?.id).toBe('o109');
  });

  test('loading the overview deletes tour requests more than 30 days past their date', async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, DEMO_NOW)]);
    await addBooking('kept', '2026-10-24');
    await addBooking('gone', '2026-10-23');
    await addBooking('future', '2026-11-26');
    const o = await overview(await signInAdmin(env));
    expect(o.bookings.map((b) => b.id).sort()).toEqual(['future', 'kept']);
    expect(await count("SELECT COUNT(*) AS n FROM bookings WHERE id = 'gone'")).toBe(0);
  });

  test('the 30 days count from the Vietnam date, not the UTC date', async () => {
    // 23:30 UTC on 22/11 is already 23/11 in Vietnam.
    await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-22T17:30:00.000Z')]);
    await addBooking('kept', '2026-10-24');
    await addBooking('gone', '2026-10-23');
    const o = await overview(await signInAdmin(env));
    expect(o.bookings.map((b) => b.id)).toEqual(['kept']);
  });
});

describe('corrections', () => {
  test('rejecting stamps who and when; undo clears it; an approved item cannot go back to pending', async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, DEMO_NOW)]);
    await addCorrection('c1');
    const admin = await signInAdmin(env);

    const rejected = await call(env, 'POST', '/api/admin/corrections/c1', { cookie: admin, body: { status: 'rejected' } });
    expect(rejected.status).toBe(200);
    expect(await rejected.json()).toMatchObject({ id: 'c1', status: 'rejected', resolvedBy: 'hoi', resolvedAt: DEMO_NOW });
    expect(await env.DB.prepare("SELECT resolved_by, resolved_at FROM corrections WHERE id = 'c1'").first())
      .toEqual({ resolved_by: 'hoi', resolved_at: DEMO_NOW });

    const undone = await call(env, 'POST', '/api/admin/corrections/c1', { cookie: admin, body: { status: 'pending' } });
    expect(undone.status).toBe(200);
    const body: AdminCorrection = await undone.json();
    expect(body.status).toBe('pending');
    expect(body).not.toHaveProperty('resolvedBy');
    expect(body).not.toHaveProperty('resolvedAt');
    expect(await env.DB.prepare("SELECT resolved_by, resolved_at FROM corrections WHERE id = 'c1'").first())
      .toEqual({ resolved_by: null, resolved_at: null });

    await env.DB.prepare("UPDATE corrections SET status = 'approved', resolved_by = 'hoi', resolved_at = ? WHERE id = 'c1'").bind(DEMO_NOW).run();
    for (const status of ['pending', 'rejected']) {
      const res = await call(env, 'POST', '/api/admin/corrections/c1', { cookie: admin, body: { status } });
      expect(res.status).toBe(409);
      expect((await errorOf(res)).code).toBe('conflict');
    }
    expect(await env.DB.prepare("SELECT status FROM corrections WHERE id = 'c1'").first()).toEqual({ status: 'approved' });
  });

  test('deciding a correction does not change what visitors see', async () => {
    await addCorrection('c1');
    const admin = await signInAdmin(env);
    const version = () => env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>();
    const before = await version();
    await call(env, 'POST', '/api/admin/corrections/c1', { cookie: admin, body: { status: 'rejected' } });
    expect(await version()).toEqual(before);
  });
});

describe('bookings', () => {
  test('confirming a tour request shows in the visitor\'s GET /api/bookings/:id', async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, DEMO_NOW)]);
    const made = await call(env, 'POST', '/api/bookings', {
      body: { date: '2026-11-26', slot: '08:30', groupSize: 3, contactName: 'Linh', contact: 'l@x.vn', dietNote: 'chay' },
    });
    const { id }: BookingRequest = await made.json();
    const admin = await signInAdmin(env);

    for (const status of ['confirmed', 'declined', 'pending', 'confirmed'] as const) {
      const res = await call(env, 'POST', `/api/admin/bookings/${id}`, { cookie: admin, body: { status } });
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ id, status, contactName: 'Linh', groupSize: 3 });
    }
    const seen: BookingRequest = await (await call(env, 'GET', `/api/bookings/${id}`)).json();
    expect(seen.status).toBe('confirmed');
  });
});

test('an unknown id is 404 and a bad status is 400', async () => {
  await addCorrection('c1');
  await addBooking('b1', '2026-11-26');
  const admin = await signInAdmin(env);
  for (const path of ['/api/admin/corrections/nope', '/api/admin/bookings/nope']) {
    const status = path.includes('corrections') ? 'rejected' : 'confirmed';
    const res = await call(env, 'POST', path, { cookie: admin, body: { status } });
    expect(res.status).toBe(404);
    expect((await errorOf(res)).code).toBe('not_found');
  }
  const bad: [string, unknown][] = [
    ['/api/admin/corrections/c1', { status: 'approved' }],
    ['/api/admin/corrections/c1', { status: 'confirmed' }],
    ['/api/admin/corrections/c1', {}],
    ['/api/admin/corrections/c1', '[]'],
    ['/api/admin/bookings/b1', { status: 'rejected' }],
    ['/api/admin/bookings/b1', { status: 7 }],
    ['/api/admin/bookings/b1', 'not json'],
  ];
  for (const [path, body] of bad) {
    const res = await call(env, 'POST', path, { cookie: admin, body });
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe('invalid');
  }
  expect(await env.DB.prepare("SELECT status FROM corrections WHERE id = 'c1'").first()).toEqual({ status: 'pending' });
  expect(await env.DB.prepare("SELECT status FROM bookings WHERE id = 'b1'").first()).toEqual({ status: 'pending' });
});

test('a stall that has a PIN row with no PIN is not counted as having one', async () => {
  await setPin(env.DB, 's03', '123456');
  await env.DB.prepare("UPDATE vendor_access SET pin_hash = NULL WHERE stall_id = 's03'").run();
  const o = await overview(await signInAdmin(env));
  expect(o.stalls.find((s) => s.id === 's03')?.hasPin).toBe(false);
});

describe('dashboard and asking a vendor', () => {
  beforeEach(async () => {
    await env.DB.batch([setDemoNowStmt(env.DB, DEMO_NOW)]);
  });

  test('the overview carries a dashboard with seven days of card views after posts', async () => {
    expect((await call(env, 'POST', '/api/card-views', { body: { stallId: 's01' } })).status).toBe(204);
    expect((await call(env, 'POST', '/api/card-views', { body: { stallId: 's02' } })).status).toBe(204);
    await env.DB.prepare("INSERT INTO card_views (day, stall_id, count) VALUES ('2026-11-17', 's01', 5), ('2026-11-16', 's01', 9)").run();
    const o = await overview(await signInAdmin(env));
    expect(o.dashboard.cardViews).toEqual({ total: 7, byDay: [{ day: '2026-11-17', count: 5 }, { day: '2026-11-23', count: 2 }] });
    expect(o.dashboard.freshness).toHaveLength(o.stalls.filter((s) => s.listed).length);
    expect(o.dashboard.unconfirmed).toBe(o.dashboard.freshness.length);
  });
  test('a vendor update moves a stall from unconfirmed to confirmed open', async () => {
    const vendor = await signInVendor(env, 's05');
    expect((await call(env, 'POST', '/api/vendor/messages', { cookie: vendor, body: { text: '1' } })).status).toBe(200);
    const o = await overview(await signInAdmin(env));
    expect(o.dashboard.confirmedOpen).toBe(1);
    expect(o.dashboard.freshness.find((f) => f.stallId === 's05')?.status).toBe('open');
  });
  test('ask queues an outbox message with the default text and returns 201', async () => {
    const admin = await signInAdmin(env);
    const res = await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie: admin, body: {} });
    expect(res.status).toBe(201);
    const { id }: { id: string } = await res.json();
    expect(await env.DB.prepare('SELECT * FROM outbox WHERE id = ?').bind(id).first()).toMatchObject({
      channel: 'zalo', recipient: 'zalo-sim-s05', created_at: DEMO_NOW,
      text: 'Hội ẩm thực hỏi: hôm nay quán có mở không ạ? Trả lời 1 (mở), 2 (hết hàng) hoặc 3 (nghỉ).',
    });
  });
  test('ask uses the text it is given, and refuses a text that is not a string', async () => {
    const admin = await signInAdmin(env);
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie: admin, body: { text: ' Cô ơi, hôm nay mở không ạ? ' } })).status).toBe(201);
    expect((await env.DB.prepare('SELECT text FROM outbox ORDER BY rowid DESC LIMIT 1').first<{ text: string }>())?.text).toBe('Cô ơi, hôm nay mở không ạ?');
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie: admin, body: { text: 5 } })).status).toBe(400);
  });
  test('ask for an unknown stall is 404', async () => {
    const admin = await signInAdmin(env);
    expect((await call(env, 'POST', '/api/admin/stalls/nope/ask', { cookie: admin, body: {} })).status).toBe(404);
  });
  test('ask without an admin session, or with a vendor one, is 401', async () => {
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { body: {} })).status).toBe(401);
    const vendor = await signInVendor(env, 's05');
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie: vendor, body: {} })).status).toBe(401);
    expect(await count('SELECT COUNT(*) AS n FROM outbox')).toBe(0);
  });
});

describe('the tour editor (FR-19)', () => {
  test('the association changes the tour; the snapshot and the overview show it', async () => {
    const admin = await signInAdmin(env);
    const tour = { ...DEFAULT_TOUR, startTime: '09:00', maxGroup: 6, seatsPerDay: 12, price: 750, pricePer: 'group' as const, stops: [{ stallId: 's01', note: { en: 'Beef noodle soup', vi: 'Phở bò' } }] };
    const res = await call(env, 'PUT', '/api/admin/tour', { cookie: admin, body: { tour } });
    expect(res.status).toBe(200);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.tour).toEqual(tour);
    const overview: AdminOverview = await (await call(env, 'GET', '/api/admin/overview', { cookie: admin })).json();
    expect(overview.tour).toEqual(tour);
  });

  test('a broken tour, an unknown stop or a repeated stop is refused and nothing changes', async () => {
    const admin = await signInAdmin(env);
    const bad = [
      { ...DEFAULT_TOUR, startTime: '25:00' },
      { ...DEFAULT_TOUR, minGroup: 5, maxGroup: 2 },
      { ...DEFAULT_TOUR, weekdays: [] },
      { ...DEFAULT_TOUR, stops: [{ stallId: 'nope', note: { en: 'x', vi: 'x' } }] },
      { ...DEFAULT_TOUR, stops: [{ stallId: 's01', note: { en: 'x', vi: 'x' } }, { stallId: 's01', note: { en: 'y', vi: 'y' } }] },
    ];
    for (const tour of bad) expect((await call(env, 'PUT', '/api/admin/tour', { cookie: admin, body: { tour } })).status).toBe(400);
    const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
    expect(snap.tour?.startTime).toBe(DEFAULT_TOUR.startTime);
  });

  test('only the association can change it', async () => {
    expect((await call(env, 'PUT', '/api/admin/tour', { body: { tour: DEFAULT_TOUR } })).status).toBe(401);
  });
});
