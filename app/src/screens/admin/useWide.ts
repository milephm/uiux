import { useSyncExternalStore } from 'react';

/** From this width the back office has a sidebar and tables; below it, tabs and cards. */
const WIDE = '(min-width: 900px)';
const media = (): MediaQueryList | null =>
  (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null);
function subscribe(onChange: () => void): () => void {
  const m = media();
  m?.addEventListener('change', onChange);
  return () => m?.removeEventListener('change', onChange);
}

/** True on a screen at least 900 px wide. */
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
}
