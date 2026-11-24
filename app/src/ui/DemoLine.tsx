import { Info } from 'lucide-react';
import { useT } from '../i18n';

/** "Ingredients follow the usual recipe · not yet confirmed by this stall", on the pages of a stall marked `demo`. */
export function DemoLine() {
  const tr = useT();
  return (
    <p className="outline-sun flex items-start gap-2 rounded-xl bg-band p-3 text-sm text-muted-foreground">
      <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{tr('demo.line')}</span>
    </p>
  );
}
