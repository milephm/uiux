import { normalise } from '../src/domain/text';
import { standingAt, STANDING_REPORT } from './demoStatus';
import { serviceNow } from './clock';
import type { BookingRequest, Dish, Stall, StatusUpdate } from '../src/domain/types';

interface DocRow { doc: string }
export interface UpdateRow { stall_id: string; status: StatusUpdate['status']; at: string; source: StatusUpdate['source']; message_id: string | null }

/** Adds 1 to the data version; with `onlyIf` (an SQL condition and its arguments), only when that holds. */
export function bumpVersion(db: D1Database, onlyIf?: { sql: string; args: unknown[] }): D1PreparedStatement {
  const sql = "UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'data_version'";
  return onlyIf ? db.prepare(`${sql} AND ${onlyIf.sql}`).bind(...onlyIf.args) : db.prepare(sql);
}

/** Room left under the 60-character dish id limit for a `-2`, `-3`… suffix. */
const MAX_SLUG = 50;

/** The id base of a new dish: its Vietnamese name folded, spaces to `-`, only `[a-z0-9-]`; `mon` if nothing is left. */
export function dishSlug(nameVi: string): string {
  const slug = normalise(nameVi)
    .replace(/ /g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .slice(0, MAX_SLUG)
    .replace(/^-|-$/g, '');
  return slug || 'mon';
}

export function rowToStall(row: DocRow): Stall {
  return JSON.parse(row.doc) as Stall;
}

export function rowToDish(row: DocRow): Dish {
  return JSON.parse(row.doc) as Dish;
}

/** A stored update as visitors see it: a standing demo report is dated 07:40 of today (see `standingAt`). */
export function updateOf(r: UpdateRow, now: Date): StatusUpdate {
  return { stallId: r.stall_id, status: r.status, at: r.message_id?.startsWith(STANDING_REPORT) ? standingAt(now, r.message_id.slice(STANDING_REPORT.length)) : r.at, source: r.source };
}

/** The newest status update of every stall that has one. */
export async function latestUpdates(db: D1Database): Promise<StatusUpdate[]> {
  const rows = await db
    .prepare(
      `SELECT stall_id, status, at, source, message_id FROM status_updates
       WHERE id IN (SELECT MAX(id) FROM status_updates GROUP BY stall_id)
       ORDER BY stall_id`,
    )
    .all<UpdateRow>();
  const now = await serviceNow(db);
  return rows.results.map((r) => updateOf(r, now));
}

export interface BookingRow {
  id: string; date: string; slot: BookingRequest['slot']; group_size: number; contact_name: string; contact: string;
  diet_note: string; status: BookingRequest['status']; created_at: string;
}

export function rowToBooking(r: BookingRow): BookingRequest {
  return {
    id: r.id, date: r.date, slot: r.slot, groupSize: r.group_size, contactName: r.contact_name, contact: r.contact,
    dietNote: r.diet_note, status: r.status, createdAt: r.created_at,
  };
}
