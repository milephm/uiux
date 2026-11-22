import { useState } from 'react';
import { useT } from '../../i18n';
import type { TKey } from '../../i18n';
import { useService } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { Button } from '../../ui/Button';
import { RadioPill } from '../../ui/RadioPill';
import { Sheet } from '../../ui/Sheet';
import './visitor.css';

const CATEGORIES = ['price', 'hours', 'ingredients', 'other'] as const;
const MAX = 280;

function ReportForm({ stallId, dishId }: { stallId: string; dishId?: string | undefined }) {
  const tr = useT();
  const now = useNow();
  const report = useService((s) => s.reportWrongInfo);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('price');
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);

  if (sent) return <p className="vis-thanks" role="status">{tr('report.thanks')}</p>;
  return (
    <form className="vis" onSubmit={(e) => { e.preventDefault(); report(stallId, dishId, text, now, category); setSent(true); }}>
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
      <Button type="submit" disabled={text.trim() === ''}>{tr('report.send')}</Button>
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
