import { useCallback, useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { syncOnce } from '../../state/sync';
import { Button } from '../../ui/Button';
import './visitor.css';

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
    <main className="screen vis">
      {failed ? (
        <div className="vis-empty" role="alert">
          <p className="vis-empty__title">{tr('firstLoad.failed')}</p>
          <Button onClick={retry}>{tr('firstLoad.retry')}</Button>
        </div>
      ) : (
        <p className="vis-intro" role="status">{tr('firstLoad.loading')}</p>
      )}
    </main>
  );
}
