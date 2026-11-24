import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

/** A pill-shaped radio. The real input lies invisibly over the whole pill, so a tap anywhere on it selects.
 * The checked one carries a check mark, so selection never relies on colour alone. */
export function RadioPill({ name, checked, onChange, children }: {
  name: string; checked: boolean; onChange: () => void; children: ReactNode;
}) {
  return (
    <label className="outline-sun relative inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-band px-4 text-sm font-semibold text-foreground transition-colors has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      <input type="radio" name={name} className="absolute inset-0 size-full cursor-pointer opacity-0" checked={checked} onChange={onChange} />
      {checked && <Check size={16} aria-hidden="true" data-testid="selected-mark" />}
      {children}
    </label>
  );
}
