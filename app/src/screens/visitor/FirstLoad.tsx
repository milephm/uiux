import { useCallback, useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { syncOnce } from '../../state/sync';
import { Button } from '../../ui/Button';

/** Shown in place of the visitor pages until the first snapshot has arrived. */
export default function FirstLoad() {
  const tr = useT();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    void syncOnce().then((r) => { if (r === 'failed') setFailed(true); });
  }, []);
  useEffect(load, [load]);
  const retry = () => { setFailed(false); load(); };

  return (
    <main className="px-4 pt-2 pb-bottom flex flex-col gap-4">
      {failed ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-lg font-bold">{tr('firstLoad.failed')}</p>
          <Button onClick={retry}>{tr('firstLoad.retry')}</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3" role="status">
            <span className="size-5 animate-spin rounded-full border-[3px] border-border border-t-primary motion-reduce:animate-none" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-bold">{tr('firstLoad.loading')}</span>
              <span className="text-sm text-muted-foreground">{tr('firstLoad.hint')}</span>
            </span>
          </div>
          {/* The shape of Home while it loads, so the page does not jump when the stalls arrive. */}
          <div className="flex flex-col gap-4" aria-hidden="true">
            <div className="h-56 animate-pulse rounded-3xl bg-band motion-reduce:animate-none" />
            <div className="h-11 animate-pulse rounded-full bg-band motion-reduce:animate-none" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <div className="size-19 shrink-0 animate-pulse rounded-xl bg-band motion-reduce:animate-none" />
                <div className="flex flex-1 flex-col gap-2 py-1">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-band motion-reduce:animate-none" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-band motion-reduce:animate-none" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-band motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
