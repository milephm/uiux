import { useEffect } from 'react';
import { useT } from '../i18n';
import { formatMegabytes, useOfflineMap } from '../state/offlineMap';
import { useOnline } from '../state/useOnline';
import { Button } from './Button';

/**
 * Saving the map of Hà Nội for offline use: its size first, a button (nothing is downloaded until it is pressed),
 * progress with a way to stop, then what is saved and how to remove it.
 * `compact` is the short form shown above the map; Settings shows the full one.
 */
export function OfflineMap({ compact = false }: { compact?: boolean }) {
  const tr = useT();
  const online = useOnline();
  const { phase, info, loaded, refresh, save, cancel, remove } = useOfflineMap();
  useEffect(() => { void refresh(); }, [refresh]);

  // Nothing to say before the phone has looked, or when it cannot keep the map and the short form would only nag.
  if (phase === 'checking') return null;
  if (compact && (phase === 'saved' || phase === 'unsupported')) return null;

  const size = info ? formatMegabytes(info.bytes) : '';
  const name = info ? tr('offlineMap.name', { size }) : tr('offlineMap.nameOnly');
  const box = compact
    ? 'flex flex-col gap-2 rounded-xl bg-band px-3 py-3 sun:border-2 sun:border-foreground'
    : 'flex flex-col gap-2';

  return (
    <section aria-labelledby={compact ? undefined : 'offline-map-title'} aria-label={compact ? tr('offlineMap.title') : undefined} className={box}>
      {!compact && <h2 id="offline-map-title" className="mb-0 text-lg leading-6 font-extrabold tracking-tight">{tr('offlineMap.title')}</h2>}
      <p className="font-bold">{name}</p>

      {phase === 'saving' && (
        <>
          <progress className="h-3 w-full accent-primary" aria-label={tr('offlineMap.progress')} value={info ? loaded : undefined} max={info?.bytes} />
          <p className="text-sm text-muted-foreground" role="status">
            {tr('offlineMap.saving', { done: formatMegabytes(loaded), size: info ? size : '…' })}
          </p>
          <Button variant="secondary" onClick={cancel}>{tr('offlineMap.cancel')}</Button>
        </>
      )}

      {phase === 'saved' && (
        <>
          <p role="status">{tr('offlineMap.saved')}</p>
          <Button variant="secondary" onClick={() => { void remove(); }}>{tr('offlineMap.remove')}</Button>
        </>
      )}

      {(phase === 'idle' || phase === 'failed') && (
        <>
          <p className="text-sm text-muted-foreground" role={phase === 'failed' ? 'alert' : undefined}>
            {tr(phase === 'failed' ? 'offlineMap.failed' : online ? 'offlineMap.hint' : 'offlineMap.needsConnection')}
          </p>
          <Button variant={compact ? 'secondary' : 'primary'} disabled={!online} onClick={() => { void save(); }}>
            {tr(phase === 'failed' ? 'offlineMap.retry' : 'offlineMap.save')}
          </Button>
        </>
      )}

      {phase === 'unsupported' && <p className="text-sm text-muted-foreground">{tr('offlineMap.unsupported')}</p>}
    </section>
  );
}
