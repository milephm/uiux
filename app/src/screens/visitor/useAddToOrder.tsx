import { useState } from 'react';
import type { ReactNode } from 'react';
import { stallById } from '../../data/stalls';
import { orderWarnings } from '../../domain/orderWarnings';
import { latestUpdate } from '../../domain/status';
import type { Dish } from '../../domain/types';
import { useOrder, useProfile, useService } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { AddWarningSheet } from './AddWarningSheet';
import { ReplaceOrderSheet } from './ReplaceOrderSheet';

/**
 * "Add to order" for one dish, shared by the dish page and the diet card: warns first when something
 * is off, asks before replacing an order from another stall, then calls `onAdded`.
 */
export function useAddToOrder(dish: Dish, onAdded: () => void): { start: () => void; sheets: ReactNode; kept: boolean } {
  const profile = useProfile((s) => s.profile);
  const updates = useService((s) => s.updates);
  const add = useOrder((s) => s.add);
  const replaceWith = useOrder((s) => s.replaceWith);
  const now = useNow();
  const [warning, setWarning] = useState(false);
  const [replacing, setReplacing] = useState(false);
  /** True after the visitor chose to keep the order they already had. */
  const [kept, setKept] = useState(false);
  const stall = stallById(dish.stallId);
  const warnings = stall ? orderWarnings(dish, stall, profile, latestUpdate(updates, stall.id), now) : [];

  const addNow = () => {
    if (add(dish) === 'added') onAdded();
    else setReplacing(true);
  };
  const start = () => { setKept(false); if (warnings.length > 0) setWarning(true); else addNow(); };

  const sheets = (
    <>
      <AddWarningSheet open={warning} warnings={warnings} onClose={() => setWarning(false)}
        onAdd={() => { setWarning(false); addNow(); }} />
      <ReplaceOrderSheet open={replacing} dish={dish} onClose={() => { setReplacing(false); setKept(true); }}
        onConfirm={() => { replaceWith(dish); setReplacing(false); onAdded(); }} />
    </>
  );
  return { start, sheets, kept };
}
