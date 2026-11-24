import { Hono } from 'hono';
import type { Env } from '../env';
import { ensureSeeded } from '../seed';
import { buildSnapshot } from '../snapshot';

export const publicRoutes = new Hono<{ Bindings: Env }>();

publicRoutes.get('/snapshot', async (c) => {
  await ensureSeeded(c.env);
  const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>();
  const etag = `"v${row?.value ?? '0'}"`;
  if (c.req.header('If-None-Match') === etag) return c.body(null, 304, { ETag: etag });
  const snap = await buildSnapshot(c.env.DB);
  return c.json(snap, 200, { ETag: `"v${snap.version}"` });
});
