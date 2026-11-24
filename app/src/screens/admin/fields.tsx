import { useId } from 'react';
import type { ReactNode } from 'react';
import { inOrder, SUBSTANCES } from '../../domain/substances';
import type { Substance } from '../../domain/types';
import { Button } from '../../ui/Button';
import type { FieldErrors } from './fieldErrors';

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
    <div className="flex flex-col gap-1 text-sm font-semibold">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" type={type} inputMode={inputMode} value={value}
        aria-invalid={error === undefined ? undefined : true} aria-describedby={describedBy}
        onChange={(e) => { onChange(e.target.value); }} />
      {hint !== undefined && <p id={hintId} className="text-sm font-normal text-muted-foreground">{hint}</p>}
      {error !== undefined && <p id={errorId} className="text-sm font-bold text-primary">{error}</p>}
    </div>
  );
}

export function SelectField<V extends string>({ label, value, onChange, options, error }: FieldProps & {
  value: V; onChange: (v: V) => void; options: readonly (readonly [V, string])[];
}) {
  const id = useId();
  const { errorId, describedBy } = useDescribed(error, undefined);
  return (
    <div className="flex flex-col gap-1 text-sm font-semibold">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" value={value} aria-invalid={error === undefined ? undefined : true} aria-describedby={describedBy}
        onChange={(e) => { onChange(e.target.value as V); }}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
      {error !== undefined && <p id={errorId} className="text-sm font-bold text-primary">{error}</p>}
    </div>
  );
}

export function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-base font-normal [&>input]:size-6 [&>input]:shrink-0">
      <input type="checkbox" checked={checked} onChange={(e) => { onChange(e.target.checked); }} />
      <span>{label}</span>
    </label>
  );
}

export function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="outline-sun m-0 flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 [&>legend]:px-2 [&>legend]:font-bold">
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
      <div className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-x-3 gap-y-1">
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
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item, i) => (
          <li key={i} className="flex flex-col gap-2 border-b border-border pb-3">
            {order.map((side) => (
              <TextField key={side} label={`${label} ${i + 1} (${side.toUpperCase()})`} value={item[side]}
                error={errors[`${path}.${i}.${side}`] ?? errors[`${path}.${i}`]} onChange={(text) => { edit(i, side, text); }} />
            ))}
            <Button variant="danger-outline" aria-label={`Xoá ${label} ${i + 1}`} onClick={() => { onChange(items.filter((_, j) => j !== i)); }}>Xoá</Button>
          </li>
        ))}
      </ul>
      {errors[path] !== undefined && <p className="text-sm font-bold text-primary">{errors[path]}</p>}
      <Button variant="secondary" aria-label={`Thêm ${label}`} onClick={() => { onChange([...items, make()]); }}>Thêm</Button>
    </FieldGroup>
  );
}
