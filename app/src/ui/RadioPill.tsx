import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import './ui.css';

/** A pill-shaped radio. The checked one carries a check mark, so selection never relies on colour alone. */
export function RadioPill({ name, checked, onChange, children }: {
  name: string; checked: boolean; onChange: () => void; children: ReactNode;
}) {
  return (
    <label className={`pill-option${checked ? ' pill-option--on' : ''}`}>
      <input type="radio" name={name} className="pill-option__input" checked={checked} onChange={onChange} />
      {checked && <Check size={16} aria-hidden="true" data-testid="selected-mark" />}
      {children}
    </label>
  );
}
