export interface GeoBox { minLon: number; minLat: number; maxLon: number; maxLat: number }

function lonOfX(x: number, z: number): number { return (x / 2 ** z) * 360 - 180; }
function latOfY(y: number, z: number): number {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

/** Whether the web-mercator tile z/x/y overlaps the box. The vector layer and the raster layer outside it use the same test, so every tile is drawn by exactly one of them. */
export function tileTouchesBox(z: number, x: number, y: number, box: GeoBox): boolean {
  const wrapped = ((x % 2 ** z) + 2 ** z) % 2 ** z;
  return lonOfX(wrapped, z) < box.maxLon && lonOfX(wrapped + 1, z) > box.minLon
    && latOfY(y + 1, z) < box.maxLat && latOfY(y, z) > box.minLat;
}

export type MapFlavor = 'light' | 'dark' | 'white';

/** Dark when the app is dark; sun mode takes the plainest, highest-contrast map; otherwise light. */
export function mapFlavor(dark: boolean, sun: boolean): MapFlavor {
  if (sun) return 'white';
  return dark ? 'dark' : 'light';
}
