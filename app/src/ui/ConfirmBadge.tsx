import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { isConfirmationOld } from '../domain/time';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import { formatDate } from './format';

/** Who confirmed a dish. The date is shown only when the confirmation is old, as a reason to ask again. */
export function ConfirmBadge({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const now = useNow();
  if (!dish.vendorConfirmedOn || !dish.associationVerifiedOn) {
    return (
      <span className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
        <ShieldQuestion size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {tr('confirm.no')}
      </span>
    );
  }
  if (isConfirmationOld(dish.vendorConfirmedOn, now)) {
    return (
      <span className="inline-flex items-start gap-1.5 text-sm font-medium text-warn">
        <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {tr('confirm.old', { date: formatDate(lang, dish.vendorConfirmedOn) })}
      </span>
    );
  }
  return (
    <span className="inline-flex items-start gap-1.5 text-sm font-medium text-ok">
      <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {tr('confirm.yes')}
    </span>
  );
}
