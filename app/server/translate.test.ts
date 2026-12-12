// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Env } from './env';
import { noteText, readGoogle } from './routes/translate';
import { call, makeTestEnv } from './testing';

let env: Env;
let dispose: () => Promise<void>;
let store: Map<string, Response>;
const fetchMock = vi.fn<typeof fetch>();
const google = (vi: string) => new Response(JSON.stringify([[[vi, 'x', null, null]], null, 'en']), { status: 200 });
const q = (text: string) => `/api/translate?q=${encodeURIComponent(text)}`;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  fetchMock.mockReset();
  fetchMock.mockImplementation(() => Promise.resolve(google('Cho thêm chanh')));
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

test('a note is translated once by Google into Vietnamese, then served from the cache', async () => {
  const res = await call(env, 'GET', q('Extra lime please'));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ vi: 'Cho thêm chanh' });
  const url = new URL(String(fetchMock.mock.calls[0]![0]));
  expect(url.searchParams.get('tl')).toBe('vi');
  expect(url.searchParams.get('q')).toBe('Extra lime please');
  await call(env, 'GET', q('Extra lime please'));
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('a web address, an empty or an overlong note is refused without calling Google', async () => {
  for (const bad of ['', 'see http://x.y', 'a@b.c', 'x'.repeat(121)]) {
    expect((await call(env, 'GET', q(bad))).status).toBe(400);
  }
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a failing or odd answer from Google is a 502', async () => {
  fetchMock.mockImplementation(() => Promise.resolve(new Response('{}', { status: 200 })));
  expect((await call(env, 'GET', q('No ice'))).status).toBe(502);
  fetchMock.mockImplementation(() => Promise.reject(new Error('down')));
  expect((await call(env, 'GET', q('No ice'))).status).toBe(502);
});

test('helpers', () => {
  expect(noteText('  no   ice ')).toEqual({ text: 'no ice' });
  expect(readGoogle([[['Không ', 'No '], ['đá', 'ice']]])).toBe('Không đá');
  expect(readGoogle('nope')).toBeUndefined();
});
