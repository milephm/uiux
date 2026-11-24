// Stand-in for the Leaflet map in screen tests (jsdom cannot draw Leaflet). Use with `vi.mock('…/ui/StallMap')`.
// The pins carry the same labels as the real ones, from `useStallPins`.
import type { StallMapProps } from '../StallMap';
import { useStallPins } from '../stallPins';

export default function StallMap({ stalls, selectedId, onSelect, route, routeStartLabel, picker }: StallMapProps) {
  const pins = useStallPins(stalls);
  return (
    <div data-testid="map">
      <p>route points: {route?.length ?? 0}</p>
      {route && routeStartLabel && <p>route starts: {routeStartLabel}</p>}
      {pins.map((p) => (
        <button key={p.stall.id} type="button" aria-label={p.label} aria-pressed={p.stall.id === selectedId}
          onClick={() => { onSelect(p.stall.id); }}>
          {p.stall.number}
        </button>
      ))}
      {picker && (
        <>
          <p>picked: {picker.value ? `${String(picker.value.lat)}, ${String(picker.value.lng)}` : 'none'}</p>
          <button type="button" onClick={() => { picker.onPick({ lat: 21.0333, lng: 105.8512 }); }}>{picker.label}</button>
        </>
      )}
    </div>
  );
}
