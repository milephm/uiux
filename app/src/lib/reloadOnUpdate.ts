type Container = Pick<ServiceWorkerContainer, 'controller' | 'addEventListener'>;

/**
 * Reloads the page once when a newer service worker takes over, so a returning visitor sees the new build on the
 * first open instead of the cached one. The worker skips waiting and claims clients (vite-plugin-pwa autoUpdate),
 * and it only checks for an update on page load, so the reload lands in the first seconds, before any input.
 * The very first install also fires `controllerchange` (clientsClaim); that one is ignored, the page is already new.
 */
export function reloadOnUpdate(
  sw: Container | undefined = (navigator.serviceWorker as ServiceWorkerContainer | undefined),
  reload: () => void = () => location.reload(),
): void {
  if (!sw) return;
  const hadController = Boolean(sw.controller);
  let reloading = false;
  sw.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    reload();
  });
}
