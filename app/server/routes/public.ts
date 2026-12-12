import { Hono, type Context } from 'hono';
import { DIET_NOTE_MAX, type BookingInput } from '../../src/domain/booking';
import { vnDate } from '../../src/domain/time';
import { validateTourBooking } from '../../src/domain/tour';
import type { BookingRequest } from '../../src/domain/types';
import { countCardView } from '../cardViews';
import { serviceNow } from '../clock';
import { bumpVersion, rowToBooking, type BookingRow } from '../db';
import type { Env } from '../env';
import { fail, readBody } from '../http';
import { clientKey, hitLimit } from '../rateLimit';
import { ensureSeeded } from '../seed';
import { readTour } from '../settings';
import { buildSnapshot } from '../snapshot';
import { seatsTaken } from '../tourSeats';
import { notifyAssociation } from '../zalo';

type C = Context<{ Bindings: Env }>;

const BAD_BODY = 'The request body must be a JSON object.';
const MAX_PENDING = 200;
const WRITES_PER_HOUR = 60;
const HOUR_SEC = 3600;
/** Opening an order card is frequent, and many phones can share one address, so card views have a higher allowance of their own. */
const CARD_VIEWS_PER_HOUR = 300;
const MAX_REPORT = 280;
const MAX_NAME = 200;
const MAX_CONTACT = 200;
const CATEGORIES: readonly string[] = ['price', 'hours', 'ingredients', 'other'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const publicRoutes = new Hono<{ Bindings: Env }>();

/** `If-None-Match` for a GET compares weakly: `*`, or any listed tag equals `etag` once a leading `W/` is dropped. */
function matchesEtag(header: string | undefined, etag: string): boolean {
  if (header === undefined) return false;
  return header.split(',').some((tag) => {
    const t = tag.trim();
    return t === '*' || t.replace(/^W\//, '') === etag;
  });
}

publicRoutes.get('/snapshot', async (c) => {
  await ensureSeeded(c.env);
  const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>();
  const etag = `"v${row?.value ?? '0'}"`;
  if (matchesEtag(c.req.header('If-None-Match'), etag)) return c.body(null, 304, { ETag: etag });
  const snap = await buildSnapshot(c.env.DB);
  return c.json(snap, 200, { ETag: `"v${snap.version}"` });
});

/** One public write from this address, shared by every public POST. */
async function countPublicWrite(c: C): Promise<void> {
  const key = 'pub:' + (await clientKey(c.req.raw));
  if (!(await hitLimit(c.env.DB, key, WRITES_PER_HOUR, HOUR_SEC, Date.now()))) {
    fail(429, 'rate_limited', 'Too many requests from this address. Try again in an hour.');
  }
}

/** One card view from this address, counted apart from the other public writes so it cannot use up their allowance. */
async function countCardViewWrite(c: C): Promise<void> {
  const key = 'view:' + (await clientKey(c.req.raw));
  if (!(await hitLimit(c.env.DB, key, CARD_VIEWS_PER_HOUR, HOUR_SEC, Date.now()))) {
    fail(429, 'rate_limited', 'Too many requests from this address. Try again in an hour.');
  }
}

async function refuseWhenFull(db: D1Database, table: 'corrections' | 'bookings'): Promise<void> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE status = 'pending'`).first<{ n: number }>();
  if ((row?.n ?? 0) >= MAX_PENDING) fail(429, 'too_many_pending', 'Too many requests are waiting. Try again later.');
}

const isStr = (v: unknown): v is string => typeof v === 'string';

publicRoutes.post('/corrections', async (c) => {
  const body = await readBody(c, BAD_BODY);
  const { stallId, dishId, category } = body;
  if (!isStr(stallId) || !isStr(body.text) || (dishId !== undefined && !isStr(dishId))
    || (category !== undefined && !(isStr(category) && CATEGORIES.includes(category)))) {
    fail(400, 'invalid', 'The report is not in the expected form.');
  }
  const text = body.text.trim();
  if (text.length < 1 || text.length > MAX_REPORT) fail(400, 'invalid', `The report must be 1 to ${String(MAX_REPORT)} characters.`);

  const db = c.env.DB;
  await ensureSeeded(c.env);
  const stall = await db.prepare('SELECT doc FROM stalls WHERE id = ?').bind(stallId).first<{ doc: string }>();
  if (!stall || (JSON.parse(stall.doc) as { listed?: unknown }).listed !== true) fail(400, 'invalid', 'That stall is not listed.');
  if (dishId !== undefined) {
    const dish = await db.prepare('SELECT 1 AS ok FROM dishes WHERE id = ? AND stall_id = ?').bind(dishId, stallId).first();
    if (!dish) fail(400, 'invalid', 'That dish does not belong to the stall.');
  }

  await countPublicWrite(c);
  await refuseWhenFull(db, 'corrections');
  const id = crypto.randomUUID();
  const at = (await serviceNow(db)).toISOString();
  await db
    .prepare("INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at) VALUES (?, ?, ?, ?, ?, 'visitor', 'pending', ?)")
    .bind(id, stallId, dishId ?? null, text, category ?? null, at)
    .run();
  return c.json({ id }, 201);
});

publicRoutes.post('/bookings', async (c) => {
  const body = await readBody(c, BAD_BODY);
  const { date, slot, groupSize, contactName, contact, dietNote } = body;
  if (!isStr(date) || !isStr(slot) || typeof groupSize !== 'number' || !isStr(contactName) || !isStr(contact) || !isStr(dietNote)
    || contactName.length > MAX_NAME || contact.length > MAX_CONTACT || dietNote.length > DIET_NOTE_MAX) {
    fail(400, 'invalid', 'The tour request is not in the expected form.');
  }
  const db = c.env.DB;
  await ensureSeeded(c.env);
  const now = await serviceNow(db);
  const input = { date, slot, groupSize, contactName: contactName.trim(), contact: contact.trim(), dietNote: dietNote.trim() } as BookingInput;
  // Only the configured tour's rules (the first form's 08:30/09:30 and 1–12 are gone). A full date is a 409.
  const errors = validateTourBooking(input, now, await readTour(db), await seatsTaken(db, vnDate(now)));
  if (errors.date === 'err.full') fail(409, 'full', 'err.full');
  const first = Object.values(errors)[0];
  if (first !== undefined) fail(400, 'invalid', first);

  await countPublicWrite(c);
  await refuseWhenFull(db, 'bookings');
  const booking: BookingRequest = { ...input, id: crypto.randomUUID(), status: 'pending', createdAt: now.toISOString() };
  const announcement = `Yêu cầu tour mới: ${date.slice(8, 10)}/${date.slice(5, 7)}, ${input.slot}, ${String(input.groupSize)} người — ${input.contactName}`;
  await db.batch([
    db
      .prepare("INSERT INTO bookings (id, date, slot, group_size, contact_name, contact, diet_note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)")
      .bind(booking.id, booking.date, booking.slot, booking.groupSize, booking.contactName, booking.contact, booking.dietNote, booking.createdAt),
    notifyAssociation(db, announcement, now),
    // The date's free places changed: the snapshot must say so.
    bumpVersion(db),
  ]);
  return c.json(booking, 201);
});

publicRoutes.post('/card-views', async (c) => {
  const { stallId } = await readBody(c, BAD_BODY);
  if (!isStr(stallId)) fail(400, 'invalid', 'The card view is not in the expected form.');
  const db = c.env.DB;
  await ensureSeeded(c.env);
  const stall = await db.prepare('SELECT doc FROM stalls WHERE id = ?').bind(stallId).first<{ doc: string }>();
  if (!stall || (JSON.parse(stall.doc) as { listed?: unknown }).listed !== true) fail(400, 'invalid', 'That stall is not listed.');
  await countCardViewWrite(c);
  await countCardView(db, stallId, vnDate(await serviceNow(db))).run();
  return c.body(null, 204);
});

publicRoutes.get('/bookings/:id', async (c) => {
  const id = c.req.param('id');
  const row = UUID.test(id)
    ? await c.env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<BookingRow>()
    : null;
  if (!row) fail(404, 'not_found', 'Not found');
  return c.json(rowToBooking(row));
});
