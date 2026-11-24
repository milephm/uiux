import { lazy, Suspense } from 'react';
import type { StallMapProps } from './StallMap';

// Leaflet loads only when a map is first shown, in its own chunk.
const StallMap = lazy(() => import('./StallMap'));

/** `StallMap`, loaded on first use; an empty frame of the same size holds its place meanwhile. */
export function LazyStallMap(props: StallMapProps) {
  return (
    <Suspense fallback={<div className={`w-full rounded-2xl bg-band ${props.picker ? 'aspect-[4/3]' : 'aspect-square'}`} />}>
      <StallMap {...props} />
    </Suspense>
  );
}
