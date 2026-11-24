import { useSyncExternalStore } from 'react';
import { useCatalog } from './catalog';

function subscribe(onChange: () => void): () => void {
  const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  sw?.addEventListener('controllerchange', onChange);
  return () => sw?.removeEventListener('controllerchange', onChange);
}

const snapshot = (): boolean => Boolean((navigator.serviceWorker as ServiceWorkerContainer | undefined)?.controller);

/**
 * True once a service worker controls the page and a catalog is saved on the phone, i.e. the offline copy
 * is really there (not on plain-http LAN, not before the first load).
 */
export function useOfflineReady(): boolean {
  const controlled = useSyncExternalStore(subscribe, snapshot, () => false);
  const hasCatalog = useCatalog((s) => s.snapshot !== null);
  return controlled && hasCatalog;
}
