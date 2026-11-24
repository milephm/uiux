import { useId } from 'react';
import { splitByOpen } from '../domain/catalog';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { useLatestUpdates } from '../state/catalog';
import { useNow } from '../state/useNow';
import { StallRow } from './StallRow';

function Group({ label, stalls, distances, dimmed }: {
  label: string; stalls: Stall[]; distances?: Record<string, number>; dimmed: boolean;
}) {
  const id = useId();
  if (stalls.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mt-5 mb-1 text-lg leading-6 font-extrabold tracking-tight">{label}</h2>
      {stalls.map((s) => <StallRow key={s.id} stall={s} distanceM={distances?.[s.id]} dimmed={dimmed} />)}
    </section>
  );
}

/**
 * Stalls in two groups: open (or usually open) now, then the rest. Inside each group the stalls keep
 * the order they were given in, so the caller's fair order is never changed here.
 * `distances`: metres from the visitor, by stall id, when the location is known. `hideRest` drops the second group.
 */
export function StallGroups({ stalls, distances, hideRest = false }: {
  stalls: Stall[]; distances?: Record<string, number>; hideRest?: boolean;
}) {
  const tr = useT();
  const updates = useLatestUpdates();
  const now = useNow();
  const { open, rest } = splitByOpen(stalls, updates, now);
  return (
    <>
      <Group label={tr('groups.open', { n: open.length })} stalls={open} distances={distances} dimmed={false} />
      {!hideRest && <Group label={tr('groups.rest', { n: rest.length })} stalls={rest} distances={distances} dimmed />}
    </>
  );
}
