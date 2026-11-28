import { PMTiles, SharedPromiseCache, TileType, zxyToTileId as readerTileId } from 'pmtiles';
import type { Source } from 'pmtiles';
import { describe, expect, test } from 'vitest';
import { buildArchive, COMPRESSION_NONE, serializeDirectory, TILE_TYPE_MVT, zxyToTileId } from '../../scripts/pmtiles-writer.ts';

const bounds = { minLon: 105.76, minLat: 20.97, maxLon: 105.88, maxLat: 21.06 };
const options = { tileType: TILE_TYPE_MVT, tileCompression: COMPRESSION_NONE, metadata: { name: 'Hà Nội' }, bounds };

function sourceOf(bytes: Uint8Array): Source {
  return { getKey: () => 'test', getBytes: (offset, length) => Promise.resolve({ data: bytes.slice(offset, offset + length).buffer }) };
}
const text = (s: string) => new TextEncoder().encode(s);
const read = async (r: PMTiles, z: number, x: number, y: number) => {
  const tile = await r.getZxy(z, x, y);
  return tile ? new TextDecoder().decode(tile.data) : undefined;
};

describe('PMTiles writer', () => {
  test('tile ids are the same as the reader computes', () => {
    for (const [z, x, y] of [[0, 0, 0], [1, 1, 0], [5, 17, 9], [15, 25800, 14100], [15, 0, 32767]] as const) {
      expect(zxyToTileId(z, x, y)).toBe(readerTileId(z, x, y));
    }
    expect(() => zxyToTileId(2, 4, 0)).toThrow();
  });

  test('an archive written here is read back by the pmtiles reader: header, metadata and every tile', async () => {
    const tiles = [
      { z: 0, x: 0, y: 0, data: text('world') },
      { z: 1, x: 1, y: 0, data: text('east') },
      { z: 14, x: 12900, y: 7050, data: text('old quarter') },
      { z: 14, x: 12901, y: 7050, data: text('old quarter') }, // the same bytes: stored once
      { z: 14, x: 12900, y: 7051, data: text('south') },
    ];
    const bytes = buildArchive(tiles, options);
    const reader = new PMTiles(sourceOf(bytes));

    const header = await reader.getHeader();
    expect(header).toMatchObject({ specVersion: 3, tileType: TileType.Mvt, minZoom: 0, maxZoom: 14, numAddressedTiles: 5, numTileContents: 4, clustered: true });
    expect(header.minLon).toBeCloseTo(105.76, 6);
    expect(header.maxLat).toBeCloseTo(21.06, 6);
    expect(header.rootDirectoryOffset).toBe(127);
    expect(await reader.getMetadata()).toEqual({ name: 'Hà Nội' });

    for (const t of tiles) expect(await read(reader, t.z, t.x, t.y)).toBe(new TextDecoder().decode(t.data));
    expect(await read(reader, 14, 12902, 7050)).toBeUndefined(); // not in the archive
    expect(await read(reader, 3, 1, 1)).toBeUndefined();
  });

  test('directories are delta-coded varints: ids, run lengths, lengths, then offsets (0 = follows the previous tile)', () => {
    const dir = serializeDirectory([
      { tileId: 1, offset: 0, length: 5, runLength: 1 },
      { tileId: 4, offset: 5, length: 300, runLength: 2 },
      { tileId: 9, offset: 100, length: 7, runLength: 1 },
    ]);
    expect([...dir]).toEqual([
      3, // entries
      1, 3, 5, // tile id deltas
      1, 2, 1, // run lengths
      5, 0xac, 0x02, 7, // lengths (300 is a two-byte varint)
      1, 0, 101, // offsets: 0 + 1, "follows previous", 100 + 1
    ]);
  });

  test('directories and metadata can be compressed, and the root can split into leaf directories', async () => {
    // 4096 tiles at zoom 6 do not fit in the first 16 KiB as one plain directory.
    const tiles = [];
    for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) tiles.push({ z: 6, x, y, data: text(`${String(x)}/${String(y)}`) });
    const bytes = buildArchive(tiles, options);
    const reader = new PMTiles(sourceOf(bytes));
    const header = await reader.getHeader();
    expect(header.leafDirectoryLength).toBeGreaterThan(0);
    expect(header.rootDirectoryLength).toBeLessThanOrEqual(16384 - 127);
    for (const [x, y] of [[0, 0], [63, 63], [10, 40], [33, 2]] as const) expect(await read(reader, 6, x, y)).toBe(`${String(x)}/${String(y)}`);
  });

  test('stored compressed, directories come back through the reader’s decompress step', async () => {
    // A stand-in "compression" that reverses the bytes, so the test needs no zlib: the reader is told how to undo it.
    const reverse = (b: Uint8Array) => Uint8Array.from(b).reverse();
    const bytes = buildArchive([{ z: 2, x: 1, y: 1, data: text('tile') }], { ...options, compress: reverse, internalCompression: 4 });
    const undo = (buf: ArrayBuffer, compression: number) => Promise.resolve(compression === 4 ? reverse(new Uint8Array(buf)).buffer : buf);
    const reader = new PMTiles(sourceOf(bytes), new SharedPromiseCache(100, true, undo), undo);
    expect(await reader.getMetadata()).toEqual({ name: 'Hà Nội' });
    expect(await read(reader, 2, 1, 1)).toBe('tile');
  });

  test('refuses an empty archive', () => {
    expect(() => buildArchive([], options)).toThrow();
  });
});
