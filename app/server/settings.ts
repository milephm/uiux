import { DEFAULT_USD_RATE } from '../src/domain/stallFacts';
import { DEFAULT_TOUR, isTourConfig, type TourConfig } from '../src/domain/tour';

export { DEFAULT_USD_RATE };

async function setting(db: D1Database, key: string): Promise<string | undefined> {
  return (await db.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first<{ value: string }>())?.value;
}

/** The walking tour on offer: the stored one, or the default when none is stored or the stored one is unusable. */
export async function readTour(db: D1Database): Promise<TourConfig> {
  const raw = await setting(db, 'tour');
  if (raw === undefined) return DEFAULT_TOUR;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isTourConfig(parsed) ? parsed : DEFAULT_TOUR;
  } catch {
    return DEFAULT_TOUR;
  }
}

/** Dong per dollar: the stored rate when it is a positive number, otherwise the default. */
export async function readUsdRate(db: D1Database): Promise<number> {
  const rate = Number(await setting(db, 'usd_rate'));
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_USD_RATE;
}
