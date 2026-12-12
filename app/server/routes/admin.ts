import { Hono, type Context } from 'hono';
import type { BookingRequest, Correction } from '../../src/domain/types';
import { buildDashboard } from '../../src/domain/dashboard';
import { vnDate } from '../../src/domain/time';
import type { AdminAccount, AdminCorrection, AdminDish, AdminOverview, AdminStall, OutboxMessage, ThreadMessage } from '../../src/shared/api';
import { isRole } from '../../src/domain/accounts';
import { audit } from '../audit';
import { checkAdminPassword, createSession, endSession, requireAdmin, requireManager } from '../auth';
import { cardViewRowsSince } from '../cardViews';
import { getDemoNow, serviceNow, setDemoNowStmt } from '../clock';
import { bumpVersion, latestUpdates, rowToBooking, rowToDish, rowToStall, type BookingRow } from '../db';
import type { Env } from '../env';
import { fail, readBody as readBodyOf } from '../http';
import { datasetFor, ensureSeeded, seedDatabase } from '../seed';
import { readTour } from '../settings';
import { askStops, decisionNotices, toCheck, type CheckRow } from '../tourChecks';
import { receiveSms, receiveZaloEvent, sendZaloReply, simulatedEvent } from '../zalo';
import { isTourConfig, type TourConfig } from '../../src/domain/tour';
import { toRegistration } from './registrations';

type C = Context<{ Bindings: Env }>;

const BAD_BODY = 'Dữ liệu gửi lên chưa đúng.';
const MAX_USERNAME = 64;
const MAX_PASSWORD = 1000;
const THREAD_LIMIT = 200;
const OUTBOX_LIMIT = 100;
/** Tour requests are deleted once their date is more than this many days before today (spec §5.4). */
const KEEP_BOOKING_DAYS = 30;
const DAY_MS = 86_400_000;
/** The dashboard shows the card views of today and the six days before. */
const CARD_VIEW_DAYS = 7;
const ASK_TEXT = 'Hội ẩm thực hỏi: hôm nay quán có mở không ạ? Trả lời 1 (mở), 2 (hết hàng) hoặc 3 (nghỉ).';
const MAX_ASK = 500;

const CORRECTION_STATUSES: readonly string[] = ['rejected', 'pending'];
const BOOKING_STATUSES: readonly string[] = ['confirmed', 'declined', 'pending'];

export const adminRoutes = new Hono<{ Bindings: Env }>();

const readBody = (c: C) => readBodyOf(c, BAD_BODY);

interface CorrectionRow {
  id: string; stall_id: string; dish_id: string | null; text: string; category: Correction['category'] | null;
  source: Correction['source']; status: Correction['status']; created_at: string; resolved_at: string | null; resolved_by: string | null;
}
function toCorrection(r: CorrectionRow): AdminCorrection {
  const c: AdminCorrection = { id: r.id, stallId: r.stall_id, text: r.text, source: r.source, status: r.status, createdAt: r.created_at };
  if (r.dish_id !== null) c.dishId = r.dish_id;
  if (r.category !== null) c.category = r.category;
  if (r.resolved_at !== null) c.resolvedAt = r.resolved_at;
  if (r.resolved_by !== null) c.resolvedBy = r.resolved_by;
  return c;
}

adminRoutes.post('/admin/login', async (c) => {
  const { username, password } = await readBody(c);
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > MAX_USERNAME || password.length > MAX_PASSWORD) {
    fail(400, 'invalid', 'Nhập tên đăng nhập và mật khẩu.');
  }
  const who = await checkAdminPassword(c.env.DB, username, password, Date.now());
  await c.env.DB.prepare('UPDATE admins SET last_sign_in = ? WHERE username = ?').bind(new Date().toISOString(), who).run();
  const { cookie } = await createSession(c.env.DB, { kind: 'admin', username: who }, Date.now());
  c.header('Set-Cookie', cookie);
  return c.json({ username: who });
});

adminRoutes.post('/admin/logout', async (c) => {
  await requireAdmin(c);
  const { cookie } = await endSession(c.env.DB, c.req.raw, 'admin');
  c.header('Set-Cookie', cookie);
  return c.json({ ok: true });
});

adminRoutes.get('/admin/me', async (c) => c.json(await requireAdmin(c)));

adminRoutes.get('/admin/overview', async (c) => {
  const { username, role } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const now = await serviceNow(db);
  // Vietnam keeps one offset all year, so 30 × 24 h back is exactly 30 Vietnam days back.
  const oldestKept = vnDate(new Date(now.getTime() - KEEP_BOOKING_DAYS * DAY_MS));
  await db.batch([
    db.prepare('DELETE FROM tour_checks WHERE booking_id IN (SELECT id FROM bookings WHERE date < ?)').bind(oldestKept),
    db.prepare('DELETE FROM bookings WHERE date < ?').bind(oldestKept),
  ]);

  const [stalls, dishes, updates, corrections, bookings, outbox, threads, demoNow, admins, registrations, cardViewRows, tour, checks] = await Promise.all([
    db.prepare(
      `SELECT s.doc AS doc, s.updated_at AS updated_at, (v.pin_hash IS NOT NULL) AS has_pin
       FROM stalls s LEFT JOIN vendor_access v ON v.stall_id = s.id ORDER BY s.number`,
    ).all<{ doc: string; updated_at: string; has_pin: number }>(),
    db.prepare('SELECT doc, updated_at FROM dishes ORDER BY rowid').all<{ doc: string; updated_at: string }>(),
    latestUpdates(db),
    db.prepare('SELECT * FROM corrections ORDER BY created_at, rowid').all<CorrectionRow>(),
    db.prepare('SELECT * FROM bookings ORDER BY created_at, rowid').all<BookingRow>(),
    db.prepare('SELECT id, channel, recipient, text, created_at FROM outbox ORDER BY created_at DESC, rowid DESC LIMIT ?')
      .bind(OUTBOX_LIMIT)
      .all<{ id: string; channel: OutboxMessage['channel']; recipient: string; text: string; created_at: string }>(),
    db.prepare('SELECT id, stall_id, channel, text, reply, at FROM messages ORDER BY at DESC, rowid DESC LIMIT ?')
      .bind(THREAD_LIMIT)
      .all<{ id: string; stall_id: string; channel: ThreadMessage['channel']; text: string; reply: string; at: string }>(),
    getDemoNow(db),
    db.prepare('SELECT username, last_sign_in, locked_until, role FROM admins ORDER BY username')
      .all<{ username: string; last_sign_in: string | null; locked_until: string | null; role: string }>(),
    db.prepare('SELECT * FROM registrations ORDER BY created_at, rowid').all<Parameters<typeof toRegistration>[0]>(),
    cardViewRowsSince(db, vnDate(new Date(now.getTime() - (CARD_VIEW_DAYS - 1) * DAY_MS))),
    readTour(db),
    db.prepare('SELECT * FROM tour_checks ORDER BY asked_at, rowid').all<CheckRow>(),
  ]);

  const nowIso = new Date().toISOString();
  const body: AdminOverview = {
    username,
    role,
    accounts: admins.results.map((a): AdminAccount => ({
      username: a.username, lastSignIn: a.last_sign_in, locked: a.locked_until !== null && a.locked_until > nowIso, role: isRole(a.role) ? a.role : 'staff',
    })),
    registrations: registrations.results.map(toRegistration),
    dashboard: buildDashboard({ now, stalls: stalls.results.map(rowToStall), updates, cardViewRows }),
    serverNow: now.toISOString(),
    demoNow,
    stalls: stalls.results.map((r): AdminStall => ({ ...rowToStall(r), updatedAt: r.updated_at, hasPin: r.has_pin === 1 })),
    dishes: dishes.results.map((r): AdminDish => ({ ...rowToDish(r), updatedAt: r.updated_at })),
    latestUpdates: updates,
    corrections: corrections.results.map(toCorrection),
    bookings: bookings.results.map(rowToBooking),
    tour,
    tourChecks: checks.results.map(toCheck),
    // Oldest first, like a thread.
    outbox: outbox.results
      .map((r): OutboxMessage => ({ id: r.id, channel: r.channel, recipient: r.recipient, text: r.text, createdAt: r.created_at }))
      .reverse(),
    threads: threads.results
      .map((r): ThreadMessage => ({ id: r.id, stallId: r.stall_id, channel: r.channel, text: r.text, reply: r.reply, at: r.at }))
      .reverse(),
  };
  return c.json(body);
});

adminRoutes.post('/admin/stalls/:id/ask', async (c) => {
  const { username } = await requireAdmin(c);
  const { text } = await readBody(c);
  if (text !== undefined && typeof text !== 'string') fail(400, 'invalid', BAD_BODY);
  const message = (text ?? '').trim() || ASK_TEXT;
  if (message.length > MAX_ASK) fail(400, 'invalid', `Tin nhắn tối đa ${String(MAX_ASK)} ký tự.`);
  const db = c.env.DB;
  await ensureSeeded(c.env);
  const stallId = c.req.param('id');
  if (!(await db.prepare('SELECT 1 AS ok FROM stalls WHERE id = ?').bind(stallId).first())) fail(404, 'not_found', 'Không tìm thấy quán này.');
  const id = crypto.randomUUID();
  await db.batch([sendZaloReply(db, 'zalo-sim-' + stallId, message, await serviceNow(db), id), audit(db, username, 'stall.ask', stallId, message)]);
  return c.json({ id }, 201);
});

adminRoutes.post('/admin/corrections/:id', async (c) => {
  const { username } = await requireAdmin(c);
  const { status } = await readBody(c);
  if (typeof status !== 'string' || !CORRECTION_STATUSES.includes(status)) fail(400, 'invalid', 'Trạng thái chưa đúng.');
  const db = c.env.DB;
  const id = c.req.param('id');
  const at = status === 'rejected' ? (await serviceNow(db)).toISOString() : null;
  const by = status === 'rejected' ? username : null;
  // An approved correction has had its edit saved, which is not rolled back: it stays approved.
  const row = await db
    .prepare("UPDATE corrections SET status = ?, resolved_at = ?, resolved_by = ? WHERE id = ? AND status <> 'approved' RETURNING *")
    .bind(status, at, by, id)
    .first<CorrectionRow>();
  if (!row) {
    const exists = await db.prepare('SELECT 1 AS ok FROM corrections WHERE id = ?').bind(id).first();
    if (!exists) fail(404, 'not_found', 'Không tìm thấy góp ý này.');
    fail(409, 'conflict', 'Góp ý này đã được duyệt, không đổi lại được.');
  }
  await audit(db, username, 'correction.decide', id, `${status}: ${row.text}`).run();
  return c.json(toCorrection(row));
});

adminRoutes.post('/admin/bookings/:id', async (c) => {
  const { username } = await requireAdmin(c);
  const { status } = await readBody(c);
  if (typeof status !== 'string' || !BOOKING_STATUSES.includes(status)) fail(400, 'invalid', 'Trạng thái chưa đúng.');
  const db = c.env.DB;
  const id = c.req.param('id');
  const before = await db.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<BookingRow>();
  if (!before) fail(404, 'not_found', 'Không tìm thấy yêu cầu này.');
  const next = status as BookingRequest['status'];
  const booking: BookingRequest = { ...rowToBooking(before), status: next };
  const now = await serviceNow(db);
  // The stops and the visitor hear about a decision (simulated Zalo and SMS/e-mail, in the outbox).
  const notices = await decisionNotices(db, booking, rowToBooking(before).status, await readTour(db), now, new URL(c.req.url).origin);
  const [updated] = await db.batch<BookingRow>([
    db.prepare('UPDATE bookings SET status = ?, resolved_by = ? WHERE id = ? RETURNING *').bind(next, next === 'pending' ? null : username, id),
    // A declined request frees its places on that date; the snapshot must say so.
    bumpVersion(db),
    ...notices,
    audit(db, username, 'booking.decide', id, `${next}: ${booking.contactName}, ${booking.date}, ${String(booking.groupSize)} người`),
  ]);
  const row = updated?.results[0];
  if (!row) fail(404, 'not_found', 'Không tìm thấy yêu cầu này.');
  return c.json(rowToBooking(row));
});

/** H7: before confirming, ask every stop of the tour whether it can serve this group and still keep its regulars' portions. */
adminRoutes.post('/admin/bookings/:id/ask-stalls', async (c) => {
  const { username } = await requireAdmin(c);
  const db = c.env.DB;
  const row = await db.prepare('SELECT * FROM bookings WHERE id = ?').bind(c.req.param('id')).first<BookingRow>();
  if (!row) fail(404, 'not_found', 'Không tìm thấy yêu cầu này.');
  const booking = rowToBooking(row);
  if (booking.status !== 'pending') fail(409, 'conflict', 'Chỉ hỏi quán cho yêu cầu đang chờ.');
  const tour = await readTour(db);
  if (tour.stops.length === 0) fail(409, 'conflict', 'Tour chưa có quán nào trong lộ trình.');
  const writes = await askStops(db, booking, tour, await serviceNow(db));
  if (writes.length > 0) await db.batch([...writes, audit(db, username, 'booking.askStalls', booking.id)]);
  const checks = await db.prepare('SELECT * FROM tour_checks WHERE booking_id = ? ORDER BY asked_at, rowid').bind(booking.id).all<CheckRow>();
  return c.json({ checks: checks.results.map(toCheck) });
});

/** The walking tour the association offers (FR-19): its time, group limits, places per day, price, days and stops. */
adminRoutes.put('/admin/tour', async (c) => {
  const { username } = await requireManager(c);
  const { tour } = await readBody(c);
  if (!isTourConfig(tour)) fail(400, 'invalid', 'Thông tin tour chưa đúng. Kiểm tra giờ, số người, giá và các ngày.');
  const db = c.env.DB;
  await ensureSeeded(c.env);
  const t: TourConfig = tour;
  if (t.title.en.trim() === '' || t.title.vi.trim() === '' || t.guide.name.trim() === '') fail(400, 'invalid', 'Cần có tên tour (hai thứ tiếng) và tên người dẫn.');
  if (t.weekdays.length === 0) fail(400, 'invalid', 'Chọn ít nhất một ngày trong tuần.');
  const ids = new Set(t.stops.map((s) => s.stallId));
  if (ids.size !== t.stops.length) fail(400, 'invalid', 'Một quán chỉ có một lần trong lộ trình.');
  for (const id of ids) {
    const row = await db.prepare('SELECT doc FROM stalls WHERE id = ?').bind(id).first<{ doc: string }>();
    if (!row || (JSON.parse(row.doc) as { listed?: unknown }).listed !== true) fail(400, 'invalid', 'Lộ trình có quán chưa được đăng.');
  }
  await db.batch([
    db.prepare("INSERT INTO settings (key, value) VALUES ('tour', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(t)),
    bumpVersion(db),
    audit(db, username, 'tour.save', null, `${t.startTime}, ${String(t.minGroup)}–${String(t.maxGroup)} người, ${String(t.price)}k`),
  ]);
  return c.json(t);
});

// The Zalo stand-in: the admin plays a vendor's Zalo message. Only here; there is no public webhook.
adminRoutes.post('/admin/zalo-sim/messages', async (c) => {
  await requireAdmin(c);
  await ensureSeeded(c.env);
  const { stallId, text, channel } = await readBody(c);
  if (typeof stallId !== 'string' || stallId.length > MAX_USERNAME || typeof text !== 'string'
    || (channel !== undefined && channel !== 'zalo' && channel !== 'sms')) fail(400, 'invalid', BAD_BODY);
  // A basic phone texts by SMS (FR-30); a smartphone by Zalo. Both are played here.
  if (channel === 'sms') return c.json(await receiveSms(c.env.DB, stallId, text));
  return c.json(await receiveZaloEvent(c.env.DB, simulatedEvent(stallId, text, await serviceNow(c.env.DB))));
});

// Demo tools. The clock is shared by every device; the reset keeps the admins, sessions and PINs.
adminRoutes.put('/admin/demo-clock', async (c) => {
  const { username } = await requireAdmin(c);
  const { demoNow } = await readBody(c);
  let iso: string | null = null;
  if (demoNow !== null) {
    const at = typeof demoNow === 'string' && demoNow.trim() !== '' ? new Date(demoNow) : null;
    if (at === null || Number.isNaN(at.getTime())) fail(400, 'invalid', 'Giờ chưa đúng.');
    iso = at.toISOString();
  }
  const db = c.env.DB;
  await ensureSeeded(c.env);
  await db.batch([setDemoNowStmt(db, iso), bumpVersion(db), audit(db, username, 'demo.clock', null, iso ?? 'giờ thật')]);
  return c.json({ demoNow: iso });
});

adminRoutes.post('/admin/reset', async (c) => {
  const { username } = await requireManager(c);
  const { confirm } = await readBody(c);
  if (confirm !== 'RESET') fail(400, 'invalid', 'Cần xác nhận để đặt lại dữ liệu mẫu.');
  await seedDatabase(c.env.DB, datasetFor(c.env));
  await audit(c.env.DB, username, 'demo.reset', null).run();
  return c.json({ ok: true });
});
