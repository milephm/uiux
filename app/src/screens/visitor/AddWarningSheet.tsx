import type { OrderWarning } from '../../domain/orderWarnings';
import { SUBSTANCES } from '../../domain/substances';
import { useT } from '../../i18n';
import { useSettings } from '../../state/stores';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';

/** Asks before adding a dish that does not fit, is not sold today, or whose stall reported sold out or closed. */
export function AddWarningSheet({ open, warnings, onAdd, onClose }: {
  open: boolean; warnings: OrderWarning[]; onAdd: () => void; onClose: () => void;
}) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const line = (w: OrderWarning): string => {
    switch (w.kind) {
      case 'not_for_you': return tr('warn.notForYou', { list: w.substances.map((s) => SUBSTANCES[s][lang]).join(', ') });
      case 'not_sold_today': return tr('warn.notSoldToday');
      case 'few_left': return tr('warn.fewLeft', { t: w.at });
      case 'sold_out': return tr('warn.soldOut', { t: w.at });
      case 'closed': return tr('warn.closed', { t: w.at });
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title={tr('warn.title')}>
      <ul className="m-0 flex list-disc flex-col gap-2 pl-6">
        {warnings.map((w) => <li key={w.kind}>{line(w)}</li>)}
      </ul>
      <div className="flex flex-col gap-2">
        <Button onClick={onClose}>{tr('warn.cancel')}</Button>
        <Button variant="secondary" onClick={onAdd}>{tr('warn.addAnyway')}</Button>
      </div>
    </Sheet>
  );
}
