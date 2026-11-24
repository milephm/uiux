import { displayStatus, shortStatusLine } from '../domain/status';
import { STATUS_LOOK } from './statusLook';
import type { Stall } from '../domain/types';
import { useLatestUpdate } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import { cn } from '@/lib/utils';

const TONE = {
  ok: 'font-semibold text-ok',
  ink: 'font-medium text-foreground',
  muted: 'font-medium text-muted-foreground',
} as const;

/** The one short status line of a stall: an icon whose shape says the state, and the words. */
export function StatusLine({ stall, className }: { stall: Stall; className?: string }) {
  const lang = useSettings((s) => s.lang);
  const latest = useLatestUpdate(stall.id);
  const now = useNow();
  const d = displayStatus(stall, latest, now);
  const { Icon, tone, filled } = STATUS_LOOK[d.state];
  return (
    <span className={cn('inline-flex items-start gap-1.5 text-[0.8125rem] leading-5', TONE[tone], className)} data-status={d.state}>
      <Icon size={14} className="mt-[0.1875rem] shrink-0" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
      <span>{shortStatusLine(lang, stall, d, now)}</span>
    </span>
  );
}
