import { displayStatus, shortStatusLine } from '../domain/status';
import { STATUS_LOOK } from './statusLook';
import type { Stall } from '../domain/types';
import { useLatestUpdate } from '../state/catalog';
import { useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import './ui.css';

export function StatusLine({ stall }: { stall: Stall }) {
  const lang = useSettings((s) => s.lang);
  const latest = useLatestUpdate(stall.id);
  const now = useNow();
  const d = displayStatus(stall, latest, now);
  const { Icon, tone, filled } = STATUS_LOOK[d.state];
  return (
    <span className={`status status--${tone}`}>
      <Icon size={16} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
      <span>{shortStatusLine(lang, stall, d, now)}</span>
    </span>
  );
}
