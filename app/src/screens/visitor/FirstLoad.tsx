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
        <p className="text-sm text-muted-foreground" role="status">{tr('firstLoad.loading')}</p>
      )}
    </main>
  );
}
