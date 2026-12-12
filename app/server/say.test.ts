// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Env } from './env';
import { call, makeTestEnv } from './testing';

let env: Env;
let dispose: () => Promise<void>;
let store: Map<string, Response>;
const fetchMock = vi.fn<typeof fetch>();

const mp3 = () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
const q = (text: string) => `/api/say?q=${encodeURIComponent(text)}`;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  fetchMock.mockReset();
  fetchMock.mockImplementation(() => Promise.resolve(mp3()));
  vi.stubGlobal('fetch', fetchMock);
  store = new Map();
  vi.stubGlobal('caches', {
    default: {
      match: (req: Request) => Promise.resolve(store.get(req.url)?.clone()),
      put: (req: Request, res: Response) => { store.set(req.url, res); return Promise.resolve(); },
    },
  });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await dispose();
});

test('a dish name is fetched from Google once, sent as long-lived audio and kept in the cache', async () => {
  const res = await call(env, 'GET', q('bún nem chả'));
  expect(res.status).toBe(200);
  expect(res.headers.get('Content-Type')).toBe('audio/mpeg');
  expect(res.headers.get('Cache-Control')).toContain('max-age=31536000');
  expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const url = new URL(String(fetchMock.mock.calls[0][0]));
  expect(url.origin + url.pathname).toBe('https://translate.google.com/translate_tts');
  expect(url.searchParams.get('tl')).toBe('vi');
  expect(url.searchParams.get('q')).toBe('bún nem chả');
  expect(store.size).toBe(1);

  const again = await call(env, 'GET', q('bún nem chả'));
  expect(again.status).toBe(200);
  expect(fetchMock).toHaveBeenCalledTimes(1); // answered from the cache
});

test('"Anh/chị" in the order sentence is read as two words, not refused', async () => {
  const res = await call(env, 'GET', q('Anh/chị ơi, cho em 1 Bánh rán đường, 1 Bánh rán mật'));
  expect(res.status).toBe(200);
  expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get('q')).toBe('Anh chị ơi, cho em 1 Bánh rán đường, 1 Bánh rán mật');
});

test.each([
  ['nothing', ''],
  ['more than 100 characters', 'a'.repeat(101)],
  ['a web address', 'https://example.com/x'],
  ['a bare domain', 'evil.com'],
  ['a control character', 'bún\u0007 chả'],
  ['markup', '<script>'],
])('%s is refused with a 400 and never reaches Google', async (_name, text) => {
  const res = await call(env, 'GET', q(text));
  expect(res.status).toBe(400);
  expect(res.headers.get('Cache-Control')).toBe('no-store');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a failing voice service is a 502 that is not cached', async () => {
  fetchMock.mockImplementation(() => Promise.resolve(new Response('no', { status: 429 })));
  const res = await call(env, 'GET', q('phở bò'));
  expect(res.status).toBe(502);
  expect(store.size).toBe(0);
});

test('one address may fetch 60 new phrases in 10 minutes, then gets a 429; phrases already kept still play', async () => {
  for (let i = 0; i < 60; i++) expect((await call(env, 'GET', q(`món ${String(i)}`), { ip: '9.9.9.9' })).status).toBe(200);
  expect((await call(env, 'GET', q('món mới'), { ip: '9.9.9.9' })).status).toBe(429);
  expect((await call(env, 'GET', q('món 3'), { ip: '9.9.9.9' })).status).toBe(200);
  expect((await call(env, 'GET', q('món mới'), { ip: '8.8.8.8' })).status).toBe(200);
});

test('the server can read every phrase of the phrasebook aloud exactly as written', async () => {
  const { PHRASES, PHRASE_GROUPS } = await import('../src/data/phrases');
  const { sayText } = await import('./routes/say');
  for (const p of PHRASE_GROUPS.flatMap((g) => PHRASES[g])) expect(sayText(p.vi), p.vi).toEqual({ text: p.vi });
});
