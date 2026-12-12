/**
 * People asked for or confirmed on each tour date from `fromDate` on (pending and confirmed requests; declined ones
 * free their places). The snapshot sends it so a full date shows as full; the booking route checks it.
 */
export async function seatsTaken(db: D1Database, fromDate: string): Promise<Record<string, number>> {
  const rows = await db
    .prepare("SELECT date, SUM(group_size) AS n FROM bookings WHERE status IN ('pending', 'confirmed') AND date >= ? GROUP BY date")
    .bind(fromDate)
    .all<{ date: string; n: number }>();
  return Object.fromEntries(rows.results.map((r) => [r.date, r.n]));
}
