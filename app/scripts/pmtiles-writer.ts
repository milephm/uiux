// A small PMTiles v3 writer (the `pmtiles` npm package only reads archives).
// Spec: https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md
//
// Pure functions, no Node imports, so the app's tests can run them too. Erasable TypeScript only
// (Node runs the build script as is). The tiles are stored as given (already compressed, if they are);
// the directories and the metadata are compressed with `compress` when one is passed, else stored plain.

export const HEADER_BYTES = 127
/** Clients fetch the first 16 KiB in one request; the header and the root directory must fit in it. */
const ROOT_BUDGET = 16384 - HEADER_BYTES

// The numbers match `Compression` and `TileType` in the `pmtiles` package.
export const COMPRESSION_NONE = 1
export const COMPRESSION_GZIP = 2
export const TILE_TYPE_MVT = 1

export interface TileInput {
  z: number
  x: number
  y: number
  /** The tile as stored (for example gzipped MVT). */
  data: Uint8Array
}

export interface ArchiveOptions {
  tileType: number
  tileCompression: number
  /** Compresses directories and metadata; the archive then says `internalCompression` (default gzip). Default: stored plain. */
  compress?: (bytes: Uint8Array) => Uint8Array
  internalCompression?: number
  metadata: unknown
  /** Degrees. */
  bounds: { minLon: number; minLat: number; maxLon: number; maxLat: number }
  center?: { lon: number; lat: number; zoom: number }
}

export interface Entry { tileId: number; offset: number; length: number; runLength: number }

/** The Hilbert curve id of a tile, as in the spec. */
export function zxyToTileId(z: number, x: number, y: number): number {
  if (z > 26) throw new Error('Tile zoom exceeds 2^26')
  const n = 2 ** z
  if (x < 0 || y < 0 || x >= n || y >= n) throw new Error('Tile x or y outside the zoom level')
  let acc = 0
  for (let t = 0; t < z; t++) acc += 4 ** t
  let tx = x
  let ty = y
  let d = 0
  for (let s = n / 2; s > 0; s /= 2) {
    const rx = (tx & s) > 0 ? 1 : 0
    const ry = (ty & s) > 0 ? 1 : 0
    d += s * s * ((3 * rx) ^ ry)
    if (ry === 0) {
      if (rx === 1) { tx = s - 1 - tx; ty = s - 1 - ty }
      const t = tx
      tx = ty
      ty = t
    }
  }
  return acc + d
}

export function writeVarint(out: number[], value: number): void {
  let v = value
  while (v >= 0x80) {
    out.push((v % 0x80) | 0x80)
    v = Math.floor(v / 0x80)
  }
  out.push(v)
}

/** A directory as the spec lays it out: count, delta-coded ids, run lengths, lengths, offsets (0 = right after the previous entry). */
export function serializeDirectory(entries: Entry[]): Uint8Array {
  const out: number[] = []
  writeVarint(out, entries.length)
  let last = 0
  for (const e of entries) { writeVarint(out, e.tileId - last); last = e.tileId }
  for (const e of entries) writeVarint(out, e.runLength)
  for (const e of entries) writeVarint(out, e.length)
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!
    const prev = entries[i - 1]
    writeVarint(out, prev && e.offset === prev.offset + prev.length ? 0 : e.offset + 1)
  }
  return Uint8Array.from(out)
}

function u64(view: DataView, at: number, value: number): void { view.setBigUint64(at, BigInt(value), true) }

interface HeaderFields {
  rootLength: number; metaOffset: number; metaLength: number; leafOffset: number; leafLength: number
  dataOffset: number; dataLength: number; addressed: number; entries: number; contents: number
  internalCompression: number; tileCompression: number; tileType: number; minZoom: number; maxZoom: number
  bounds: ArchiveOptions['bounds']; center: { lon: number; lat: number; zoom: number }
}

function serializeHeader(h: HeaderFields): Uint8Array {
  const buf = new Uint8Array(HEADER_BYTES)
  const v = new DataView(buf.buffer)
  buf.set(new TextEncoder().encode('PMTiles'), 0)
  v.setUint8(7, 3)
  u64(v, 8, HEADER_BYTES) // the root directory follows the header
  u64(v, 16, h.rootLength)
  u64(v, 24, h.metaOffset)
  u64(v, 32, h.metaLength)
  u64(v, 40, h.leafOffset)
  u64(v, 48, h.leafLength)
  u64(v, 56, h.dataOffset)
  u64(v, 64, h.dataLength)
  u64(v, 72, h.addressed)
  u64(v, 80, h.entries)
  u64(v, 88, h.contents)
  v.setUint8(96, 1) // clustered: tile data is in tile id order
  v.setUint8(97, h.internalCompression)
  v.setUint8(98, h.tileCompression)
  v.setUint8(99, h.tileType)
  v.setUint8(100, h.minZoom)
  v.setUint8(101, h.maxZoom)
  v.setInt32(102, Math.round(h.bounds.minLon * 1e7), true)
  v.setInt32(106, Math.round(h.bounds.minLat * 1e7), true)
  v.setInt32(110, Math.round(h.bounds.maxLon * 1e7), true)
  v.setInt32(114, Math.round(h.bounds.maxLat * 1e7), true)
  v.setUint8(118, h.center.zoom)
  v.setInt32(119, Math.round(h.center.lon * 1e7), true)
  v.setInt32(123, Math.round(h.center.lat * 1e7), true)
  return buf
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

/** Splits the entries into a root directory and leaf directories when the root alone would not fit in the first 16 KiB. */
function buildDirectories(entries: Entry[], pack: (b: Uint8Array) => Uint8Array): { root: Uint8Array; leaves: Uint8Array } {
  const whole = pack(serializeDirectory(entries))
  if (whole.length <= ROOT_BUDGET) return { root: whole, leaves: new Uint8Array(0) }
  for (let leafSize = Math.max(64, Math.ceil(entries.length / 2000)); ; leafSize *= 2) {
    const rootEntries: Entry[] = []
    const leafParts: Uint8Array[] = []
    let leafBytes = 0
    for (let i = 0; i < entries.length; i += leafSize) {
      const chunk = pack(serializeDirectory(entries.slice(i, i + leafSize)))
      // runLength 0 marks an entry that points to a leaf directory.
      rootEntries.push({ tileId: entries[i]!.tileId, offset: leafBytes, length: chunk.length, runLength: 0 })
      leafParts.push(chunk)
      leafBytes += chunk.length
    }
    const root = pack(serializeDirectory(rootEntries))
    if (root.length <= ROOT_BUDGET) return { root, leaves: concat(leafParts) }
  }
}

/** A cheap key for the bytes of a tile: length plus a 53-bit hash (the build checks every tile after writing). */
function contentKey(data: Uint8Array): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (const byte of data) {
    h1 = Math.imul(h1 ^ byte, 2654435761)
    h2 = Math.imul(h2 ^ byte, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return `${String(data.length)}:${String(4294967296 * (2097151 & h2) + (h1 >>> 0))}`
}

/** Builds a whole PMTiles v3 archive from tiles. Identical tiles are stored once. */
export function buildArchive(tiles: TileInput[], opts: ArchiveOptions): Uint8Array {
  if (tiles.length === 0) throw new Error('An archive needs at least one tile')
  const pack = opts.compress ?? ((b: Uint8Array) => b)
  const internalCompression = opts.compress ? (opts.internalCompression ?? COMPRESSION_GZIP) : COMPRESSION_NONE
  const sorted = tiles.map((t) => ({ ...t, tileId: zxyToTileId(t.z, t.x, t.y) })).sort((a, b) => a.tileId - b.tileId)

  const seen = new Map<string, { offset: number; length: number }>()
  const chunks: Uint8Array[] = []
  const entries: Entry[] = []
  let dataLength = 0
  let contents = 0
  for (const t of sorted) {
    const key = contentKey(t.data)
    let at = seen.get(key)
    if (!at) {
      at = { offset: dataLength, length: t.data.length }
      seen.set(key, at)
      chunks.push(t.data)
      dataLength += t.data.length
      contents++
    }
    const prev = entries[entries.length - 1]
    // Consecutive ids that share one tile are one entry with a run length.
    if (prev && prev.offset === at.offset && prev.length === at.length && prev.tileId + prev.runLength === t.tileId) prev.runLength++
    else entries.push({ tileId: t.tileId, offset: at.offset, length: at.length, runLength: 1 })
  }

  const { root, leaves } = buildDirectories(entries, pack)
  const meta = pack(new TextEncoder().encode(JSON.stringify(opts.metadata)))
  const metaOffset = HEADER_BYTES + root.length
  const leafOffset = metaOffset + meta.length
  const dataOffset = leafOffset + leaves.length
  const zooms = sorted.map((t) => t.z)
  const b = opts.bounds
  const header = serializeHeader({
    rootLength: root.length, metaOffset, metaLength: meta.length, leafOffset, leafLength: leaves.length,
    dataOffset, dataLength, addressed: sorted.length, entries: entries.length, contents,
    internalCompression, tileCompression: opts.tileCompression, tileType: opts.tileType,
    minZoom: Math.min(...zooms), maxZoom: Math.max(...zooms), bounds: b,
    center: opts.center ?? { lon: (b.minLon + b.maxLon) / 2, lat: (b.minLat + b.maxLat) / 2, zoom: Math.min(...zooms) },
  })
  return concat([header, root, meta, leaves, ...chunks])
}
