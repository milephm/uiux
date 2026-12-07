import type { ReactNode } from 'react';
import { busyFact } from '../domain/busy';
import { stallPriceRange } from '../domain/catalog';
import { vnMinutes } from '../domain/time';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useDishesOfStall } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import { formatDistanceIn, formatPrice } from './format';
import { StatusLine } from './StatusLine';

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

function Fact({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="flex-1 border-r border-border px-1 text-center last:border-r-0 sun:border-r-2">
      <dt className="text-[0.9375rem] leading-5 font-black">{value}</dt>
      <dd className="text-[0.6875rem] leading-4 text-muted-foreground">{label}</dd>
    </div>
  );
}

/**
 * The card over a stall's cover: its name, number and kind, one status line, then up to three facts.
 * Only what is known is shown: the price range when the stall has dishes, the walk when the visitor's
 * place is known (`walk`), and how busy it is when the stall has busy hours recorded.
 */
export function StallSummary({ stall, walk }: { stall: Stall; walk?: { distanceM: number; minutes: number } }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const now = useNow();
  const range = stallPriceRange(useDishesOfStall(stall.id));
  const busy = busyFact(stall.busyHours, Math.floor(vnMinutes(now) / 60));
  const hasFacts = range !== null || walk !== undefined || busy !== null;
  return (
    <div data-testid="stall-summary"
      className="relative z-10 mx-5 mt-5 text-foreground">
      <h1 className="text-[1.875rem] leading-[1.05] font-black tracking-tight" lang="vi">{stall.name}</h1>
      <p className="mt-0.5 text-[0.8125rem] leading-5 text-muted-foreground">{tr('stall.line', { n: stall.number, kind: stall.kind[lang] })}</p>
      <div className="outline-sun mt-3 rounded-[1.25rem] bg-band px-4 py-3"><StatusLine stall={stall} className="text-sm" /></div>
      {hasFacts && (
        <dl className="mt-3 flex rounded-[1.25rem] border-2 border-border py-3">
          {range && <Fact value={formatPrice(range)} label={tr('stall.fact.price')} />}
          {walk && <Fact value={formatDistanceIn(lang, walk.distanceM)} label={tr('stall.fact.walk', { m: walk.minutes })} />}
          {busy?.now === 'busy' && (
            <Fact value={tr('stall.busy.now')} label={tr('stall.busy.quieterAfter', { t: hh(busy.quieterAfter) })} />
          )}
          {busy?.now === 'quiet' && (
            <Fact value={tr('stall.quiet.now')} label={tr('stall.quiet.busyAt', { a: busy.busyFrom, b: busy.busyTo })} />
          )}
        </dl>
      )}
    </div>
  );
}
