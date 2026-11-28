// Where uploaded photos live. Today it is the D1 table `uploads` (R2 is not enabled on the account).
// When R2 is available, write an R2 implementation of `PhotoStore` and pick it in `photoStoreOf`;
// the routes and the client do not change, because photos are always addressed as /api/photos/<id>.

export type PhotoKind = 'thumb' | 'large';
export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface StoredPhoto {
  kind: PhotoKind;
  mime: PhotoMime;
  bytes: ArrayBuffer;
  width: number;
  height: number;
}

export interface PhotoStore {
  /** Saves a photo and returns its new id. */
  put(photo: StoredPhoto, createdBy: string): Promise<string>;
  /** The photo, or null when there is none with this id. */
  get(id: string): Promise<StoredPhoto | null>;
}

export const PHOTO_ID = /^[a-f0-9]{32}$/;

interface Row { kind: PhotoKind; mime: PhotoMime; bytes: ArrayBuffer | number[]; width: number; height: number }

export function d1PhotoStore(db: D1Database): PhotoStore {
  return {
    async put(p, createdBy) {
      const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
      await db
        .prepare('INSERT INTO uploads (id, kind, mime, bytes, width, height, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, p.kind, p.mime, p.bytes, p.width, p.height, new Date().toISOString(), createdBy)
        .run();
      return id;
    },
    async get(id) {
      const row = await db.prepare('SELECT kind, mime, bytes, width, height FROM uploads WHERE id = ?').bind(id).first<Row>();
      if (!row) return null;
      const bytes = Array.isArray(row.bytes) ? new Uint8Array(row.bytes).buffer : row.bytes;
      return { kind: row.kind, mime: row.mime, bytes, width: row.width, height: row.height };
    },
  };
}

export const photoStoreOf = (env: { DB: D1Database }): PhotoStore => d1PhotoStore(env.DB);
