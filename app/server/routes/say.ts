import { Hono } from 'hono';
import type { Env } from '../env';
import { fail } from '../http';
import { clientKey, hitLimit } from '../rateLimit';

export const MAX_SAY = 100;
const CALLS_PER_10_MIN = 60;
const WINDOW_SEC = 600;
const YEAR_SEC = 31_536_000;
const GOOGLE = 'https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=';
// Letters (any script, with accents), digits, spaces and the few marks a dish name or a polite phrase uses.
// No colons, dots or "@" (a slash becomes a space), so a web address cannot get through.
const ALLOWED = /^[\p{L}\p{M}\p{N} ,'!?()&×-]+$/u;

/** The text to speak, or an error message when it is not acceptable. */
export function sayText(raw: string | undefined): { text: string } | { error: string } {
  // "Anh/chị" is read as two words; a slash alone cannot make a web address (dots, colons and "http" still fail below).
  const text = (raw ?? '').normalize('NFC').replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length === 0) return { error: 'Say what to read aloud.' };
  if (text.length > MAX_SAY) return { error: `The text must be at most ${String(MAX_SAY)} characters.` };
  if (!ALLOWED.test(text) || /www|http/i.test(text)) return { error: 'The text has characters that cannot be read aloud.' };
  return { text };
}

export const sayRoutes = new Hono<{ Bindings: Env }>();

sayRoutes.get('/say', async (c) => {
  const parsed = sayText(c.req.query('q'));
  if ('error' in parsed) fail(400, 'invalid', parsed.error);
  const { text } = parsed;

  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const cacheKey = new Request(`${new URL(c.req.url).origin}/api/say?q=${encodeURIComponent(text)}`);
  const hit = await cache?.match(cacheKey);
  if (hit) return hit;

  // Only a phrase we have not kept counts against the caller: that is the one that reaches Google.
  const key = 'say:' + (await clientKey(c.req.raw));
  if (!(await hitLimit(c.env.DB, key, CALLS_PER_10_MIN, WINDOW_SEC, Date.now()))) {
    fail(429, 'rate_limited', 'Too many requests. Try again in a few minutes.');
  }

  let upstream: Response | undefined;
  try {
    upstream = await fetch(GOOGLE + encodeURIComponent(text), { headers: { 'User-Agent': 'Mozilla/5.0' } });
  } catch {
    upstream = undefined;
  }
  if (!upstream?.ok || !(upstream.headers.get('Content-Type') ?? '').startsWith('audio/')) {
    fail(502, 'upstream', 'The voice service did not answer.');
  }
  const audio = await upstream.arrayBuffer();
  const res = new Response(audio, {
    status: 200,
    headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': `public, max-age=${String(YEAR_SEC)}, immutable` },
  });
  if (cache) {
    const kept = cache.put(cacheKey, res.clone());
    try { c.executionCtx.waitUntil(kept); } catch { await kept; }
  }
  return res;
});
