import { useId } from 'react';
import type { ReactNode } from 'react';
import { inOrder, SUBSTANCES } from '../../domain/substances';
import type { Substance } from '../../domain/types';
import { Button } from '../../ui/Button';
import type { FieldErrors } from './fieldErrors';
import './admin.css';

interface FieldProps { label: string; error?: string; hint?: string }

function useDescribed(error: string | undefined, hint: string | undefined) {
  const base = useId();
  const errorId = `${base}-error`;
  const hintId = `${base}-hint`;
  const describedBy = [hint === undefined ? null : hintId, error === undefined ? null : errorId].filter(Boolean).join(' ') || undefined;
  return { errorId, hintId, describedBy };
}

export function TextField({ label, value, onChange, error, hint, type = 'text', inputMode }: FieldProps & {
  value: string; onChange: (v: string) => void; type?: 'text' | 'date' | 'time'; inputMode?: 'numeric' | 'decimal';
}) {
  const id = useId();
  const { errorId, hintId, describedBy } = useDescribed(error, hint);
  return (
    <div className="adm-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="adm-input" type={type} inputMode={inputMode} value={value}
        aria-invalid={error === undefined ? undefined : true} aria-describedby={describedBy}
        onChange={(e) => { onChange(e.target.value); }} />
      {hint !== undefined && <p id={hintId} className="adm-field__hint">{hint}</p>}
      {error !== undefined && <p id={errorId} className="adm-field__error">{error}</p>}
    </div>
  );
}

export function SelectField<V extends string>({ label, value, onChange, options, error }: FieldProps & {
  value: V; onChange: (v: V) => void; options: readonly (readonly [V, string])[];
}) {
  const id = useId();
  const { errorId, describedBy } = useDescribed(error, undefined);
  return (
    <div className="adm-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="adm-input" value={value} aria-invalid={error === undefined ? undefined : true} aria-describedby={describedBy}
        onChange={(e) => { onChange(e.target.value as V); }}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
      {error !== undefined && <p id={errorId} className="adm-field__error">{error}</p>}
    </div>
  );
}

export function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="adm-check">
      <input type="checkbox" checked={checked} onChange={(e) => { onChange(e.target.checked); }} />
      <span>{label}</span>
    </label>
  );
}

export function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="adm-group">
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}

/** The 13 substances as checkboxes, named in Vietnamese. */
export function SubstanceGroup({ legend, value, onChange }: { legend: string; value: Substance[]; onChange: (v: Substance[]) => void }) {
  const toggle = (s: Substance, on: boolean) => { onChange(inOrder(on ? [...value, s] : value.filter((x) => x !== s))); };
  return (
    <FieldGroup legend={legend}>
      <div className="adm-checks">
        {(Object.keys(SUBSTANCES) as Substance[]).map((s) => (
          <CheckField key={s} label={SUBSTANCES[s].vi} checked={value.includes(s)} onChange={(on) => { toggle(s, on); }} />
        ))}
      </div>
    </FieldGroup>
  );
}

/** A list of items that each have a Vietnamese and an English text, with "Thêm" and "Xoá". */
export function PairList<T extends { vi: string; en: string }>({ label, items, onChange, make, errors, path, order = ['vi', 'en'] }: {
  label: string; items: T[]; onChange: (items: T[]) => void; make: () => T; errors: FieldErrors; path: string; order?: readonly ['vi' | 'en', 'vi' | 'en'];
}) {
  const edit = (i: number, side: 'vi' | 'en', text: string) => {
    onChange(items.map((item, j) => (j === i ? { ...item, [side]: text } : item)));
  };
  return (
    <FieldGroup legend={label}>
      <ul className="adm-pairs">
        {items.map((item, i) => (
          <li key={i} className="adm-pair">
            {order.map((side) => (
              <TextField key={side} label={`${label} ${i + 1} (${side.toUpperCase()})`} value={item[side]}
                error={errors[`${path}.${i}.${side}`] ?? errors[`${path}.${i}`]} onChange={(text) => { edit(i, side, text); }} />
            ))}
            <Button variant="danger-outline" aria-label={`Xoá ${label} ${i + 1}`} onClick={() => { onChange(items.filter((_, j) => j !== i)); }}>Xoá</Button>
          </li>
        ))}
      </ul>
      {errors[path] !== undefined && <p className="adm-field__error">{errors[path]}</p>}
      <Button variant="secondary" aria-label={`Thêm ${label}`} onClick={() => { onChange([...items, make()]); }}>Thêm</Button>
    </FieldGroup>
  );
}
