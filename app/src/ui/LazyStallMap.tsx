import { Component, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import type { StallMapProps } from './StallMap';

// Leaflet loads only when a map is first shown, in its own chunk.
const StallMap = lazy(() => import('./StallMap'));

/**
 * Keeps the page when the map's code cannot be loaded (offline before the map was ever opened): the empty frame
 * stays and the rest of the page, the route text included, still works.
 */
class MapFailed extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** `StallMap`, loaded on first use; an empty frame of the same size holds its place meanwhile, or if it cannot load. */
export function LazyStallMap(props: StallMapProps) {
  const frame = <div className={`w-full rounded-2xl bg-band ${props.picker ? 'aspect-[4/3]' : 'aspect-square'}`} />;
  return (
    <MapFailed fallback={frame}>
      <Suspense fallback={frame}>
        <StallMap {...props} />
      </Suspense>
    </MapFailed>
  );
}
