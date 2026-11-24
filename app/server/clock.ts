/** The demo clock, or null when the real clock is in use. */
export async function getDemoNow(db: D1Database): Promise<string | null> {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'demo_now'").first<{ value: string }>();
  return row && row.value !== '' ? row.value : null;
}

/** The service clock: the demo instant when set, else real time. Not for sessions or rate limits. */
export async function serviceNow(db: D1Database): Promise<Date> {
  const demo = await getDemoNow(db);
  return demo ? new Date(demo) : new Date();
}

export function setDemoNowStmt(db: D1Database, iso: string | null): D1PreparedStatement {
  return db
    .prepare("INSERT INTO settings (key, value) VALUES ('demo_now', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(iso ?? '');
}
