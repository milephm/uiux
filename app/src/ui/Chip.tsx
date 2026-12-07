import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

/** A filter toggle. The pressed one carries a check mark, so the state never relies on colour alone. */
export function Chip({ pressed, onToggle, children }: { pressed: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onToggle}
      className="outline-sun inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-band px-4 text-sm font-bold whitespace-nowrap text-foreground transition-colors aria-pressed:bg-ink aria-pressed:text-ink-foreground">
      {pressed && <Check size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}
