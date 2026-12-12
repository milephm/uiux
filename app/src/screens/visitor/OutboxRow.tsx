import { CircleAlert, CloudOff } from 'lucide-react';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useStall } from '../../state/catalog';
import { useOutbox } from '../../state/outbox';
import type { OutboxItem } from '../../state/outbox';
import { useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { formatDate } from '../../ui/format';

const STOP_KEY = { full: 'outbox.stop.full', tooMany: 'outbox.stop.tooMany', refused: 'outbox.stop.refused' } as const satisfies Record<NonNullable<OutboxItem['stopped']>, TKey>;

/** One report or tour request kept on this phone: what it is, whether it waits or was refused, and a way to drop it. */
export function OutboxRow({ item }: { item: OutboxItem }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const stall = useStall(item.kind === 'correction' ? item.input.stallId : '');
  const remove = useOutbox((s) => s.remove);
  const what = item.kind === 'booking'
    ? tr('outbox.tour', { date: `${formatDate(lang, item.input.date)} · ${item.input.slot}` })
    : tr('outbox.report', { stall: stall?.name ?? item.input.stallId });
  return (
    <div className="outline-sun flex flex-col items-start gap-2 rounded-[1.5rem] border-2 border-dashed border-border bg-band p-4">
      <span className="font-semibold">{what}</span>
      <span className={`inline-flex items-start gap-1.5 text-sm font-bold ${item.stopped === undefined ? 'text-muted-foreground' : 'text-primary'}`}>
        {item.stopped === undefined
          ? <><CloudOff size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{tr('outbox.waiting')}</>
          : <><CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{tr(STOP_KEY[item.stopped])}</>}
      </span>
      <Button variant="secondary" onClick={() => remove(item.id)}>{tr('outbox.remove')}</Button>
    </div>
  );
}
