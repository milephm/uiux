import { FetchSource, PMTiles } from 'pmtiles';
import type { RangeResponse, Source } from 'pmtiles';
import { getSavedMap, MAP_URL } from '../state/offlineMap';

/** Reads byte ranges from a Blob, as a PMTiles `Source`. */
export class BlobSource implements Source {
  blob: Blob;
  key: string;
  constructor(blob: Blob, key: string) {
    this.blob = blob;
    this.key = key;
  }
  getKey(): string { return this.key; }
  async getBytes(offset: number, length: number): Promise<RangeResponse> {
    return { data: await this.blob.slice(offset, offset + length).arrayBuffer() };
  }
}

/**
 * The map file wherever it is: the copy saved on the phone when there is one (no network needed),
 * else the server, one HTTP range request at a time.
 */
export class SavedFirstSource implements Source {
  private remote: Source;
  constructor(url: string, remote: Source = new FetchSource(url)) {
    this.key = url;
    this.remote = remote;
  }
  private key: string;
  getKey(): string { return this.key; }
  async getBytes(offset: number, length: number, signal?: AbortSignal, etag?: string): Promise<RangeResponse> {
    const saved = await getSavedMap();
    if (saved) return new BlobSource(saved, this.key).getBytes(offset, length);
    return this.remote.getBytes(offset, length, signal, etag);
  }
}

let archive: PMTiles | null = null;

/** One archive reader for the whole app, so directories are read once. */
export function mapArchive(): PMTiles {
  archive ??= new PMTiles(new SavedFirstSource(MAP_URL));
  return archive;
}

/** After the saved copy is added or removed: read the header again from wherever the file now is. */
export function resetMapArchive(): void { archive = null; }
