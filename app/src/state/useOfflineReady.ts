import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  sw?.addEventListener('controllerchange', onChange);
  return () => sw?.removeEventListener('controllerchange', onChange);
}

const snapshot = (): boolean => Boolean((navigator.serviceWorker as ServiceWorkerContainer | undefined)?.controller);

/** True once a service worker controls the page, i.e. the offline copy is really there (not on plain-http LAN). */
export function useOfflineReady(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
