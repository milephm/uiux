import type { AuditAction } from '../src/domain/accounts';

/**
 * One row of the back-office audit log: who changed what, when (real time, not the demo clock). Run it in the same
 * batch as the change it records; `when` (an SQL condition and its arguments) writes the row only if the change
 * took, for a change that may turn out to touch nothing.
 */
export function audit(
  db: D1Database, username: string, action: AuditAction, target: string | null, detail: string | null = null,
  when?: { sql: string; args: unknown[] },
): D1PreparedStatement {
  return db
    .prepare(`INSERT INTO audit_log (id, at, username, action, target, detail) SELECT ?, ?, ?, ?, ?, ?${when ? ` WHERE ${when.sql}` : ''}`)
    .bind(crypto.randomUUID(), new Date().toISOString(), username, action, target, detail === null ? null : detail.slice(0, 300), ...(when?.args ?? []));
}
