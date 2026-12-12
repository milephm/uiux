import { Clock, Hourglass, Moon, UtensilsCrossed } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { notOpenBanner } from '../domain/notOpenBanner';
import type { NotOpenBanner as Banner } from '../domain/notOpenBanner';
import { displayStatus } from '../domain/status';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useLatestUpdate } from '../state/catalog';
import { useNow } from '../state/useNow';

const ICON: Record<Banner['title'], LucideIcon> = {
  'stall.banner.soldOut.title': UtensilsCrossed,
  'stall.banner.closed.title': Moon,
  'stall.banner.maySoldOut.title': Clock,
  'stall.banner.notYet.title': Clock,
  'stall.banner.notNow.title': Moon,
  'stall.banner.fewLeft.title': Hourglass,
};

/** A calm amber banner for a stall that is not open: an icon and words, nothing when it is open or usually open. */
export function NotOpenBanner({ stall, className = 'mx-3 mt-3' }: { stall: Stall; className?: string }) {
  const tr = useT();
  const latest = useLatestUpdate(stall.id);
  const now = useNow();
  const banner = notOpenBanner(stall, displayStatus(stall, latest, now), now);
  if (!banner) return null;
  const Icon = ICON[banner.title];
  return (
    <div role="status" aria-labelledby="not-open-title" data-testid="not-open-banner"
      className={`outline-sun ${className} flex items-start gap-3 rounded-[1.5rem] bg-warn-tint p-4 text-foreground`}>
      <Icon size={24} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p id="not-open-title" className="text-base leading-6 font-extrabold">{tr(banner.title)}</p>
        <p className="text-sm leading-5">{tr(banner.body, { t: banner.t ?? '', opens: banner.opens ?? '' })}</p>
      </div>
    </div>
  );
}
