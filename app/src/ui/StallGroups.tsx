import { useId } from 'react';
import { splitByOpen } from '../domain/catalog';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useLatestUpdates } from '../state/catalog';
import { useNow } from '../state/useNow';
import { StallRow } from './StallRow';

function Group({ label, note, stalls, distances, dimmed, variant }: {
  label: string; note?: string; stalls: Stall[]; distances?: Record<string, number>; dimmed: boolean; variant: 'list' | 'home';
}) {
  const id = useId();
  if (stalls.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <div className="mt-7 mb-1 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-xl leading-6 font-black tracking-tight">{label}</h2>
        {note && <span className="text-xs font-semibold text-muted-foreground">{note}</span>}
      </div>
      {stalls.map((s) => <StallRow key={s.id} stall={s} distanceM={distances?.[s.id]} dimmed={dimmed} variant={variant} />)}
    </section>
  );
}

/**
 * Stalls in two groups: open (or usually open) now, then the rest. Inside each group the stalls keep
 * the order they were given in, so the caller's fair order is never changed here.
 * `distances`: metres from the visitor, by stall id, when the location is known. `hideRest` drops the second group.
 */
export function StallGroups({ stalls, distances, hideRest = false, variant = 'list' }: {
  stalls: Stall[]; distances?: Record<string, number>; hideRest?: boolean; variant?: 'list' | 'home';
}) {
  const tr = useT();
  const updates = useLatestUpdates();
  const now = useNow();
  const { open, rest } = splitByOpen(stalls, updates, now);
  return (
    <>
      <Group label={tr('groups.open', { n: open.length })} note={tr('groups.fair')} stalls={open} distances={distances} dimmed={false} variant={variant} />
      {!hideRest && <Group label={tr('groups.rest', { n: rest.length })} stalls={rest} distances={distances} dimmed variant={variant} />}
    </>
  );
}
