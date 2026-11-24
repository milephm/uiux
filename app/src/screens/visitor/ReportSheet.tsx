import { useState } from 'react';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { ApiFailure, sendCorrection } from '../../api/client';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { RadioPill } from '../../ui/RadioPill';
import { Sheet } from '../../ui/Sheet';

const CATEGORIES = ['price', 'hours', 'ingredients', 'other'] as const;
const MAX = 280;

function ReportForm({ stallId, dishId }: { stallId: string; dishId?: string | undefined }) {
  const tr = useT();
  const online = useOnline();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('price');
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<TKey | null>(null);

  const submit = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await sendCorrection({ stallId, ...(dishId === undefined ? {} : { dishId }), text: text.trim(), category });
      setSent(true);
    } catch (e) {
      const tooMany = e instanceof ApiFailure && (e.code === 'rate_limited' || e.code === 'too_many_pending');
      setFailure(tooMany ? 'send.tooMany' : 'send.failed');
    } finally {
      setBusy(false);
    }
  };

  if (sent) return <p className="text-lg font-bold" role="status">{tr('report.thanks')}</p>;
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-lg leading-6 font-extrabold tracking-tight">{tr('report.what')}</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <RadioPill key={c} name="report-category" checked={category === c} onChange={() => setCategory(c)}>
              {tr(`report.cat.${c}` as TKey)}
            </RadioPill>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span>{tr('report.text')}</span>
        <textarea className="outline-sun w-full rounded-xl border border-input bg-card p-3 text-base font-normal text-foreground" rows={4} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {!online && <p className="text-sm text-muted-foreground">{tr('net.needed')}</p>}
      {failure !== null && <p role="alert" className="text-sm font-bold text-primary">{tr(failure)}</p>}
      <Button type="submit" disabled={text.trim() === '' || !online || busy}>{tr('report.send')}</Button>
    </form>
  );
}

export function ReportSheet({ open, onClose, stallId, dishId }: {
  open: boolean; onClose: () => void; stallId: string; dishId?: string | undefined;
}) {
  const tr = useT();
  return (
    <Sheet open={open} onClose={onClose} title={tr('report.title')}>
      <ReportForm stallId={stallId} dishId={dishId} />
    </Sheet>
  );
}
