import { WifiOff } from 'lucide-react';
import { vnTime } from '../domain/time';
import { useT } from '../i18n';
import { isStale, useCatalog, useDeviceNowMs } from '../state/catalog';
import { useOnline } from '../state/useOnline';
import './ui.css';

/** "Offline · showing what we knew at 10:42" when the phone is offline or the last sync is over two minutes old. */
export function StaleLine() {
  const tr = useT();
  const online = useOnline();
  const lastSyncAt = useCatalog((s) => s.lastSyncAt);
  const nowMs = useDeviceNowMs();
  if (lastSyncAt === null || !isStale(lastSyncAt, online, nowMs)) return null;
  return (
    <p className="stale-line">
      <WifiOff size={16} aria-hidden="true" />
      <span>{tr('stale.line', { t: vnTime(new Date(lastSyncAt)) })}</span>
    </p>
  );
}
