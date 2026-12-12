import { Hono } from 'hono';
import { audit } from '../audit';
import { requireAdmin } from '../auth';
import type { Env } from '../env';
import { fail } from '../http';
import { PHOTO_ID, photoStoreOf } from '../photoStore';
import type { PhotoKind, PhotoMime } from '../photoStore';

// Uploaded photos. The admin sends one image per request as the raw body (Content-Type: image/*) with
// ?kind=thumb|large&width=&height=. The visitor app reads them from /api/photos/<id>.

export const MAX_BYTES: Record<PhotoKind, number> = { thumb: 60_000, large: 400_000 };
const MAX_SIDE = 4000;
const TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

const WRONG_TYPE = 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.';
const TOO_BIG = 'Ảnh quá lớn. Chọn ảnh nhỏ hơn.';
const EMPTY = 'Chưa có ảnh nào được gửi lên.';
const BAD_PARAMS = 'Thông tin ảnh gửi lên chưa đúng.';
const NO_PHOTO = 'Không tìm thấy ảnh này.';

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** The type the bytes really are, whatever the header says. */
function sniff(b: Uint8Array): PhotoMime | null {
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  return null;
}

function side(v: string | undefined): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > MAX_SIDE) fail(400, 'invalid', BAD_PARAMS);
  return n;
}

export const photoRoutes = new Hono<{ Bindings: Env }>();

photoRoutes.post('/admin/photos', async (c) => {
  const { username } = await requireAdmin(c);
  const kind = c.req.query('kind');
  if (kind !== 'thumb' && kind !== 'large') fail(400, 'invalid', BAD_PARAMS);
  const width = side(c.req.query('width'));
  const height = side(c.req.query('height'));
  const declared = (c.req.header('Content-Type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (!TYPES.includes(declared)) fail(415, 'invalid', WRONG_TYPE);
  const length = Number(c.req.header('Content-Length') ?? 0);
  if (length > MAX_BYTES[kind]) fail(413, 'too_large', TOO_BIG);
  const bytes = await c.req.arrayBuffer();
  if (bytes.byteLength === 0) fail(400, 'invalid', EMPTY);
  if (bytes.byteLength > MAX_BYTES[kind]) fail(413, 'too_large', TOO_BIG);
  const mime = sniff(new Uint8Array(bytes));
  if (!mime) fail(415, 'invalid', WRONG_TYPE);
  const id = await photoStoreOf(c.env).put({ kind, mime, bytes, width, height }, username);
  await audit(c.env.DB, username, 'photo.upload', id, `${kind} ${String(width)}×${String(height)}`).run();
  return c.json({ id, url: `/api/photos/${id}`, kind, width, height }, 201);
});

photoRoutes.get('/photos/:id', async (c) => {
  const id = c.req.param('id');
  const photo = PHOTO_ID.test(id) ? await photoStoreOf(c.env).get(id) : null;
  if (!photo) fail(404, 'not_found', NO_PHOTO);
  // The id is random and the bytes never change, so a copy may be kept for good.
  return c.body(photo.bytes, 200, {
    'Content-Type': photo.mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
});
