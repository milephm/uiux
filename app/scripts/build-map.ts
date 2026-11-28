// Builds app/public/map/hanoi.pmtiles: the tiles of a Protomaps daily build inside a bounding box, as a small PMTiles archive.
//
//   node scripts/build-map.ts [--build 20261127] [--max-zoom 15] [--bbox minLon,minLat,maxLon,maxLat] [--out public/map/hanoi.pmtiles]
//
// A one-off run: it reads the public build (https://build.protomaps.com/YYYYMMDD.pmtiles, about 140 GB) with HTTP
// range requests, so only the tiles of the box travel. At most 4 requests run at once, and each is retried with
// backoff. Nothing is downloaded or executed besides the data; the archive is written by `pmtiles-writer.ts`.
// Node runs this file as is: erasable TypeScript and explicit `.ts` imports only.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { Compression, findTile, PMTiles, TileType, zxyToTileId } from 'pmtiles'
import { buildArchive, COMPRESSION_GZIP, TILE_TYPE_MVT, type TileInput } from './pmtiles-writer.ts'

// The 27 demo places lie between 20.993 and 21.042 N, 105.787 and 105.855 E; the box adds about 2 to 3 km all round.
const DEFAULTS = { build: '20261127', maxZoom: 15, bbox: [105.76, 20.97, 105.88, 21.06], out: 'public/map/hanoi.pmtiles' } as const
const CONCURRENCY = 4
const ATTEMPTS = 5

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const build = arg('build') ?? DEFAULTS.build
const maxZoom = Number(arg('max-zoom') ?? DEFAULTS.maxZoom)
const [minLon, minLat, maxLon, maxLat] = (arg('bbox')?.split(',').map(Number) ?? [...DEFAULTS.bbox]) as [number, number, number, number]
const out = arg('out') ?? DEFAULTS.out
const url = `https://build.protomaps.com/${build}.pmtiles`

function lonToX(lon: number, z: number): number { return Math.floor(((lon + 180) / 360) * 2 ** z) }
function latToY(lat: number, z: number): number {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z)
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function withRetry<T>(what: string, run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try { return await run() } catch (error) {
      if (attempt >= ATTEMPTS) throw new Error(`${what} failed after ${String(ATTEMPTS)} tries: ${String(error)}`, { cause: error })
      await sleep(500 * 2 ** attempt)
    }
  }
}

const source = new PMTiles(url)
const header = await withRetry('header', () => source.getHeader())
if (header.tileType !== TileType.Mvt || header.tileCompression !== Compression.Gzip) throw new Error('Expected gzipped vector tiles in the source')
const metadata = (await withRetry('metadata', () => source.getMetadata())) as Record<string, unknown>
const top = Math.min(maxZoom, header.maxZoom)

const wanted: { z: number; x: number; y: number }[] = []
for (let z = 0; z <= top; z++) {
  const x0 = lonToX(minLon, z), x1 = lonToX(maxLon, z), y0 = latToY(maxLat, z), y1 = latToY(minLat, z)
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) wanted.push({ z, x, y })
}
console.log(`${url}: ${String(wanted.length)} tiles to fetch, zoom 0 to ${String(top)}`)

/** The stored bytes of one tile: walk the directories as `PMTiles.getZxy` does, but keep the tile compressed. */
async function rawTile(z: number, x: number, y: number): Promise<Uint8Array | undefined> {
  const id = zxyToTileId(z, x, y)
  let offset = header.rootDirectoryOffset
  let length = header.rootDirectoryLength
  for (let depth = 0; depth <= 3; depth++) {
    const entry = findTile(await source.cache.getDirectory(source.source, offset, length, header), id)
    if (!entry) return undefined
    if (entry.runLength > 0) return new Uint8Array((await source.source.getBytes(header.tileDataOffset + entry.offset, entry.length)).data)
    offset = header.leafDirectoryOffset + entry.offset
    length = entry.length
  }
  throw new Error('Directories nested too deep')
}

const tiles: TileInput[] = []
let next = 0
async function worker(): Promise<void> {
  while (next < wanted.length) {
    const t = wanted[next++]!
    // Raw bytes, still gzipped (`getZxy` would unzip them). A tile the build does not have (open sea, say) is left out.
    const data = await withRetry(`tile ${String(t.z)}/${String(t.x)}/${String(t.y)}`, () => rawTile(t.z, t.x, t.y))
    if (data) tiles.push({ ...t, data })
    if (next % 100 === 0) console.log(`  ${String(next)} / ${String(wanted.length)}`)
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))

const bytesByZoom = new Map<number, number>()
for (const t of tiles) bytesByZoom.set(t.z, (bytesByZoom.get(t.z) ?? 0) + t.data.length)
console.log([...bytesByZoom].sort((a, b) => a[0] - b[0]).map(([z, n]) => `z${String(z)} ${(n / 1048576).toFixed(2)} MiB`).join(', '))

const archive = buildArchive(tiles, {
  tileType: TILE_TYPE_MVT,
  tileCompression: COMPRESSION_GZIP,
  compress: (bytes) => new Uint8Array(gzipSync(bytes)),
  internalCompression: COMPRESSION_GZIP,
  metadata: {
    ...metadata,
    name: 'Hà Nội',
    attribution: '<a href="https://github.com/protomaps/basemaps">Protomaps</a> © <a href="https://openstreetmap.org">OpenStreetMap</a>',
    description: `Tiles of the Protomaps build ${build} inside ${[minLon, minLat, maxLon, maxLat].join(',')}, zoom 0 to ${String(top)}.`,
    source_build: build,
  },
  bounds: { minLon, minLat, maxLon, maxLat },
  center: { lon: 105.8523, lat: 21.0318, zoom: 14 },
})
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, archive)
// The app reads this small file to say how big the map is before anyone saves it, and to check the download.
writeFileSync(out.replace(/\.pmtiles$/, '.json'), `${JSON.stringify({ bytes: archive.length, build, maxZoom: top, bbox: [minLon, minLat, maxLon, maxLat] })}\n`)

// Read the file back with the same reader the app uses: every tile must be there and identical.
const check = new PMTiles({
  getKey: () => out,
  getBytes: (offset, length) => Promise.resolve({ data: archive.slice(offset, offset + length).buffer as ArrayBuffer }),
})
const written = await check.getHeader()
for (const t of tiles) {
  const got = await check.getZxy(t.z, t.x, t.y)
  // `getZxy` unzips the tile, so compare with the unzipped source bytes.
  if (!got || Buffer.compare(Buffer.from(got.data), gunzipSync(t.data)) !== 0) throw new Error(`Tile ${String(t.z)}/${String(t.x)}/${String(t.y)} did not read back`)
}
console.log(`${out}: ${String(tiles.length)} tiles, zoom ${String(written.minZoom)} to ${String(written.maxZoom)}, ${(archive.length / 1048576).toFixed(2)} MiB (${String(archive.length)} bytes), verified`)
