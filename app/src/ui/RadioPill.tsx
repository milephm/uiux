import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

const PILL = 'outline-sun relative inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-border bg-card px-4 py-1 has-checked:border-ink text-sm leading-5 font-bold text-foreground transition-colors has-checked:bg-ink has-checked:text-ink-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring';

/** A pill-shaped radio. The real input lies invisibly over the whole pill, so a tap anywhere on it selects.
 * The checked one carries a check mark, so selection never relies on colour alone. */
export function RadioPill({ name, checked, onChange, children }: {
  name: string; checked: boolean; onChange: () => void; children: ReactNode;
}) {
  return (
    <label className={PILL}>
      <input type="radio" name={name} className="absolute inset-0 size-full cursor-pointer opacity-0" checked={checked} onChange={onChange} />
      {checked && <Check size={16} aria-hidden="true" data-testid="selected-mark" />}
      {children}
    </label>
  );
}

/** A pill-shaped checkbox, with the same look and the same check mark when ticked. */
export function CheckPill({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className={PILL}>
      <input type="checkbox" className="absolute inset-0 size-full cursor-pointer opacity-0" checked={checked} onChange={onChange} />
      {checked && <Check size={16} aria-hidden="true" />}
      {children}
    </label>
  );
}
