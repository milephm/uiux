import { Hono, type Context } from 'hono';
import type { Dish, StatusUpdate } from '../../src/domain/types';
import { vnDate, vnMinutes } from '../../src/domain/time';
import type { Validated } from '../../src/domain/validate';
import { confirmText, hoursChangeText, priceChangeText, vendorConfirm, vendorHoursEdit, vendorPriceEdit } from '../../src/domain/vendorEdit';
import type { ThreadMessage, VendorDish, VendorMe, VendorPending } from '../../src/shared/api';
import { checkVendorPin, createSession, endSession, requireVendor, VENDOR_SIGN_IN_AGAIN } from '../auth';
import { getDemoNow, serviceNow } from '../clock';
import { bumpVersion, rowToDish, rowToStall, updateOf, type UpdateRow } from '../db';
import type { Env } from '../env';
import { fail, readBody as readBodyOf } from '../http';
import { ensureSeeded } from '../seed';
import { dishesOf, handleVendorMessage, MAX_MESSAGE_CHARS, vendorChange } from '../vendorMessage';
import { answerCheck, noticesFor, openChecksFor } from '../tourChecks';

type C = Context<{ Bindings: Env }>;

const THREAD_LIMIT = 50;
/** Changes one stall may have waiting for the association at once. */
const MAX_PENDING_CHANGES = 20;
const EDITED_MEANWHILE = 'Hội vừa sửa mục này. Tải lại trang rồi sửa lại.';
/** Who an edit the vendor made alone is logged as resolved by, in the association's list of changes. */
const BY_VENDOR = 'chủ quán';
const MAX_PIN_LENGTH = 32;
const BAD_BODY = 'Dữ liệu gửi lên chưa đúng.';

export const vendorRoutes = new Hono<{ Bindings: Env }>();

const readBody = (c: C) => readBodyOf(c, BAD_BODY);

async function stallOf(db: D1Database, stallId: string) {
  const row = await db.prepare('SELECT doc FROM stalls WHERE id = ?').bind(stallId).first<{ doc: string }>();
  // A session whose stall is gone (the data was replaced) is as good as none.
  if (!row) fail(401, 'unauthorized', VENDOR_SIGN_IN_AGAIN);
  return rowToStall(row);
}

async function latestOf(db: D1Database, stallId: string): Promise<StatusUpdate | null> {
  const row = await db
    .prepare('SELECT stall_id, status, at, source, message_id FROM status_updates WHERE stall_id = ? ORDER BY id DESC LIMIT 1')
    .bind(stallId)
    .first<UpdateRow>();
  return row ? updateOf(row, await serviceNow(db)) : null;
}

/** This stall's messages of the Vietnam day of `now`, oldest first, the newest THREAD_LIMIT of them. */
async function threadOf(db: D1Database, stallId: string, now: Date): Promise<ThreadMessage[]> {
  // Vietnam's offset is whole hours, so the day starts vnMinutes() whole minutes before this minute.
  const startMs = now.getTime() - (now.getTime() % 60_000) - vnMinutes(now) * 60_000;
  const rows = await db
    .prepare(
      `SELECT id, stall_id, channel, text, reply, at FROM messages
       WHERE stall_id = ? AND at >= ? AND at < ?
       ORDER BY at DESC, rowid DESC LIMIT ?`,
    )
    .bind(stallId, new Date(startMs).toISOString(), new Date(startMs + 86_400_000).toISOString(), THREAD_LIMIT)
    .all<{ id: string; stall_id: string; channel: ThreadMessage['channel']; text: string; reply: string; at: string }>();
  return rows.results
    .map((r) => ({ id: r.id, stallId: r.stall_id, channel: r.channel, text: r.text, reply: r.reply, at: r.at }))
    .reverse();
}

async function vendorDishes(db: D1Database, stallId: string): Promise<VendorDish[]> {
  const rows = await db.prepare('SELECT doc FROM dishes WHERE stall_id = ? ORDER BY rowid').bind(stallId).all<{ doc: string }>();
  return rows.results.map(rowToDish).map((d) => vendorDish(d));
}

function vendorDish(d: Dish): VendorDish {
  return {
    id: d.id, nameVi: d.nameVi, price: { min: d.price.min, max: d.price.max },
    facts: {
      ingredients: d.ingredients.map((i) => i.vi), contains: d.contains, mayContain: d.mayContain, removable: d.removable,
      ...(d.stallConfirmedOn !== undefined ? { stallConfirmedOn: d.stallConfirmedOn } : {}),
    },
  };
}

async function pendingOf(db: D1Database, stallId: string): Promise<VendorPending[]> {
  const rows = await db
    .prepare("SELECT id, dish_id, text, created_at FROM corrections WHERE stall_id = ? AND source = 'vendor' AND status = 'pending' ORDER BY created_at DESC, rowid DESC")
    .bind(stallId)
    .all<{ id: string; dish_id: string | null; text: string; created_at: string }>();
  return rows.results.map((r) => ({ id: r.id, ...(r.dish_id !== null ? { dishId: r.dish_id } : {}), text: r.text, createdAt: r.created_at }));
}

function validOr400<T>(r: Validated<T>): T {
  if (!r.ok) fail(400, 'invalid', Object.values(r.errors)[0] ?? BAD_BODY, r.errors);
  return r.value;
}

/** Real time, later than `previous`, so the association's open edit of the same row sees that it changed. */
function stamp(previous: string | null): string {
  const prev = previous === null ? Number.NaN : Date.parse(previous);
  return new Date(Number.isNaN(prev) ? Date.now() : Math.max(Date.now(), prev + 1)).toISOString();
}

/** The change the vendor made alone, logged as already approved so the association sees it in its list. */
function logged(db: D1Database, stallId: string, dishId: string | null, text: string, category: 'price' | 'hours' | 'ingredients', at: string) {
  return db
    .prepare(
      `INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at, resolved_at, resolved_by)
       VALUES (?, ?, ?, ?, ?, 'vendor', 'approved', ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), stallId, dishId, text, category, at, at, BY_VENDOR);
}

vendorRoutes.post('/vendor/login', async (c) => {
  const body = await readBody(c);
  const { stallNumber, pin } = body;
  if (typeof stallNumber !== 'number' || !Number.isInteger(stallNumber) || typeof pin !== 'string' || pin.length > MAX_PIN_LENGTH) {
    fail(400, 'invalid', 'Cô chú nhập số quán và mã PIN.');
  }
  await ensureSeeded(c.env);
  const stallId = await checkVendorPin(c.env.DB, stallNumber, pin, Date.now());
  const stall = await stallOf(c.env.DB, stallId);
  const { cookie } = await createSession(c.env.DB, { kind: 'vendor', stallId }, Date.now());
  c.header('Set-Cookie', cookie);
  return c.json({ stall });
});

vendorRoutes.post('/vendor/logout', async (c) => {
  const { cookie } = await endSession(c.env.DB, c.req.raw, 'vendor');
  c.header('Set-Cookie', cookie);
  return c.json({ ok: true });
});

vendorRoutes.get('/vendor/me', async (c) => {
  const { stallId } = await requireVendor(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const [stall, now, demoNow, latest] = await Promise.all([stallOf(db, stallId), serviceNow(db), getDemoNow(db), latestOf(db, stallId)]);
  const [thread, checks, notices, dishes, pending] = await Promise.all([
    threadOf(db, stallId, now), openChecksFor(db, stallId), noticesFor(db, stallId), vendorDishes(db, stallId), pendingOf(db, stallId),
  ]);
  const channels: VendorMe['channels'] = [
    ...(c.env.ZALO_APP_ID && c.env.ZALO_OA_SECRET ? ['zalo' as const] : []), ...(c.env.SMS_WEBHOOK_SECRET ? ['sms' as const] : []),
  ];
  const me: VendorMe = { stall, thread, latest, serverNow: now.toISOString(), demoNow, checks, notices, dishes, pending, channels };
  return c.json(me);
});

/** The vendor answers the association's question about a tour group with one tap (H7). Only this stall's open questions. */
vendorRoutes.post('/vendor/tour-checks/:id', async (c) => {
  const { stallId } = await requireVendor(c);
  const { answer } = await readBody(c);
  if (answer !== 'yes' && answer !== 'no') fail(400, 'invalid', 'Chọn Có hoặc Không.');
  const db = c.env.DB;
  const done = await answerCheck(db, stallId, answer === 'yes', await serviceNow(db), c.req.param('id'));
  if (!done) fail(404, 'not_found', 'Câu hỏi này không còn chờ trả lời.');
  return c.json(done);
});

vendorRoutes.post('/vendor/messages', async (c) => {
  const { stallId } = await requireVendor(c);
  const body = await readBody(c);
  if (typeof body.text !== 'string') fail(400, 'invalid', 'Tin nhắn đang trống.');
  await ensureSeeded(c.env);
  await stallOf(c.env.DB, stallId);
  // The stall is the session's; any stallId in the body is never read.
  const { reply, message } = await handleVendorMessage(c.env.DB, { stallId, text: body.text, channel: 'web' });
  return c.json({ reply, message, latest: await latestOf(c.env.DB, stallId) });
});

/** The vendor changes a dish's price (note B5). It goes live at once; the association sees it in its log. */
vendorRoutes.put('/vendor/dishes/:id/price', async (c) => {
  const { stallId } = await requireVendor(c);
  const body = await readBody(c);
  const db = c.env.DB;
  const row = await db.prepare('SELECT doc, updated_at FROM dishes WHERE id = ? AND stall_id = ?').bind(c.req.param('id'), stallId).first<{ doc: string; updated_at: string | null }>();
  if (!row) fail(404, 'not_found', 'Quán không có món này.');
  const dish = rowToDish(row);
  const now = await serviceNow(db);
  const next: Dish = validOr400(vendorPriceEdit(dish, { min: body.min, max: body.max }, vnDate(now)));
  const at = stamp(row.updated_at);
  const [update] = await db.batch([
    db.prepare('UPDATE dishes SET doc = ?, updated_at = ? WHERE id = ? AND stall_id = ? AND updated_at IS ?')
      .bind(JSON.stringify(next), at, dish.id, stallId, row.updated_at),
    logged(db, stallId, dish.id, priceChangeText(dish, next), 'price', now.toISOString()),
    bumpVersion(db),
  ]);
  if (update.meta.changes === 0) fail(409, 'conflict', EDITED_MEANWHILE);
  return c.json({ dish: vendorDish(next) });
});

/**
 * The vendor says the ingredients visitors see for this dish are right (Phase 5). Live at once and logged for the
 * association like a price edit; anything wrong goes through `/vendor/changes` instead.
 */
vendorRoutes.post('/vendor/dishes/:id/confirm', async (c) => {
  const { stallId } = await requireVendor(c);
  await readBody(c);
  const db = c.env.DB;
  const row = await db.prepare('SELECT doc, updated_at FROM dishes WHERE id = ? AND stall_id = ?').bind(c.req.param('id'), stallId).first<{ doc: string; updated_at: string | null }>();
  if (!row) fail(404, 'not_found', 'Quán không có món này.');
  const dish = rowToDish(row);
  const now = await serviceNow(db);
  const next = validOr400(vendorConfirm(dish, vnDate(now)));
  const [update] = await db.batch([
    db.prepare('UPDATE dishes SET doc = ?, updated_at = ? WHERE id = ? AND stall_id = ? AND updated_at IS ?')
      .bind(JSON.stringify(next), stamp(row.updated_at), dish.id, stallId, row.updated_at),
    logged(db, stallId, dish.id, confirmText(dish), 'ingredients', now.toISOString()),
    bumpVersion(db),
  ]);
  if (update.meta.changes === 0) fail(409, 'conflict', EDITED_MEANWHILE);
  return c.json({ dish: vendorDish(next) });
});

/** The vendor changes the stall's usual hours (note B5): live at once, logged for the association. */
vendorRoutes.put('/vendor/hours', async (c) => {
  const { stallId } = await requireVendor(c);
  const body = await readBody(c);
  const db = c.env.DB;
  const row = await db.prepare('SELECT doc, updated_at FROM stalls WHERE id = ?').bind(stallId).first<{ doc: string; updated_at: string | null }>();
  if (!row) fail(401, 'unauthorized', VENDOR_SIGN_IN_AGAIN);
  const stall = rowToStall(row);
  const next = validOr400(vendorHoursEdit(stall, { opens: body.opens, usuallyEndsBy: body.usuallyEndsBy }));
  const now = await serviceNow(db);
  const [update] = await db.batch([
    db.prepare('UPDATE stalls SET doc = ?, updated_at = ? WHERE id = ? AND updated_at IS ?')
      .bind(JSON.stringify(next), stamp(row.updated_at), stallId, row.updated_at),
    logged(db, stallId, null, hoursChangeText(stall, next), 'hours', now.toISOString()),
    bumpVersion(db),
  ]);
  if (update.meta.changes === 0) fail(409, 'conflict', EDITED_MEANWHILE);
  return c.json({ stall: next });
});

/**
 * A change the association reviews first: ingredients, diet, anything that is not price or hours (note B5). Tied to
 * the dish the vendor picked, or the one the text names.
 */
vendorRoutes.post('/vendor/changes', async (c) => {
  const { stallId } = await requireVendor(c);
  const { text, dishId } = await readBody(c);
  if (typeof text !== 'string' || text.trim() === '') fail(400, 'invalid', 'Cô chú viết điều cần sửa.');
  if ([...text.trim()].length > MAX_MESSAGE_CHARS) fail(400, 'invalid', `Dài quá ${String(MAX_MESSAGE_CHARS)} chữ.`);
  if (dishId !== undefined && typeof dishId !== 'string') fail(400, 'invalid', BAD_BODY);
  const db = c.env.DB;
  const dishes = await dishesOf(db, stallId);
  if (dishId !== undefined && !dishes.some((d) => d.id === dishId)) fail(400, 'invalid', 'Quán không có món này.');
  const waiting = await db.prepare("SELECT COUNT(*) AS n FROM corrections WHERE stall_id = ? AND source = 'vendor' AND status = 'pending'").bind(stallId).first<{ n: number }>();
  if ((waiting?.n ?? 0) >= MAX_PENDING_CHANGES) fail(429, 'too_many_pending', 'Hội còn nhiều thay đổi chưa duyệt. Chờ Hội duyệt rồi gửi tiếp.');
  await vendorChange(db, stallId, text.trim(), (await serviceNow(db)).toISOString(), dishes, dishId).run();
  return c.json({ pending: await pendingOf(db, stallId) }, 201);
});
