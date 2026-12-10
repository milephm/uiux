import { useEffect, useRef, useState } from 'react';
import { readJson, writeJson } from '../state/storage';
import {
  BEZEL, DEFAULT_PREFS, DEVICES, ZOOMS, deviceById, isFramePrefs, isFrameReport, outerSize, scaleFor,
  type FramePrefs, type Zoom,
} from './phoneModels';

const PREFS_KEY = 'streetbite.v1.frame';
const TOOLBAR = 44;
const GAP = 12;
const STAGE_PAD = 16;

const zoomLabel = (z: Zoom) => (z === 'fit' ? 'Fit' : `${z * 100}%`);
const isAdminPath = (path: string) => path === '/admin' || path.startsWith('/admin/');

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

function useClock() {
  const read = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const [time, setTime] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setTime(read()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

/** The app shown on a phone with a bezel, for a laptop or projector. The app itself runs in an iframe, so it sees a phone-sized window. */
export default function DeviceFrame() {
  const [prefs, setPrefs] = useState<FramePrefs>(() => readJson(PREFS_KEY, DEFAULT_PREFS, isFramePrefs));
  const win = useWindowSize();
  const time = useClock();
  const frame = useRef<HTMLIFrameElement>(null);
  const path = useRef('/');
  const [look, setLook] = useState(() => {
    const style = getComputedStyle(document.documentElement);
    return { ground: style.getPropertyValue('--background').trim(), ink: style.getPropertyValue('--foreground').trim() };
  });
  // The page starts where the address says; after that the app inside leads and the address follows it.
  const [start] = useState(() => `${location.pathname}${location.search}${location.hash}`);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow || !isFrameReport(e.data)) return;
      const report = e.data;
      path.current = report.path;
      setLook({ ground: report.ground, ink: report.ink });
      if (isAdminPath(report.path)) location.assign(report.path); // the back office is not a phone screen
      else history.replaceState(null, '', report.path);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // The app keeps its first content clear of the status bar, the way a phone's safe area does.
  const setSafeTop = () => {
    frame.current?.contentDocument?.documentElement.style.setProperty('--safe-top', `${deviceById(prefs.device).status}px`);
  };
  useEffect(setSafeTop, [prefs.device]);

  const choose = (next: FramePrefs) => {
    setPrefs(next);
    writeJson(PREFS_KEY, next);
  };

  const device = deviceById(prefs.device);
  const outer = outerSize(device);
  const room = {
    width: win.width - 2 * STAGE_PAD,
    height: win.height - 2 * STAGE_PAD - TOOLBAR - GAP,
  };
  const scale = scaleFor(device, prefs.zoom, room);
  const fullScreen = () => {
    const here = path.current;
    const hash = here.indexOf('#');
    const [base, tail] = hash === -1 ? [here, ''] : [here.slice(0, hash), here.slice(hash)];
    location.assign(`${base}${base.includes('?') ? '&' : '?'}frame=off${tail}`);
  };

  return (
    <div className="flex min-h-dvh flex-col items-center gap-3 overflow-auto bg-band p-4 text-foreground">
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-2" style={{ minHeight: TOOLBAR }}>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium">Phone</span>
          <select
            value={prefs.device}
            onChange={(e) => choose({ ...prefs, device: e.target.value })}
            className="min-h-11 rounded-full border border-input bg-card px-3 text-sm text-card-foreground">
            {DEVICES.map((d) => (
              <option key={d.id} value={d.id}>{d.name} · {d.width}×{d.height}</option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="Size" className="flex items-center gap-1">
          {ZOOMS.map((z) => (
            <button
              key={z}
              type="button"
              aria-pressed={prefs.zoom === z}
              onClick={() => choose({ ...prefs, zoom: z })}
              className="min-h-11 min-w-11 rounded-full border border-input bg-card px-3 text-sm text-card-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background">
              {zoomLabel(z)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={fullScreen}
          className="min-h-11 rounded-full border border-input bg-card px-4 text-sm text-card-foreground">
          Full screen
        </button>
      </div>

      <div className="my-auto shrink-0" style={{ width: outer.width * scale, height: outer.height * scale }}>
        <div
          className="relative bg-black shadow-float ring-2 ring-foreground/25"
          style={{
            width: outer.width,
            height: outer.height,
            borderRadius: device.radius + BEZEL,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}>
          {/* Side buttons */}
          <span aria-hidden className="absolute -left-[3px] top-[120px] h-8 w-[3px] rounded-l bg-foreground/35" />
          <span aria-hidden className="absolute -left-[3px] top-[170px] h-14 w-[3px] rounded-l bg-foreground/35" />
          <span aria-hidden className="absolute -right-[3px] top-[150px] h-20 w-[3px] rounded-r bg-foreground/35" />
          <div
            className="absolute overflow-hidden"
            style={{ inset: BEZEL, borderRadius: device.radius, background: look.ground }}>
            <iframe
              ref={frame}
              title="StreetBite"
              src={start}
              onLoad={setSafeTop}
              className="absolute inset-0 block border-0"
              style={{ width: device.width, height: device.height }}
            />
            {/* The status bar and the camera float over the app, which runs right up to the top edge. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-7 text-[15px] font-semibold transition-colors duration-200"
              style={{ height: device.status, color: look.ink }}>
              <span className="tabular-nums">{time}</span>
              <span className="flex items-center gap-1.5">
                <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
                  <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" />
                  <rect x="10" y="2.5" width="3" height="9.5" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" />
                </svg>
                <svg width="27" height="13" viewBox="0 0 27 13" fill="none" stroke="currentColor">
                  <rect x="0.5" y="0.5" width="22" height="12" rx="3.5" opacity="0.5" />
                  <rect x="2" y="2" width="19" height="9" rx="2" fill="currentColor" stroke="none" />
                  <rect x="24" y="4" width="2" height="5" rx="1" fill="currentColor" stroke="none" opacity="0.5" />
                </svg>
              </span>
            </div>
            {device.camera === 'island'
              ? <span aria-hidden className="pointer-events-none absolute top-[11px] left-1/2 h-[34px] w-[120px] -translate-x-1/2 rounded-full bg-black" />
              : <span aria-hidden className="pointer-events-none absolute top-[10px] left-1/2 size-[14px] -translate-x-1/2 rounded-full bg-black" />}
          </div>
        </div>
      </div>
    </div>
  );
}
