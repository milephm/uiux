import { Hono } from 'hono';
import { CUSTOM_NOTE_MAX } from '../../src/domain/orderCard';
import type { Env } from '../env';
import { fail } from '../http';
import { clientKey, hitLimit } from '../rateLimit';

const CALLS_PER_10_MIN = 30;
const WINDOW_SEC = 600;
const DAY_SEC = 86_400;
const GOOGLE = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&q=';
// Letters (any script, with accents), digits, spaces and ordinary punctuation. No slashes, colons or "@",
// so a web address or an e-mail cannot get through.
const ALLOWED = /^[\p{L}\p{M}\p{N} ,.'!?()&%+-]+$/u;

/** The note to translate, or an error message when it is not acceptable. */
export function noteText(raw: string | undefined): { text: string } | { error: string } {
  const text = (raw ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (text.length === 0) return { error: 'Say what to translate.' };
  if (text.length > CUSTOM_NOTE_MAX) return { error: `The note must be at most ${String(CUSTOM_NOTE_MAX)} characters.` };
  if (!ALLOWED.test(text) || /www|http/i.test(text)) return { error: 'The note has characters that cannot be translated.' };
  return { text };
}

/** The translated text out of Google's answer `[[["dịch","orig",…],…],…]`, or undefined when it is not that shape. */
export function readGoogle(body: unknown): string | undefined {
  if (!Array.isArray(body) || !Array.isArray(body[0])) return undefined;
  const parts = (body[0] as unknown[]).map((p) => (Array.isArray(p) && typeof p[0] === 'string' ? p[0] : ''));
  const text = parts.join('').trim();
  return text === '' ? undefined : text;
}

export const translateRoutes = new Hono<{ Bindings: Env }>();

/**
 * `GET /api/translate?q=…` → `{ vi }`: a visitor's note for the cook in Vietnamese. Only the note is sent to
 * Google, through this server; each note is fetched once a day at most, then kept in the cache.
 */
translateRoutes.get('/translate', async (c) => {
  const parsed = noteText(c.req.query('q'));
  if ('error' in parsed) fail(400, 'invalid', parsed.error);
  const { text } = parsed;

  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const cacheKey = new Request(`${new URL(c.req.url).origin}/api/translate?q=${encodeURIComponent(text)}`);
  const hit = await cache?.match(cacheKey);
  if (hit) return hit;

  const key = 'tr:' + (await clientKey(c.req.raw));
  if (!(await hitLimit(c.env.DB, key, CALLS_PER_10_MIN, WINDOW_SEC, Date.now()))) {
    fail(429, 'rate_limited', 'Too many requests. Try again in a few minutes.');
  }

  let vi: string | undefined;
  try {
    const upstream = await fetch(GOOGLE + encodeURIComponent(text), { headers: { 'User-Agent': 'Mozilla/5.0' } });
    vi = upstream.ok ? readGoogle(await upstream.json()) : undefined;
  } catch {
    vi = undefined;
  }
  if (vi === undefined) fail(502, 'upstream', 'The translation service did not answer.');
  const res = new Response(JSON.stringify({ vi }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${String(DAY_SEC)}` },
  });
  if (cache) {
    const kept = cache.put(cacheKey, res.clone());
    try { c.executionCtx.waitUntil(kept); } catch { await kept; }
  }
  return res;
});
