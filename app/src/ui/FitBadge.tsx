import { Check, X } from 'lucide-react';
import { dietFit, isProfileEmpty } from '../domain/diet';
import type { Fit } from '../domain/diet';
import { SUBSTANCES } from '../domain/substances';
import type { Dish } from '../domain/types';
import { useT } from '../i18n';
import { useProfile, useSettings } from '../state/stores';
import { cn } from '@/lib/utils';

const TINT: Record<Fit, string> = {
  fits: 'bg-ok-tint text-ok',
  ask_first: 'bg-warn-tint text-foreground',
  not_for_you: 'bg-danger-tint text-primary',
};

/** The fit label as a pill: an icon and the words, never colour alone. `onPhoto`: a plain pill for use over an image. */
export function FitPill({ fit, onPhoto = false, className }: { fit: Fit; onPhoto?: boolean; className?: string }) {
  const tr = useT();
  return (
    <span data-fit={fit} {...(onPhoto ? { 'data-on-photo': 'true' } : {})}
      className={cn('outline-sun inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap',
        onPhoto ? 'bg-card text-foreground shadow-float' : TINT[fit], className)}>
      {fit === 'fits' && <Check size={14} aria-hidden="true" />}
      {fit === 'ask_first' && (
        <span className="grid size-3.5 place-items-center rounded-full bg-warn text-[0.625rem] leading-none text-warn-foreground" aria-hidden="true">?</span>
      )}
      {fit === 'not_for_you' && <X size={14} aria-hidden="true" />}
      {tr(`fit.${fit}`)}
    </span>
  );
}

export function FitBadge({ dish, showReason = false, onPhoto = false }: { dish: Dish; showReason?: boolean; onPhoto?: boolean }) {
  const tr = useT();
  const lang = useSettings((s) => s.lang);
  const profile = useProfile((s) => s.profile);
  if (isProfileEmpty(profile)) return null;
  const { fit, reason, substances, others = [] } = dietFit(dish, profile);
  const items = substances.map((s) => SUBSTANCES[s][lang]).join(', ');
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <FitPill fit={fit} onPhoto={onPhoto} />
      {showReason && reason && <span className="text-sm text-muted-foreground">{tr(`fit.reason.${reason}`, { items })}</span>}
      {/* Typed under "Other": never part of the label, only something to ask about. */}
      {showReason && others.length > 0 && <span className="text-sm text-muted-foreground">{tr('fit.others', { items: others.join(', ') })}</span>}
    </span>
  );
}
