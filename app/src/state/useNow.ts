import { useEffect, useMemo, useState } from 'react';
import { useSettings } from './stores';

const REFRESH_MS = 30_000;

/** The demo time when one is set, otherwise the real time, refreshed every 30 s. */
export function useNow(): Date {
  const demoNow = useSettings((s) => s.demoNow);
  const [real, setReal] = useState(() => new Date());
  useEffect(() => {
    if (demoNow !== null) return undefined;
    setReal(new Date());
    const id = setInterval(() => setReal(new Date()), REFRESH_MS);
    return () => clearInterval(id);
  }, [demoNow]);
  const demo = useMemo(() => (demoNow === null ? null : new Date(demoNow)), [demoNow]);
  return demo ?? real;
}
