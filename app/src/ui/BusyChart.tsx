import { hmToMinutes } from '../domain/time';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import './ui.css';

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** Contiguous runs of busy hours as [start, endExclusive). */
function blocks(hours: number[]): [number, number][] {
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
  const runs = blocks(stall.busyHours);
  if (runs.length === 0) return null;
  const first = Math.min(Math.floor(hmToMinutes(stall.pattern.opens) / 60), runs[0][0]);
  const end = Math.max(Math.ceil(hmToMinutes(stall.pattern.usuallyEndsBy) / 60), runs[runs.length - 1][1]);
  const hours = Array.from({ length: end - first }, (_, i) => first + i);
  const caption = tr('busy.caption', {
    blocks: runs.map(([a, b]) => `${hh(a)}–${hh(b)}`).join(', '),
    end: hh(runs[runs.length - 1][1]),
  });
  return (
    <figure className="busy">
      <div className="busy__bars" aria-hidden="true">
        {hours.map((h) => (
          <span key={h} className={`busy__bar${stall.busyHours.includes(h) ? ' busy__bar--busy' : ''}`} />
        ))}
      </div>
      <figcaption className="busy__caption">{caption}</figcaption>
    </figure>
  );
}
