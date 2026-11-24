import type { Dish, Stall, StatusUpdate } from '../src/domain/types';

interface DocRow { doc: string }
interface UpdateRow { stall_id: string; status: StatusUpdate['status']; at: string; source: StatusUpdate['source'] }

export function bumpVersion(db: D1Database): D1PreparedStatement {
  return db.prepare("UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'data_version'");
}

export function rowToStall(row: DocRow): Stall {
  return JSON.parse(row.doc) as Stall;
}

export function rowToDish(row: DocRow): Dish {
  return JSON.parse(row.doc) as Dish;
}

/** The newest status update of every stall that has one. */
export async function latestUpdates(db: D1Database): Promise<StatusUpdate[]> {
  const rows = await db
    .prepare(
      `SELECT stall_id, status, at, source FROM status_updates
       WHERE id IN (SELECT MAX(id) FROM status_updates GROUP BY stall_id)
       ORDER BY stall_id`,
    )
    .all<UpdateRow>();
  return rows.results.map((r) => ({ stallId: r.stall_id, status: r.status, at: r.at, source: r.source }));
}
