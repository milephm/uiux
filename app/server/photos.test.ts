// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { app } from './app';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin } from './testing';
import type { ApiErrorBody } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;
let admin: string;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  admin = await signInAdmin(env);
});
afterEach(async () => {
  await dispose();
});

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 9]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2]);

interface Opts { cookie?: string | null; type?: string; origin?: string | null; query?: string }
function upload(bytes: Uint8Array, o: Opts = {}): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': o.type ?? 'image/webp' };
  if (o.origin !== null) headers['Origin'] = o.origin ?? 'http://test.local';
  const cookie = o.cookie === undefined ? admin : o.cookie;
  if (cookie) headers['Cookie'] = cookie;
  return Promise.resolve(app.request(`http://test.local/api/admin/photos?${o.query ?? 'kind=thumb&width=240&height=180'}`,
    { method: 'POST', headers, body: bytes }, env));
}
async function message(res: Response): Promise<string> {
  return ((await res.json()) as ApiErrorBody).error.message;
}
async function rows(): Promise<number> {
  return (await env.DB.prepare('SELECT COUNT(*) AS n FROM uploads').first<{ n: number }>())?.n ?? 0;
}

describe('POST /api/admin/photos', () => {
  test('needs an admin session', async () => {
    const res = await upload(WEBP, { cookie: null });
    expect(res.status).toBe(401);
    expect(await rows()).toBe(0);
  });

  test('refuses a request from another origin', async () => {
    expect((await upload(WEBP, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await upload(WEBP, { origin: null })).status).toBe(403);
    expect(await rows()).toBe(0);
  });

  test('stores a photo and serves it back with its type and long cache headers', async () => {
    const res = await upload(WEBP);
    expect(res.status).toBe(201);
    const body = await res.json() as { id: string; url: string; width: number };
    expect(body.url).toBe(`/api/photos/${body.id}`);
    expect(body.width).toBe(240);
    const got = await call(env, 'GET', body.url);
    expect(got.status).toBe(200);
    expect(got.headers.get('Content-Type')).toBe('image/webp');
    expect(got.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(got.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect([...new Uint8Array(await got.arrayBuffer())]).toEqual([...WEBP]);
    const row = await env.DB.prepare('SELECT kind, created_by FROM uploads WHERE id = ?').bind(body.id).first();
    expect(row).toEqual({ kind: 'thumb', created_by: 'hoi' });
  });

  test('accepts JPEG and PNG and serves the type the bytes really are', async () => {
    for (const [bytes, type] of [[JPEG, 'image/jpeg'], [PNG, 'image/png']] as const) {
      const body = await (await upload(bytes, { type })).json() as { url: string };
      expect((await call(env, 'GET', body.url)).headers.get('Content-Type')).toBe(type);
    }
  });

  test('refuses other types, in Vietnamese', async () => {
    const gif = await upload(new Uint8Array([0x47, 0x49, 0x46, 0x38]), { type: 'image/gif' });
    expect(gif.status).toBe(415);
    expect(await message(gif)).toBe('Chỉ nhận ảnh JPEG, PNG hoặc WebP.');
    // A header that says image but bytes that are not.
    const fake = await upload(new TextEncoder().encode('<svg onload=alert(1)>'), { type: 'image/png' });
    expect(fake.status).toBe(415);
    expect(await rows()).toBe(0);
  });

  test('refuses an empty body and a body over the limit of its kind', async () => {
    expect((await upload(new Uint8Array())).status).toBe(400);
    const big = new Uint8Array(60_001);
    big.set(WEBP);
    const res = await upload(big);
    expect(res.status).toBe(413);
    expect(await message(res)).toBe('Ảnh quá lớn. Chọn ảnh nhỏ hơn.');
    expect(await rows()).toBe(0);
    // The same size is fine for a large image.
    expect((await upload(big, { query: 'kind=large&width=800&height=600' })).status).toBe(201);
    expect(await rows()).toBe(1);
  });

  test('refuses a wrong kind or size', async () => {
    for (const query of ['kind=huge&width=1&height=1', 'kind=thumb&width=0&height=5', 'kind=thumb&width=x&height=5', 'kind=thumb']) {
      expect((await upload(WEBP, { query })).status).toBe(400);
    }
  });
});

describe('GET /api/photos/:id', () => {
  test('is public and answers 404 for an unknown or malformed id', async () => {
    expect((await call(env, 'GET', `/api/photos/${'a'.repeat(32)}`)).status).toBe(404);
    expect((await call(env, 'GET', '/api/photos/..%2Fx')).status).toBe(404);
  });
});

describe('uploads and the rest of the data', () => {
  test('a reset keeps uploads, and the snapshot carries no bytes', async () => {
    const { url } = await (await upload(WEBP)).json() as { url: string };
    const reset = await call(env, 'POST', '/api/admin/reset', { cookie: admin, body: { confirm: 'RESET' } });
    expect(reset.status).toBe(200);
    expect((await call(env, 'GET', url)).status).toBe(200);
    const snap = await (await call(env, 'GET', '/api/snapshot')).text();
    expect(snap).not.toContain('uploads');
  });

  test('a stall can be saved with uploaded photo addresses', async () => {
    const thumb = await (await upload(WEBP)).json() as { url: string };
    const large = await (await upload(WEBP, { query: 'kind=large&width=800&height=600' })).json() as { url: string };
    const overview = await (await call(env, 'GET', '/api/admin/overview', { cookie: admin })).json() as { stalls: { id: string; updatedAt: string; hasPin: boolean }[] };
    const { updatedAt, hasPin: _h, ...stall } = overview.stalls[0]!;
    const res = await call(env, 'PUT', `/api/admin/stalls/${stall.id}`, {
      cookie: admin,
      body: { stall: { ...stall, photo: { src: large.url, thumb: thumb.url, width: 800, source: 'Hội tải lên', fetchedOn: '2026-11-28' } }, expectedUpdatedAt: updatedAt },
    });
    expect(res.status).toBe(200);
  });
});
