import { displayStatus, shortStatusLine } from '../domain/status';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useLatestUpdate } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import { STATUS_LOOK } from './statusLook';
import { cn } from '@/lib/utils';

/**
 * The card under a stall's cover: its name, one line with the address, the walk and the kind, and a status card.
 * `walk` is known once the visitor's place is. `onWrong` opens the report sheet ("Wrong?").
 */
export function StallSummary({ stall, walk, onWrong }: { stall: Stall; walk?: { distanceM: number; minutes: number }; onWrong: () => void }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const now = useNow();
  const latest = useLatestUpdate(stall.id);
  const d = displayStatus(stall, latest, now);
  const { Icon, filled } = STATUS_LOOK[d.state];
  const open = d.state === 'open';
  const title = open ? (stall.pattern.untilSoldOut ? tr('stall.status.openSoldOut') : tr('stall.status.open', { t: stall.pattern.usuallyEndsBy })) : shortStatusLine(lang, stall, d, now);
  const line = [stall.landmark[lang], walk ? tr('stall.fact.walk', { m: walk.minutes }) : null, stall.kind[lang]].filter(Boolean).join(' · ');
  return (
    <div data-testid="stall-summary" className="relative z-10 mx-5 mt-5 text-foreground">
      <h1 className="text-[1.875rem] leading-[1.05] font-black tracking-tight" lang="vi">{stall.name}</h1>
      <p className="mt-1 text-base leading-6 text-muted-foreground">{line}</p>
      <div data-status={d.state} className={cn('outline-sun mt-4 flex items-center gap-3 rounded-3xl px-3.5 py-4', open ? 'bg-ok-tint text-ok' : 'bg-band text-foreground')}>
        {open ? (
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-ok/20"><span className="size-4 rounded-full bg-ok" /></span>
        ) : (
          <Icon size={22} className="shrink-0" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[1.0625rem] leading-6 font-extrabold">{title}</p>
          {d.confirmed && d.updatedAt !== undefined && open && (
            <p className="text-[0.8125rem] leading-5 font-bold">{tr(latest?.source === 'association' ? 'stall.status.confirmedByAssociation' : 'stall.status.confirmed', { t: d.updatedAt })}</p>
          )}
        </div>
        <button type="button" onClick={onWrong}
          className="outline-sun min-h-11 shrink-0 cursor-pointer text-[0.9375rem] font-extrabold text-ok underline underline-offset-4">
          {tr('stall.wrong')}
        </button>
      </div>
    </div>
  );
}
