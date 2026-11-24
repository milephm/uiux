import { WifiOff } from 'lucide-react';
import { vnTime } from '../domain/time';
import { useT } from '../i18n';
import { isStale, useCatalog, useDeviceNowMs } from '../state/catalog';
import { useOnline } from '../state/useOnline';

/** "Offline · showing what we knew at 10:42" when the phone is offline or the last sync is over two minutes old. */
export function StaleLine() {
  const tr = useT();
  const online = useOnline();
  const lastSyncAt = useCatalog((s) => s.lastSyncAt);
  const nowMs = useDeviceNowMs();
  if (lastSyncAt === null || !isStale(lastSyncAt, online, nowMs)) return null;
  return (
    <p className="flex items-center gap-2 rounded-xl bg-warn-tint px-3 py-2 text-sm font-medium text-foreground sun:border-2 sun:border-foreground">
      <WifiOff size={16} className="shrink-0" aria-hidden="true" />
      <span>{tr('stale.line', { t: vnTime(new Date(lastSyncAt)) })}</span>
    </p>
  );
}
