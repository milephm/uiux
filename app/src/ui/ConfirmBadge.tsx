import { ShieldCheck, ShieldQuestion } from 'lucide-react';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useSettings } from '../state/stores';
import { formatDate } from './format';
import './ui.css';

export function ConfirmBadge({ dish }: { dish: Dish }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  if (!dish.vendorConfirmedOn || !dish.associationVerifiedOn) {
    return (
      <span className="confirm confirm--no">
        <ShieldQuestion size={16} aria-hidden="true" />
        {tr('confirm.no')}
      </span>
    );
  }
  return (
    <span className="confirm">
      <ShieldCheck size={16} aria-hidden="true" />
      {tr('confirm.yes', { date: formatDate(lang, dish.vendorConfirmedOn) })}
    </span>
  );
}
