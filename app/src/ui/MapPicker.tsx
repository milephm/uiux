import type { LatLng } from '../domain/geo';
import { LazyStallMap } from './LazyStallMap';

const LABEL = 'Chạm vào bản đồ để đặt vị trí quán';
const NO_STALLS: never[] = [];
const noop = () => undefined;

/** Six decimals: about 10 cm, more than a phone or a tap can tell. */
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** A map for the back office: tapping it sets the stall's place (the lat/lng fields stay the keyboard way). */
export function MapPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  return (
    <div className="col-span-full flex flex-col gap-1">
      <p className="text-sm text-muted-foreground">{LABEL}</p>
      <LazyStallMap stalls={NO_STALLS} onSelect={noop}
        picker={{ value, label: LABEL, onPick: (p) => { onChange({ lat: round6(p.lat), lng: round6(p.lng) }); } }} />
    </div>
  );
}
