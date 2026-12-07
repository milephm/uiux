/** Adds one to the count of order-card views for `stallId` on `day` (a Vietnamese `YYYY-MM-DD`). */
export function countCardView(db: D1Database, stallId: string, day: string): D1PreparedStatement {
  return db
    .prepare('INSERT INTO card_views (day, stall_id, count) VALUES (?, ?, 1) ON CONFLICT(day, stall_id) DO UPDATE SET count = count + 1')
    .bind(day, stallId);
}

/** Views per day from `fromDay` on, summed over stalls, oldest day first. Days with no view are absent. */
export async function cardViewRowsSince(db: D1Database, fromDay: string): Promise<{ day: string; count: number }[]> {
  const rows = await db
    .prepare('SELECT day, SUM(count) AS count FROM card_views WHERE day >= ? GROUP BY day ORDER BY day')
    .bind(fromDay)
    .all<{ day: string; count: number }>();
  return rows.results;
}
