import { useState } from 'react';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { ApiFailure, sendCorrection } from '../../api/client';
import { useOnline } from '../../state/useOnline';
import { Button } from '../../ui/Button';
import { RadioPill } from '../../ui/RadioPill';
import { Sheet } from '../../ui/Sheet';
import './visitor.css';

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

  if (sent) return <p className="vis-thanks" role="status">{tr('report.thanks')}</p>;
  return (
    <form className="vis" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <fieldset className="vis-group">
        <legend className="vis-group__legend">{tr('report.what')}</legend>
        <div className="vis-options">
          {CATEGORIES.map((c) => (
            <RadioPill key={c} name="report-category" checked={category === c} onChange={() => setCategory(c)}>
              {tr(`report.cat.${c}` as TKey)}
            </RadioPill>
          ))}
        </div>
      </fieldset>
      <label className="vis-field">
        <span>{tr('report.text')}</span>
        <textarea className="vis-textarea" rows={4} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {!online && <p className="vis-hint">{tr('net.needed')}</p>}
      {failure !== null && <p role="alert" className="vis-error">{tr(failure)}</p>}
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
