import type { DisplayState } from './status';
import { hmToMinutes, vnMinutes } from './time';
import type { Stall } from './types';

/** Which words the banner on a stall that is not open uses: two message keys and the times they need. */
export interface NotOpenBanner {
  title: 'stall.banner.soldOut.title' | 'stall.banner.closed.title' | 'stall.banner.maySoldOut.title'
    | 'stall.banner.notYet.title' | 'stall.banner.notNow.title' | 'stall.banner.fewLeft.title';
  body: 'stall.banner.reported' | 'stall.banner.maySoldOut.body' | 'stall.banner.notYet.body' | 'stall.banner.notNow.body'
    | 'stall.banner.fewLeft.body';
  /** The time of the stall's update, for "The stall reported it at {t}." */
  t?: string;
  /** The usual opening time, for "Usually opens about {opens}." */
  opens?: string;
}

/**
 * The banner a stall that is not open needs, or null when it is open or usually open.
 * Nothing here promises a time: "usually" for whatever the vendor has not confirmed today.
 */
export function notOpenBanner(
  stall: Stall,
  d: { state: DisplayState; updatedAt?: string },
  now: Date,
): NotOpenBanner | null {
  switch (d.state) {
    case 'open':
    case 'usually_open':
      return null;
    case 'few_left':
      return { title: 'stall.banner.fewLeft.title', body: 'stall.banner.fewLeft.body', t: d.updatedAt ?? '' };
    case 'sold_out':
      return { title: 'stall.banner.soldOut.title', body: 'stall.banner.reported', t: d.updatedAt ?? '' };
    case 'closed':
      return { title: 'stall.banner.closed.title', body: 'stall.banner.reported', t: d.updatedAt ?? '' };
    case 'may_be_sold_out':
      return { title: 'stall.banner.maySoldOut.title', body: 'stall.banner.maySoldOut.body' };
    case 'usually_closed':
      return vnMinutes(now) < hmToMinutes(stall.pattern.opens)
        ? { title: 'stall.banner.notYet.title', body: 'stall.banner.notYet.body', opens: stall.pattern.opens }
        : { title: 'stall.banner.notNow.title', body: 'stall.banner.notNow.body' };
  }
}
