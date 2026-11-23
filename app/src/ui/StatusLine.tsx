import { displayStatus, latestUpdate, statusLine } from '../domain/status';
import { STATUS_LOOK } from './statusLook';
import type { Stall } from '../domain/types';
import { useService, useSettings } from '../state/stores';
import { useNow } from '../state/useNow';
import './ui.css';

export function StatusLine({ stall }: { stall: Stall }) {
  const lang = useSettings((s) => s.lang);
  const updates = useService((s) => s.updates);
  const now = useNow();
  const d = displayStatus(stall, latestUpdate(updates, stall.id), now);
  const { Icon, tone, filled } = STATUS_LOOK[d.state];
  return (
    <span className={`status status--${tone}`}>
      <Icon size={16} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
      <span>{statusLine(lang, d)}</span>
    </span>
  );
}
