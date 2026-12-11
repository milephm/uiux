import { Hono, type Context } from 'hono';
import type { StatusUpdate } from '../../src/domain/types';
import { vnMinutes } from '../../src/domain/time';
import type { ThreadMessage, VendorMe } from '../../src/shared/api';
import { checkVendorPin, createSession, endSession, requireVendor, VENDOR_SIGN_IN_AGAIN } from '../auth';
import { getDemoNow, serviceNow } from '../clock';
import { rowToStall, updateOf, type UpdateRow } from '../db';
import type { Env } from '../env';
import { fail, readBody as readBodyOf } from '../http';
import { ensureSeeded } from '../seed';
import { handleVendorMessage } from '../vendorMessage';
import { answerCheck, noticesFor, openChecksFor } from '../tourChecks';

type C = Context<{ Bindings: Env }>;

const THREAD_LIMIT = 50;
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
  const [thread, checks, notices] = await Promise.all([threadOf(db, stallId, now), openChecksFor(db, stallId), noticesFor(db, stallId)]);
  const me: VendorMe = { stall, thread, latest, serverNow: now.toISOString(), demoNow, checks, notices };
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
