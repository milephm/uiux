import { fetchSnapshot } from '../api/client';
import { isSnapshot, useCatalog } from './catalog';

const EVERY_MS = 10_000;

let inFlight: Promise<'ok' | 'unchanged' | 'failed'> | null = null;

async function run(): Promise<'ok' | 'unchanged' | 'failed'> {
  const { snapshot, etag } = useCatalog.getState();
  try {
    const answer = await fetchSnapshot(snapshot === null ? null : etag);
    if (answer === 'unchanged') {
      if (useCatalog.getState().snapshot === null) return 'failed';
      useCatalog.getState().markSynced(Date.now());
      return 'unchanged';
    }
    if (!isSnapshot(answer.snapshot)) return 'failed';
    useCatalog.getState().applySnapshot(answer.snapshot, answer.etag, Date.now());
    return 'ok';
  } catch {
    return 'failed';
  }
}

/** Asks the server for the snapshot once; a call made while one is running shares its answer. Never throws. */
export function syncOnce(): Promise<'ok' | 'unchanged' | 'failed'> {
  inFlight ??= run().finally(() => { inFlight = null; });
  return inFlight;
}

/** Syncs now, then every 10 s while the page is visible, and when it becomes visible, comes online or gets focus. */
export function startSync(): () => void {
  const visible = () => document.visibilityState === 'visible';
  const onVisibility = () => { if (visible()) void syncOnce(); };
  const onWake = () => { void syncOnce(); };
  void syncOnce();
  const timer = setInterval(() => { if (visible()) void syncOnce(); }, EVERY_MS);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onWake);
  window.addEventListener('focus', onWake);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onWake);
    window.removeEventListener('focus', onWake);
  };
}
