import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import './ui.css';

export function Chip({ pressed, onToggle, children }: { pressed: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`chip${pressed ? ' chip--on' : ''}`} aria-pressed={pressed} onClick={onToggle}>
      {pressed && <Check size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}
