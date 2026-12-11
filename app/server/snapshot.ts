import type { Dish, Stall } from '../src/domain/types';
import type { Snapshot } from '../src/shared/api';
import { getDemoNow } from './clock';
import { latestUpdates, rowToDish, rowToStall } from './db';
import { readTour, readUsdRate } from './settings';
import { vnDate } from '../src/domain/time';
import { seatsTaken } from './tourSeats';

export async function buildSnapshot(db: D1Database): Promise<Snapshot> {
  const now = new Date();
  const [version, stallRows, dishRows, updates, entrance, demoNow, tour, usdRate] = await Promise.all([
    db.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>(),
    db.prepare('SELECT doc FROM stalls ORDER BY number').all<{ doc: string }>(),
    // Seed order, which the app's tie-breaks rely on.
    db.prepare('SELECT doc FROM dishes ORDER BY rowid').all<{ doc: string }>(),
    latestUpdates(db),
    db.prepare("SELECT value FROM settings WHERE key = 'entrance'").first<{ value: string }>(),
    getDemoNow(db),
    readTour(db),
    readUsdRate(db),
  ]);
  const stalls: Stall[] = stallRows.results.map(rowToStall).filter((s) => s.listed);
  const ids = new Set(stalls.map((s) => s.id));
  const dishes: Dish[] = dishRows.results.map(rowToDish).filter((d) => d.listed && ids.has(d.stallId));
  return {
    version: Number.parseInt(version?.value ?? '0', 10),
    serverNow: demoNow ?? new Date().toISOString(),
    demoNow,
    stalls,
    dishes,
    latestUpdates: updates.filter((u) => ids.has(u.stallId)),
    entrance: JSON.parse(entrance?.value ?? '{}') as Snapshot['entrance'],
    tour,
    tourTaken: await seatsTaken(db, vnDate(demoNow === null ? now : new Date(demoNow))),
    usdRate,
  };
}
