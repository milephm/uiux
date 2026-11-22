import { Minus, Plus } from 'lucide-react';
import { useT } from '../i18n';
import './ui.css';

export function Stepper({ value, min, max, onChange, label }: {
  value: number; min: number; max: number; onChange: (value: number) => void; label: string;
}) {
  const tr = useT();
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="stepper__btn" disabled={value <= min}
        aria-label={tr('ui.stepper.dec', { label })} onClick={() => onChange(value - 1)}>
        <Minus size={20} aria-hidden="true" />
      </button>
      <output className="stepper__value" aria-live="polite">{value}</output>
      <button type="button" className="stepper__btn" disabled={value >= max}
        aria-label={tr('ui.stepper.inc', { label })} onClick={() => onChange(value + 1)}>
        <Plus size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
