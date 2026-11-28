import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { leafletLayer } from 'protomaps-leaflet';
import type { LatLng } from '../domain/geo';
import type { Stall } from '../domain/types';
import { useT } from '../i18n';
import { mapArchive, resetMapArchive } from '../map/archive';
import { mapFlavor, tileTouchesBox } from '../map/tiles';
import type { GeoBox } from '../map/tiles';
import { useSettings } from '../state/stores';
import { useResolvedDark } from '../state/useAppearance';
import { useStallPins } from './stallPins';
import { STATUS_LOOK } from './statusLook';
import './StallMap.css';

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '<a href="https://protomaps.com">Protomaps</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** OpenStreetMap's raster tiles, only where `box` (the area of our own map) does not reach: a tile that overlaps the box is left to the vector layer. */
function rasterOutside(box: GeoBox | null): L.TileLayer {
  const layer = L.tileLayer(TILES, { crossOrigin: 'anonymous', attribution: ATTRIBUTION, maxZoom: 19 }) as L.TileLayer & { _isValidTile: (c: L.Coords) => boolean };
  if (box) {
    const valid = layer._isValidTile.bind(layer);
    layer._isValidTile = (c) => valid(c) && !tileTouchesBox(c.z, c.x, c.y, box);
  }
  return layer;
}
/** The north end of Hoàn Kiếm Lake: where the map looks when it has nothing to show. */
const DEFAULT_CENTER: L.LatLngTuple = [21.0318, 105.8523];
const PIN_SIZE = 44;

export interface StallMapProps {
  stalls: Stall[];
  selectedId?: string | undefined;
  onSelect: (stallId: string) => void;
  /** A walking route to draw, as [lat, lng] pairs. */
  route?: [number, number][] | undefined;
  /** What the route's first point is, said beside it: "You are here", "Start: Hoàn Kiếm Lake". */
  routeStartLabel?: string | undefined;
  /** Picking a place (the back office): a tap on the map calls `onPick`; `label` names the map. */
  picker?: { value: LatLng | null; onPick: (p: LatLng) => void; label: string } | undefined;
}

/** A Leaflet map on OpenStreetMap tiles with a pin per stall; each pin is a real button. */
export default function StallMap({ stalls, selectedId, onSelect, route, routeStartLabel, picker }: StallMapProps) {
  const tr = useT();
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const pins = useStallPins(stalls);
  // Where the map first looks when there is no stall to show: the place being edited, else the lake.
  const [start] = useState<L.LatLngTuple>(() => (picker?.value ? [picker.value.lat, picker.value.lng] : DEFAULT_CENTER));
  const onPick = useRef(picker?.onPick);
  useEffect(() => { onPick.current = picker?.onPick; });

  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, { center: start, zoom: 17 });
    m.on('click', (e: L.LeafletMouseEvent) => { onPick.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }); });
    setMap(m);
    return () => { m.remove(); setMap(null); };
  }, [start]);

  // Our own vector map of Hà Nội (saved on the phone, or streamed from our server); OpenStreetMap's raster tiles outside it.
  // Without our map (offline and not saved, or no file) the raster tiles cover everything, as before.
  const flavor = mapFlavor(useResolvedDark(), useSettings((s) => s.sunMode));
  useEffect(() => {
    if (!map) return;
    let gone = false;
    const layers: L.Layer[] = [];
    const archive = mapArchive();
    archive.getHeader().then((h) => {
      if (gone) return;
      const box = { minLon: h.minLon, minLat: h.minLat, maxLon: h.maxLon, maxLat: h.maxLat };
      layers.push(
        rasterOutside(box).addTo(map),
        leafletLayer({
          url: archive, flavor, attribution: ATTRIBUTION, maxDataZoom: h.maxZoom, maxZoom: 19,
          bounds: [[box.minLat, box.minLon], [box.maxLat, box.maxLon]],
        }).addTo(map),
      );
    }, () => {
      // Offline and not saved, or the file is missing: read the header again next time.
      resetMapArchive();
      if (!gone) layers.push(rasterOutside(null).addTo(map));
    });
    return () => { gone = true; for (const layer of layers) layer.remove(); };
  }, [map, flavor]);

  // The stalls' places, as a value that changes only when a stall or its place does (callers pass new arrays freely).
  const geoKey = stalls.map((s) => `${s.id}@${String(s.geo.lat)},${String(s.geo.lng)}`).join('|');
  const places = useMemo(() => (geoKey === '' ? [] : geoKey.split('|').map((part) => {
    const [id = '', at = ''] = part.split('@');
    const [lat = 0, lng = 0] = at.split(',').map(Number);
    return { id, lat, lng };
  })), [geoKey]);
  // One holder element per stall: Leaflet puts it in the marker, React renders the pin button into it.
  const holders = useMemo(() => new Map(places.map((p) => [p.id, document.createElement('div')])), [places]);

  useEffect(() => {
    if (!map) return;
    const markers = places.map((p) => L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: 'stall-map__marker', html: holders.get(p.id), iconSize: [PIN_SIZE, PIN_SIZE] }),
      interactive: false, keyboard: false,
    }).addTo(map));
    return () => { for (const mk of markers) mk.remove(); };
  }, [map, places, holders]);

  useEffect(() => {
    if (!map || !route || route.length < 2) return;
    const drawn: L.Layer[] = [L.polyline(route, { className: 'stall-map__route', interactive: false }).addTo(map)];
    // The routing server ends the line on the street; a dashed line takes it to the stall's door.
    const end = route[route.length - 1]!;
    const stall = places.length === 1 ? places[0] : undefined;
    if (stall) drawn.push(L.polyline([end, [stall.lat, stall.lng]], { className: 'stall-map__route stall-map__route--door', interactive: false }).addTo(map));
    // Where the route starts, so the line does not seem to begin nowhere.
    const start = L.marker(route[0]!, {
      icon: L.divIcon({ className: 'stall-map__start', html: '', iconSize: [18, 18] }), interactive: false, keyboard: false,
    }).addTo(map);
    if (routeStartLabel) start.bindTooltip(routeStartLabel, { permanent: true, direction: 'top', offset: [0, -10], className: 'stall-map__start-label' });
    drawn.push(start);
    return () => {
      // Leaflet fades a removed tooltip out over 200 ms; drop its element now so a redrawn route never shows two labels.
      start.getTooltip()?.getElement()?.remove();
      for (const layer of drawn) layer.remove();
    };
  }, [map, route, places, routeStartLabel]);

  const pickedLat = picker?.value?.lat;
  const pickedLng = picker?.value?.lng;
  useEffect(() => {
    if (!map || pickedLat === undefined || pickedLng === undefined) return;
    const icon = L.divIcon({ className: 'stall-map__picked', html: '', iconSize: [24, 24] });
    const marker = L.marker([pickedLat, pickedLng], { icon, interactive: false, keyboard: false }).addTo(map);
    return () => { marker.remove(); };
  }, [map, pickedLat, pickedLng]);

  // Show every stall and the route; refit only when those change, so a visitor's pan and zoom stay.
  useEffect(() => {
    if (!map) return;
    const points: L.LatLngTuple[] = [...places.map((p): L.LatLngTuple => [p.lat, p.lng]), ...(route ?? [])];
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [PIN_SIZE, PIN_SIZE], maxZoom: 18 });
    else if (points.length === 1) map.setView(points[0]!, 17);
  }, [map, places, route]);

  return (
    <>
      <div ref={box} className={`stall-map${picker ? ' stall-map--picker' : ''}${flavor === 'dark' ? ' stall-map--dark' : ''}`} role="region"
        aria-label={picker?.label ?? tr('map.label')} />
      {pins.map(({ stall, state, label }) => {
        const el = holders.get(stall.id);
        if (!el) return null;
        const { Icon, filled } = STATUS_LOOK[state];
        const on = stall.id === selectedId;
        return createPortal(
          <button type="button" aria-label={label} title={label} aria-pressed={on}
            className={`stall-map__pin${state === 'open' ? ' stall-map__pin--open' : ''}${on ? ' stall-map__pin--on' : ''}`}
            onClick={() => { onSelect(stall.id); }}>
            <span aria-hidden="true">{stall.number}</span>
            <Icon size={14} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />
          </button>,
          el,
          stall.id,
        );
      })}
    </>
  );
}
