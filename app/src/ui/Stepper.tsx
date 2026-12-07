import { Minus, Plus } from 'lucide-react';
import { useT } from '../i18n';

const BTN = 'grid size-11 place-items-center rounded-full bg-card text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.12)] sun:border-2 disabled:opacity-40';

export function Stepper({ value, min, max, onChange, label }: {
  value: number; min: number; max: number; onChange: (value: number) => void; label: string;
}) {
  const tr = useT();
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-band p-1" role="group" aria-label={label}>
      <button type="button" className={BTN} disabled={value <= min}
        aria-label={tr('ui.stepper.dec', { label })} onClick={() => onChange(value - 1)}>
        <Minus size={20} aria-hidden="true" />
      </button>
      <output className="min-w-6 text-center text-lg font-extrabold tabular-nums" aria-live="polite">{value}</output>
      <button type="button" className={BTN} disabled={value >= max}
        aria-label={tr('ui.stepper.inc', { label })} onClick={() => onChange(value + 1)}>
        <Plus size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
