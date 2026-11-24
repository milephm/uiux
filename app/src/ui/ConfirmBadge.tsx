import { ShieldCheck, ShieldQuestion } from 'lucide-react';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useSettings } from '../state/stores';
import { formatDate } from './format';

export function ConfirmBadge({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  if (!dish.vendorConfirmedOn || !dish.associationVerifiedOn) {
    return (
      <span className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
        <ShieldQuestion size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {tr('confirm.no')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-start gap-1.5 text-sm font-medium text-ok">
      <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {tr('confirm.yes', { date: formatDate(lang, dish.vendorConfirmedOn) })}
    </span>
  );
}
