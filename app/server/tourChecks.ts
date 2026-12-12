import { hmToMinutes } from '../src/domain/time';
import { tourTotal, type TourConfig } from '../src/domain/tour';
import type { BookingRequest } from '../src/domain/types';
import type { TourCheck, VendorCheck, VendorNotice } from '../src/shared/api';
import { notifyAssociation, sendZaloReply } from './zalo';

// H7: a stall cooks a fixed amount each morning and quietly keeps portions for its regulars. Before a tour
// group is confirmed, the association asks every stop whether it can serve the group; the vendor answers
// "có" or "không" (a button on /vendor, or a reply by Zalo or SMS). Confirming or declining tells the stops
// and the visitor. Every message is written to the outbox; server/dispatch.ts sends it once the real channels are set.

/** The Zalo id of a stall's vendor in the stand-in. */
export const vendorRecipient = (stallId: string): string => 'zalo-sim-' + stallId;

/** "13/12" for "2026-12-13". */
const dayMonth = (date: string): string => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

/** "11:30" for a tour of `hours` that starts at `start`. */
function endOf(start: string, hours: number): string {
  const m = (hmToMinutes(start) + hours * 60) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** A message to a visitor's (or a registering vendor's) phone or e-mail, by what the contact looks like. */
export function notifyContact(db: D1Database, contact: string, text: string, at: Date): D1PreparedStatement {
  return db
    .prepare('INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), contact.includes('@') ? 'email' : 'sms', contact, text, at.toISOString());
}

export interface CheckRow { id: string; booking_id: string; stall_id: string; asked_at: string; answer: 'yes' | 'no' | null; answered_at: string | null }
export const toCheck = (r: CheckRow): TourCheck => ({
  id: r.id, bookingId: r.booking_id, stallId: r.stall_id, askedAt: r.asked_at, answer: r.answer, answeredAt: r.answered_at,
});

/** The question for each stop not yet asked about this request, and its message to the vendor. */
export async function askStops(db: D1Database, booking: BookingRequest, tour: TourConfig, now: Date): Promise<D1PreparedStatement[]> {
  const asked = await db.prepare('SELECT stall_id FROM tour_checks WHERE booking_id = ?').bind(booking.id).all<{ stall_id: string }>();
  const done = new Set(asked.results.map((r) => r.stall_id));
  const at = now.toISOString();
  const text = `Hội hỏi: ngày ${dayMonth(booking.date)}, khoảng ${booking.slot}–${endOf(booking.slot, tour.hours)}, đoàn tour ${String(booking.groupSize)} khách ghé quán. `
    + 'Quán tiếp được mà vẫn đủ phần cho khách quen không ạ? Trả lời CÓ hoặc KHÔNG.';
  return tour.stops.filter((s) => !done.has(s.stallId)).flatMap((s) => [
    db.prepare('INSERT INTO tour_checks (id, booking_id, stall_id, asked_at) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), booking.id, s.stallId, at),
    sendZaloReply(db, vendorRecipient(s.stallId), text, now),
  ]);
}

/**
 * Records a vendor's answer: to `checkId` when given (it must be this stall's and still open), otherwise to the
 * stall's oldest open question. Tells the association. Null when there is no such open question.
 */
export async function answerCheck(
  db: D1Database, stallId: string, yes: boolean, now: Date, checkId?: string,
): Promise<{ reply: string; check: TourCheck } | null> {
  const row = await db
    .prepare(
      `SELECT c.*, b.date AS date, b.group_size AS group_size, s.number AS number FROM tour_checks c
       JOIN bookings b ON b.id = c.booking_id JOIN stalls s ON s.id = c.stall_id
       WHERE c.stall_id = ? AND c.answer IS NULL AND b.status = 'pending' ${checkId === undefined ? '' : 'AND c.id = ?'}
       ORDER BY c.asked_at, c.rowid LIMIT 1`,
    )
    .bind(...(checkId === undefined ? [stallId] : [stallId, checkId]))
    .first<CheckRow & { date: string; group_size: number; number: number }>();
  if (!row) return null;
  const at = now.toISOString();
  const answer = yes ? 'yes' : 'no';
  const what = `đoàn ngày ${dayMonth(row.date)} (${String(row.group_size)} khách)`;
  await db.batch([
    db.prepare('UPDATE tour_checks SET answer = ?, answered_at = ? WHERE id = ?').bind(answer, at, row.id),
    notifyAssociation(db, `Quán #${String(row.number)} trả lời ${what}: ${yes ? 'TIẾP ĐƯỢC' : 'KHÔNG tiếp được'}.`, now),
  ]);
  return {
    reply: yes ? `Đã ghi: quán TIẾP ĐƯỢC ${what}. Hội sẽ báo khi chốt. Cảm ơn ạ.` : `Đã ghi: quán KHÔNG tiếp được ${what}. Hội sẽ sắp xếp quán khác.`,
    check: toCheck({ ...row, answer, answered_at: at }),
  };
}

/** What changes for the stops and the visitor when a request goes from `before` to `after`. */
export async function decisionNotices(
  db: D1Database, booking: BookingRequest, before: BookingRequest['status'], tour: TourConfig, now: Date, origin: string,
): Promise<D1PreparedStatement[]> {
  const after = booking.status;
  if (after === before || after === 'pending') return [];
  const day = dayMonth(booking.date);
  const n = String(booking.groupSize);
  const link = `${origin}/tour/requests/${booking.id}`;
  const guide = `${tour.guide.term} ${tour.guide.name}`;
  const asked = await db.prepare('SELECT stall_id FROM tour_checks WHERE booking_id = ?').bind(booking.id).all<{ stall_id: string }>();
  if (after === 'confirmed') {
    return [
      ...tour.stops.map((s) => sendZaloReply(db, vendorRecipient(s.stallId),
        `Hội đã chốt: ngày ${day}, khoảng ${booking.slot}–${endOf(booking.slot, tour.hours)}, đoàn ${n} khách đi cùng ${guide} ghé quán. Cảm ơn quán ạ.`, now)),
      notifyContact(db, booking.contact,
        `StreetBite: your walking tour on ${day} at ${booking.slot} for ${n} is confirmed. `
        + `Pay ${String(tourTotal(tour, booking.groupSize))}k in cash to the guide on the day. Details: ${link}`, now),
    ];
  }
  // Declined: the stops that were asked, or told it was on, can stop keeping portions.
  const told = new Set([...asked.results.map((r) => r.stall_id), ...(before === 'confirmed' ? tour.stops.map((s) => s.stallId) : [])]);
  return [
    ...[...told].map((stallId) => sendZaloReply(db, vendorRecipient(stallId), `Đoàn tour ngày ${day} (${n} khách) không đi nữa. Quán không cần để phần ạ.`, now)),
    notifyContact(db, booking.contact,
      `StreetBite: sorry, the food association cannot take your group on ${day}. Please choose another date in the app: ${link}`, now),
  ];
}

/** The open questions for a stall, oldest first, with the group each is about. */
export async function openChecksFor(db: D1Database, stallId: string): Promise<VendorCheck[]> {
  const rows = await db
    .prepare(
      `SELECT c.id AS id, b.date AS date, b.slot AS slot, b.group_size AS group_size, c.asked_at AS asked_at FROM tour_checks c
       JOIN bookings b ON b.id = c.booking_id
       WHERE c.stall_id = ? AND c.answer IS NULL AND b.status = 'pending' ORDER BY c.asked_at, c.rowid`,
    )
    .bind(stallId)
    .all<{ id: string; date: string; slot: string; group_size: number; asked_at: string }>();
  return rows.results.map((r) => ({ id: r.id, date: r.date, slot: r.slot, groupSize: r.group_size, askedAt: r.asked_at }));
}

/** The association's latest messages to a stall, newest first. */
export async function noticesFor(db: D1Database, stallId: string, limit = 10): Promise<VendorNotice[]> {
  const rows = await db
    .prepare('SELECT id, text, created_at FROM outbox WHERE recipient = ? ORDER BY created_at DESC, rowid DESC LIMIT ?')
    .bind(vendorRecipient(stallId), limit)
    .all<{ id: string; text: string; created_at: string }>();
  return rows.results.map((r) => ({ id: r.id, text: r.text, createdAt: r.created_at }));
}
