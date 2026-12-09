import { hmToMinutes, vnMinutes } from '../domain/time';
import { busyChart, quietestHour } from '../domain/stallFacts';
import type { BusyLevel, Stall } from '../domain/types';
import { useT } from '../i18n';
import { useNow } from '../state/useNow';

const BAR: Record<BusyLevel, string> = {
  1: 'h-[30%] bg-border',
  2: 'h-[55%] bg-pop',
  3: 'h-full bg-primary',
};
const FIRST_HOUR = 6;
const LAST_HOUR = 22;

/** Whether anything is recorded about when a stall is busy. */
const hasBusyData = (stall: Pick<Stall, 'busyHours' | 'busyProfile'>): boolean =>
  stall.busyHours.length > 0 || Object.keys(stall.busyProfile ?? {}).length > 0;

/** The busiest hours as spans: "12:00–14:00, 18:00–19:00" (the end is the hour after the last busy one). */
function busiestSpans(chart: { hour: number; level: BusyLevel }[]): string {
  const spans: string[] = [];
  let start: number | null = null;
  const hm = (h: number) => `${String(h).padStart(2, '0')}:00`;
  chart.forEach(({ hour, level }, i) => {
    if (level === 3 && start === null) start = hour;
    const next = chart[i + 1];
    if (start !== null && (level !== 3 || next === undefined || next.level !== 3)) {
      spans.push(`${hm(start)}–${hm(hour + 1)}`);
      start = null;
    }
  });
  return spans.join(', ');
}

/** "Busy hours today": one bar per hour the stall is open (quiet, getting busy, busiest) and the quietest hour. */
export function BusyChart({ stall }: { stall: Stall }) {
  const tr = useT();
  const now = useNow();
  if (!hasBusyData(stall)) return null;
  const opens = Math.max(FIRST_HOUR, Math.floor(hmToMinutes(stall.pattern.opens) / 60));
  const last = Math.min(LAST_HOUR, Math.ceil(hmToMinutes(stall.pattern.usuallyEndsBy) / 60) - 1);
  const chart = busyChart(stall, opens, Math.max(opens, last));
  // Only the hours still ahead: never "quietest" for an hour that has gone, or the one that is half over.
  const quiet = quietestHour(chart, Math.max(opens, Math.floor(vnMinutes(now) / 60) + 1));
  const busiest = busiestSpans(chart);
  return (
    <figure className="m-0">
      <figcaption className="mb-3 flex items-baseline justify-between gap-3">
        <span className="text-xl leading-6 font-black tracking-tight">{tr('busy.title')}</span>
        {quiet !== null && (
          <span className="text-sm font-bold text-muted-foreground">{tr('busy.quietest', { t: `${String(quiet).padStart(2, '0')}:00` })}</span>
        )}
      </figcaption>
      {busiest !== '' && <p className="sr-only">{tr('busy.busiest', { blocks: busiest })}</p>}
      <ol className="m-0 flex h-24 list-none items-end gap-1.5 p-0" data-level-list aria-hidden="true">
        {chart.map(({ hour, level }) => (
          <li key={hour} data-level={level} className={`flex-1 rounded-[0.625rem] sun:border-2 sun:border-foreground ${BAR[level]}`} />
        ))}
      </ol>
      <div className="mt-2 flex gap-1.5 text-center text-xs leading-4 text-muted-foreground" aria-hidden="true">
        {chart.map(({ hour }) => <span key={hour} className="flex-1">{hour}</span>)}
      </div>
    </figure>
  );
}
