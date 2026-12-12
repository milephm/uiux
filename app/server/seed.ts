import { DEMO } from '../src/demo/places';
import { DEFAULT_USD_RATE } from '../src/domain/stallFacts';
import { DEFAULT_TOUR } from '../src/domain/tour';
import { FIXTURES } from '../src/fixtures';
import type { Dataset } from '../src/domain/types';
import { bumpVersion } from './db';
import { DEMO_OPENED, STANDING_REPORT } from './demoStatus';
import type { Env } from './env';

const ENTRANCE = JSON.stringify({ lat: 21.0318, lng: 105.8523 });
const EMPTIED = ['rate_limits', 'stalls', 'dishes', 'status_updates', 'messages', 'corrections', 'bookings', 'registrations', 'outbox', 'card_views', 'tour_checks'];

/** `SEED = 'demo'` seeds the 27 real demo places; `'fixtures'` the fictional test stalls. */
export function datasetFor(env: Env): Dataset {
  return env.SEED === 'demo' ? DEMO : FIXTURES;
}

export async function seedDatabase(db: D1Database, data: Dataset): Promise<void> {
  const now = new Date().toISOString();
  const setting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  await db.batch([
    ...EMPTIED.map((t) => db.prepare(`DELETE FROM ${t}`)),
    // The stand-in's senders go; a vendor's real Zalo account or phone stays linked, like the PINs (Phase 4).
    db.prepare("DELETE FROM zalo_senders WHERE sender_id NOT LIKE 'zalo:%' AND sender_id NOT LIKE 'sms:%'"),
    ...data.stalls.map((s) =>
      db.prepare('INSERT INTO stalls (id, number, doc, updated_at) VALUES (?, ?, ?, ?)').bind(s.id, s.number, JSON.stringify(s), now),
    ),
    ...data.dishes.map((d) =>
      db.prepare('INSERT INTO dishes (id, stall_id, doc, updated_at) VALUES (?, ?, ?, ?)').bind(d.id, d.stallId, JSON.stringify(d), now),
    ),
    ...data.stalls.filter((s) => s.demo && DEMO_OPENED[s.id] !== undefined).map((s) =>
      db.prepare("INSERT INTO status_updates (stall_id, status, at, source, message_id) VALUES (?, 'open', ?, 'vendor', ?)").bind(s.id, now, STANDING_REPORT + (DEMO_OPENED[s.id] ?? '')),
    ),
    ...data.stalls.map((s) =>
      db.prepare('INSERT INTO zalo_senders (sender_id, stall_id) VALUES (?, ?)').bind('zalo-sim-' + s.id, s.id),
    ),
    setting.bind('demo_now', ''),
    setting.bind('entrance', ENTRANCE),
    setting.bind('tour', JSON.stringify(data.tour ?? DEFAULT_TOUR)),
    setting.bind('usd_rate', String(DEFAULT_USD_RATE)),
    db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('data_version', '0')"),
    bumpVersion(db),
  ]);
}

export async function ensureSeeded(env: Env): Promise<void> {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first();
  if (!row) await seedDatabase(env.DB, datasetFor(env));
}
