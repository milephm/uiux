import { useState } from 'react';
import type { ReactNode } from 'react';
import { stallById } from '../../data/stalls';
import type { OrderWarning } from '../../domain/orderWarnings';
import { orderWarnings } from '../../domain/orderWarnings';
import { SUBSTANCES } from '../../domain/substances';
import { latestUpdate } from '../../domain/status';
import type { Dish } from '../../domain/types';
import { useT } from '../../i18n';
import { useOrder, useProfile, useService, useSettings } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { ReplaceOrderSheet } from './ReplaceOrderSheet';
import './visitor.css';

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
      case 'sold_out': return tr('warn.soldOut', { t: w.at });
      case 'closed': return tr('warn.closed', { t: w.at });
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title={tr('warn.title')}>
      <ul className="vis-warn-list">
        {warnings.map((w) => <li key={w.kind}>{line(w)}</li>)}
      </ul>
      <div className="vis-actions">
        <Button onClick={onClose}>{tr('warn.cancel')}</Button>
        <Button variant="secondary" onClick={onAdd}>{tr('warn.addAnyway')}</Button>
      </div>
    </Sheet>
  );
}

/**
 * "Add to order" for one dish, shared by the dish page and the diet card: warns first when something
 * is off, asks before replacing an order from another stall, then calls `onAdded`.
 */
export function useAddToOrder(dish: Dish, onAdded: () => void): { start: () => void; sheets: ReactNode } {
  const profile = useProfile((s) => s.profile);
  const updates = useService((s) => s.updates);
  const add = useOrder((s) => s.add);
  const replaceWith = useOrder((s) => s.replaceWith);
  const now = useNow();
  const [warning, setWarning] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const stall = stallById(dish.stallId);
  const warnings = stall ? orderWarnings(dish, stall, profile, latestUpdate(updates, stall.id), now) : [];

  const addNow = () => {
    if (add(dish) === 'added') onAdded();
    else setReplacing(true);
  };
  const start = () => (warnings.length > 0 ? setWarning(true) : addNow());

  const sheets = (
    <>
      <AddWarningSheet open={warning} warnings={warnings} onClose={() => setWarning(false)}
        onAdd={() => { setWarning(false); addNow(); }} />
      <ReplaceOrderSheet open={replacing} dish={dish} onClose={() => setReplacing(false)}
        onConfirm={() => { replaceWith(dish); setReplacing(false); onAdded(); }} />
    </>
  );
  return { start, sheets };
}
