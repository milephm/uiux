import { useSyncExternalStore } from 'react';
import { useSettings } from './stores';

const QUERY = '(prefers-color-scheme: dark)';
const media = (): MediaQueryList | null =>
  (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null);

function subscribe(onChange: () => void): () => void {
  const m = media();
  m?.addEventListener('change', onChange);
  return () => m?.removeEventListener('change', onChange);
}

/** True when the Appearance setting asks for dark: Dark, or System on a phone set to dark. Sun mode is not considered here. */
export function useResolvedDark(): boolean {
  const appearance = useSettings((s) => s.appearance);
  const systemDark = useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
  return appearance === 'dark' || (appearance === 'system' && systemDark);
}
