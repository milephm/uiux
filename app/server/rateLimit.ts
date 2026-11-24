import { sha256Hex } from './auth';

/**
 * Counts one call against `key` in a fixed window of `windowSec` seconds.
 * True while the call is still within `limit`. Uses real time (`nowMs`), never the demo clock.
 */
export async function hitLimit(db: D1Database, key: string, limit: number, windowSec: number, nowMs: number): Promise<boolean> {
  const now = new Date(nowMs).toISOString();
  const windowOpenedBefore = new Date(nowMs - windowSec * 1000).toISOString();
  // One statement, so concurrent calls cannot both read the same count.
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN window_start <= ?3 THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN window_start <= ?3 THEN ?2 ELSE window_start END
       RETURNING count`,
    )
    .bind(key, now, windowOpenedBefore)
    .first<{ count: number }>();
  return (row?.count ?? Number.POSITIVE_INFINITY) <= limit;
}

/** A key for the caller's address that does not store the address itself. */
export function clientKey(request: Request): Promise<string> {
  return sha256Hex(request.headers.get('CF-Connecting-IP') ?? 'local');
}
