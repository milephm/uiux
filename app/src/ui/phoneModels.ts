/** Phone models the prototype can be shown in on a wide screen. Sizes are CSS pixels of the screen. */
export interface Device {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Corner radius of the screen. */
  radius: number;
  /** The camera cut-out: a pill (island) or a small dot (punch). */
  camera: 'island' | 'punch';
  /** Height of the status bar above the app. */
  status: number;
}

export const DEVICES: readonly Device[] = [
  { id: 'iphone-15', name: 'iPhone 15', width: 393, height: 852, radius: 47, camera: 'island', status: 48 },
  { id: 'iphone-15-pro-max', name: 'iPhone 15 Pro Max', width: 430, height: 932, radius: 55, camera: 'island', status: 48 },
  { id: 'pixel-8', name: 'Pixel 8', width: 412, height: 915, radius: 36, camera: 'punch', status: 36 },
  { id: 'galaxy-s24', name: 'Galaxy S24', width: 360, height: 780, radius: 36, camera: 'punch', status: 36 },
  { id: 'small-android', name: 'Small phone', width: 360, height: 640, radius: 28, camera: 'punch', status: 32 },
];

export const DEFAULT_DEVICE = DEVICES[0]!;

/** Thickness of the bezel around the screen. */
export const BEZEL = 12;

export type Zoom = 'fit' | 1 | 0.75 | 0.5;
export const ZOOMS: readonly Zoom[] = ['fit', 1, 0.75, 0.5];

export interface FramePrefs {
  device: string;
  zoom: Zoom;
}
export const DEFAULT_PREFS: FramePrefs = { device: DEFAULT_DEVICE.id, zoom: 'fit' };

export function isFramePrefs(v: unknown): v is FramePrefs {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Partial<FramePrefs>;
  return DEVICES.some((d) => d.id === p.device) && ZOOMS.includes(p.zoom as Zoom);
}

export const deviceById = (id: string): Device => DEVICES.find((d) => d.id === id) ?? DEFAULT_DEVICE;

/** The device with its bezel: what the frame occupies at full size. */
export const outerSize = (d: Device) => ({ width: d.width + 2 * BEZEL, height: d.height + 2 * BEZEL });

/** The scale to draw the device at: a fixed zoom, or the largest (never above 100%) that fits `room`. */
export function scaleFor(d: Device, zoom: Zoom, room: { width: number; height: number }): number {
  if (zoom !== 'fit') return zoom;
  const { width, height } = outerSize(d);
  return Math.max(0.2, Math.min(1, room.width / width, room.height / height));
}

/** Only a wide window shows the phone; the back office and any embedded copy stay as they are. */
export const MIN_FRAME_WIDTH = 700;

export function shouldFrame(page: { inIframe: boolean; width: number; pathname: string; search: string }): boolean {
  if (page.inIframe || page.width < MIN_FRAME_WIDTH) return false;
  if (page.pathname === '/admin' || page.pathname.startsWith('/admin/')) return false;
  return new URLSearchParams(page.search).get('frame') !== 'off';
}

/** What the app inside the frame tells the frame around it, so the status bar and the address stay in step. */
export const FRAME_MESSAGE = 'streetbite:frame';
export interface FrameReport {
  type: typeof FRAME_MESSAGE;
  path: string;
  ground: string;
  ink: string;
}

export function isFrameReport(v: unknown): v is FrameReport {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Partial<FrameReport>;
  return r.type === FRAME_MESSAGE && typeof r.path === 'string' && r.path.startsWith('/') && !r.path.startsWith('//')
    && typeof r.ground === 'string' && typeof r.ink === 'string';
}

const COLOUR = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)/;

function parseColour(css: string): { r: number; g: number; b: number; a: number } | null {
  const m = COLOUR.exec(css);
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: alpha };
}

/** Black or white, whichever reads better on `ground`. */
export function inkFor(ground: string): string {
  const c = parseColour(ground);
  if (!c) return 'black';
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255 > 0.55 ? 'black' : 'white';
}

/** The colour at the very top of the screen: what a phone's status bar sits on. */
function topColour(): string {
  const safeTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) || 0;
  let el: Element | null = document.elementFromPoint(window.innerWidth / 2, safeTop + 2);
  while (el) {
    const colour = getComputedStyle(el).backgroundColor;
    const c = parseColour(colour);
    if (c && c.a > 0.9) return colour;
    el = el.parentElement;
  }
  return getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
}

/** Called by the app when it runs inside the frame; does nothing elsewhere. */
export function reportToFrame(path: string): void {
  if (window.parent === window) return;
  document.documentElement.dataset.framed = 'true';
  const ground = topColour();
  document.documentElement.style.backgroundColor = ground; // the strip under the status bar
  const report: FrameReport = { type: FRAME_MESSAGE, path, ground, ink: inkFor(ground) };
  window.parent.postMessage(report, window.location.origin);
}
