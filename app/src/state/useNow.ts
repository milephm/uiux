import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from './catalog';

const REFRESH_MS = 30_000;

/**
 * The server's demo time when one is set, otherwise the device time corrected by the offset to the
 * server's clock, refreshed every 30 s.
 */
export function useNow(): Date {
  const demoNow = useCatalog((s) => s.snapshot?.demoNow ?? null);
  const offset = useCatalog((s) => s.clockOffsetMs);
  const [deviceMs, setDeviceMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setDeviceMs(Date.now()), REFRESH_MS);
    return () => clearInterval(id);
  }, []);
  const real = useMemo(() => new Date(deviceMs + offset), [deviceMs, offset]);
  const demo = useMemo(() => (demoNow === null ? null : new Date(demoNow)), [demoNow]);
  return demo ?? real;
}
