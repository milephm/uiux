import { vnDate } from './time';
import type { Stall, StatusUpdate } from './types';

export interface DashboardStall {
  stallId: string;
  /** What visitors see today: the stall's status if it reported today, otherwise `unconfirmed` ("usually open"). */
  status: StatusUpdate['status'] | 'unconfirmed';
  /** When the stall last reported, whatever the day; null when it never has. */
  at: string | null;
}

export interface Dashboard {
  confirmedOpen: number;
  unconfirmed: number;
  closed: number;
  cardViews: { total: number; byDay: { day: string; count: number }[] };
  freshness: DashboardStall[];
}

const CONFIRMED_WITHIN_MS = 3 * 3_600_000;

/** The association's overview: how many stalls reported today, and how fresh each stall's information is. */
export function buildDashboard(input: {
  now: Date;
  stalls: Pick<Stall, 'id' | 'listed'>[];
  updates: StatusUpdate[];
  cardViewRows: { day: string; count: number }[];
}): Dashboard {
  const today = vnDate(input.now);
  const latest = new Map<string, StatusUpdate>();
  for (const u of input.updates) {
    const seen = latest.get(u.stallId);
    if (seen === undefined || Date.parse(u.at) > Date.parse(seen.at)) latest.set(u.stallId, u);
  }

  let confirmedOpen = 0;
  let unconfirmed = 0;
  let closed = 0;
  const freshness: DashboardStall[] = [];
  for (const stall of input.stalls) {
    if (!stall.listed) continue;
    const u = latest.get(stall.id);
    const reportedToday = u !== undefined && vnDate(new Date(u.at)) === today;
    const selling = u !== undefined && (u.status === 'open' || u.status === 'few_left');
    if (selling && input.now.getTime() - Date.parse(u.at) <= CONFIRMED_WITHIN_MS) confirmedOpen += 1;
    if (!reportedToday) unconfirmed += 1;
    else if (!selling) closed += 1;
    freshness.push({ stallId: stall.id, status: reportedToday ? u.status : 'unconfirmed', at: u?.at ?? null });
  }
  freshness.sort((a, b) => {
    const byTime = (a.at === null ? Number.NEGATIVE_INFINITY : Date.parse(a.at)) - (b.at === null ? Number.NEGATIVE_INFINITY : Date.parse(b.at));
    // -Infinity minus -Infinity is NaN: two stalls that never reported tie.
    if (Number.isFinite(byTime) && byTime !== 0) return byTime;
    if (a.at === null && b.at !== null) return -1;
    if (a.at !== null && b.at === null) return 1;
    return a.stallId.localeCompare(b.stallId);
  });

  return {
    confirmedOpen,
    unconfirmed,
    closed,
    cardViews: { total: input.cardViewRows.reduce((sum, r) => sum + r.count, 0), byDay: input.cardViewRows },
    freshness,
  };
}
