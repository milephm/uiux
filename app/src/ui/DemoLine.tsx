import { Info } from 'lucide-react';
import { useT } from '../i18n';
import './ui.css';

/** "Demo data · ingredients follow the usual recipe…" on the pages of a stall marked `demo`. */
export function DemoLine() {
  const tr = useT();
  return (
    <p className="demo-line">
      <Info size={16} aria-hidden="true" />
      <span>{tr('demo.line')}</span>
    </p>
  );
}
