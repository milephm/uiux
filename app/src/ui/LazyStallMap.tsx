import { lazy, Suspense } from 'react';
import type { StallMapProps } from './StallMap';

// Leaflet loads only when a map is first shown, in its own chunk.
const StallMap = lazy(() => import('./StallMap'));

/** `StallMap`, loaded on first use; an empty frame of the same size holds its place meanwhile. */
export function LazyStallMap(props: StallMapProps) {
  return (
    <Suspense fallback={<div className={`stall-map-wait${props.picker ? ' stall-map-wait--picker' : ''}`} />}>
      <StallMap {...props} />
    </Suspense>
  );
}
