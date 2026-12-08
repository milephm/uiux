import { hmToMinutes } from '../domain/time';
import { busyChart, quietestHour } from '../domain/stallFacts';
import type { BusyLevel, Stall } from '../domain/types';
import { useT } from '../i18n';

const BAR: Record<BusyLevel, string> = {
  1: 'h-1/4 bg-input',
  2: 'h-1/2 bg-pop',
  3: 'h-full bg-primary',
};
const FIRST_HOUR = 6;
const LAST_HOUR = 22;

/** Whether anything is recorded about when a stall is busy. */
const hasBusyData = (stall: Pick<Stall, 'busyHours' | 'busyProfile'>): boolean =>
  stall.busyHours.length > 0 || Object.keys(stall.busyProfile ?? {}).length > 0;

/** "Busy hours today": one bar per hour the stall is open (quiet, getting busy, busiest) and the quietest hour. */
export function BusyChart({ stall }: { stall: Stall }) {
  const tr = useT();
  if (!hasBusyData(stall)) return null;
  const opens = Math.max(FIRST_HOUR, Math.floor(hmToMinutes(stall.pattern.opens) / 60));
  const last = Math.min(LAST_HOUR, Math.ceil(hmToMinutes(stall.pattern.usuallyEndsBy) / 60) - 1);
  const chart = busyChart(stall, opens, Math.max(opens, last));
  const quiet = quietestHour(chart, opens);
  return (
    <figure className="m-0">
      <figcaption className="mb-3 flex items-baseline justify-between gap-3">
        <span className="text-lg leading-6 font-extrabold tracking-tight">{tr('busy.title')}</span>
        {quiet !== null && (
          <span className="text-[0.8125rem] font-semibold text-muted-foreground">{tr('busy.quietest', { t: `${String(quiet).padStart(2, '0')}:00` })}</span>
        )}
      </figcaption>
      <ol className="m-0 flex h-16 list-none items-end gap-1 p-0">
        {chart.map(({ hour, level }) => (
          <li key={hour} data-level={level} className={`flex-1 rounded-md ${BAR[level]}`} />
        ))}
      </ol>
      <div className="mt-1 flex gap-1 text-center text-[0.6875rem] leading-4 text-muted-foreground" aria-hidden="true">
        {chart.map(({ hour }) => <span key={hour} className="flex-1">{hour}</span>)}
      </div>
    </figure>
  );
}
