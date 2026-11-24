import { hmToMinutes } from '../domain/time';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** Contiguous runs of busy hours as [start, endExclusive). */
function busyBlocks(hours: number[]): [number, number][] {
  const sorted = [...new Set(hours)].sort((a, b) => a - b);
  const out: [number, number][] = [];
  for (const h of sorted) {
    const last = out[out.length - 1];
    if (last && last[1] === h) last[1] = h + 1;
    else out.push([h, h + 1]);
  }
  return out;
}

export function BusyChart({ stall }: { stall: Stall }) {
  const tr = useT();
  const runs = busyBlocks(stall.busyHours);
  if (runs.length === 0) return null;
  const first = Math.min(Math.floor(hmToMinutes(stall.pattern.opens) / 60), runs[0][0]);
  const end = Math.max(Math.ceil(hmToMinutes(stall.pattern.usuallyEndsBy) / 60), runs[runs.length - 1][1]);
  const hours = Array.from({ length: end - first }, (_, i) => first + i);
  const caption = tr('busy.caption', {
    blocks: runs.map(([a, b]) => `${hh(a)}–${hh(b)}`).join(', '),
    end: hh(runs[runs.length - 1][1]),
  });
  return (
    <figure className="m-0">
      <div className="flex h-12 items-end gap-1" aria-hidden="true">
        {hours.map((h) => (
          <span key={h} className={stall.busyHours.includes(h)
            ? 'h-full flex-1 rounded-sm bg-primary'
            : 'h-1/3 flex-1 rounded-sm bg-input'} />
        ))}
      </div>
      <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}
