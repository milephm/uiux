import { Check, X } from 'lucide-react';
import { dietFit, isProfileEmpty } from '../domain/diet';
import { SUBSTANCES } from '../domain/substances';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useProfile, useSettings } from '../state/stores';
import './ui.css';

export function FitBadge({ dish, showReason = false }: { dish: Dish; showReason?: boolean }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  if (isProfileEmpty(profile)) return null;
  const { fit, reason, substances } = dietFit(dish, profile);
  const items = substances.map((s) => SUBSTANCES[s][lang]).join(', ');
  return (
    <span className="fit">
      <span className={`fit__pill fit__pill--${fit}`}>
        {fit === 'fits' && <Check size={16} aria-hidden="true" />}
        {fit === 'ask_first' && <span className="fit__disc" aria-hidden="true">?</span>}
        {fit === 'not_for_you' && <X size={16} aria-hidden="true" />}
        {tr(`fit.${fit}`)}
      </span>
      {showReason && reason && <span className="fit__reason">{tr(`fit.reason.${reason}`, { items })}</span>}
    </span>
  );
}
