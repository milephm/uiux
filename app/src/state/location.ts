import type { LatLng } from '../domain/geo';
import { useSettings } from './stores';

/** The north end of Hoàn Kiếm Lake: the demo's "you are here", a short walk from the Old Quarter stalls. */
export const DEMO_HERE: LatLng = { lat: 21.0318, lng: 105.8523 };

export const LOCATION_TIMEOUT_MS = 8000;

/** Whether "where the visitor is" is the demo point rather than the phone's real place (Settings). */
export const usesDemoLocation = (): boolean => useSettings.getState().demoLocation;

/**
 * Where the visitor is: the demo point when Settings says so (no permission asked), otherwise the phone's place,
 * asked only now; null when refused, unavailable or too slow.
 */
export function currentPosition(): Promise<LatLng | null> {
  if (usesDemoLocation()) return Promise.resolve(DEMO_HERE);
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { resolve({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { resolve(null); },
      { timeout: LOCATION_TIMEOUT_MS },
    );
  });
}
