// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { setDemoNowStmt } from './clock';
import { cardViewRowsSince } from './cardViews';
import type { Env } from './env';
import { FIXTURES } from '../src/fixtures';
import { ensureSeeded, seedDatabase } from './seed';
import { call, makeTestEnv } from './testing';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-12-08T03:00:00.000Z')]);
});
afterEach(async () => { await dispose(); });

const view = (body: unknown, ip?: string) => call(env, 'POST', '/api/card-views', { body, ...(ip ? { ip } : {}) });
const rows = async () => (await env.DB.prepare('SELECT day, stall_id, count FROM card_views ORDER BY day, stall_id').all<{ day: string; stall_id: string; count: number }>()).results;
const version = async () => (await env.DB.prepare("SELECT value FROM settings WHERE key = 'data_version'").first<{ value: string }>())?.value;

test('two posts for one stall on one day make count 2', async () => {
  expect((await view({ stallId: 's01' })).status).toBe(204);
  expect((await view({ stallId: 's01' })).status).toBe(204);
  expect(await rows()).toEqual([{ day: '2026-12-08', stall_id: 's01', count: 2 }]);
});
test('posts for two stalls make two rows', async () => {
  await view({ stallId: 's01' });
  await view({ stallId: 's02' });
  expect(await rows()).toEqual([
    { day: '2026-12-08', stall_id: 's01', count: 1 },
    { day: '2026-12-08', stall_id: 's02', count: 1 },
  ]);
});
test('the day is the Vietnamese date: 17:30 UTC counts for the next day', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-12-08T17:30:00.000Z')]);
  await view({ stallId: 's01' });
  expect((await rows())[0]?.day).toBe('2026-12-09');
});
test('an unknown or unlisted stall returns 400 and stores nothing', async () => {
  expect((await view({ stallId: 'nope' })).status).toBe(400);
  await env.DB.prepare("UPDATE stalls SET doc = json_set(doc, '$.listed', json('false')) WHERE id = 's02'").run();
  expect((await view({ stallId: 's02' })).status).toBe(400);
  expect(await rows()).toEqual([]);
});
test('a body without a stallId returns 400', async () => {
  expect((await view({})).status).toBe(400);
  expect((await view({ stallId: 5 })).status).toBe(400);
  expect(await rows()).toEqual([]);
});
test('card views have their own allowance: 61 of them do not use up the booking and report allowance', async () => {
  for (let i = 0; i < 61; i++) expect((await view({ stallId: 's01' }, '4.4.4.4')).status).toBe(204);
  const report = await call(env, 'POST', '/api/corrections', { ip: '4.4.4.4', body: { stallId: 's01', text: 'Giá nay 55k' } });
  expect(report.status).toBe(201);
});
test('the 301st card view from one address in an hour returns 429, and the count stops at 300', async () => {
  for (let i = 0; i < 300; i++) expect((await view({ stallId: 's01' }, '5.5.5.5')).status).toBe(204);
  expect((await view({ stallId: 's01' }, '5.5.5.5')).status).toBe(429);
  expect((await rows())[0]?.count).toBe(300);
}, 120_000);
test('a visitor who used up the booking and report allowance can still count a card view', async () => {
  for (let i = 0; i < 60; i++) await call(env, 'POST', '/api/corrections', { ip: '6.6.6.6', body: { stallId: 's01', text: 'x' } });
  expect((await call(env, 'POST', '/api/corrections', { ip: '6.6.6.6', body: { stallId: 's01', text: 'x' } })).status).toBe(429);
  expect((await view({ stallId: 's01' }, '6.6.6.6')).status).toBe(204);
}, 60_000);
test('the sample-data reset empties the card views', async () => {
  await view({ stallId: 's01' });
  expect(await rows()).toHaveLength(1);
  await seedDatabase(env.DB, FIXTURES);
  expect(await rows()).toEqual([]);
});
test('a card view does not change the snapshot version', async () => {
  const before = await version();
  await view({ stallId: 's01' });
  expect(await version()).toBe(before);
});
test('cardViewRowsSince sums per day over stalls and ignores older days', async () => {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO card_views (day, stall_id, count) VALUES ('2026-12-01', 's01', 3), ('2026-12-05', 's01', 2), ('2026-12-05', 's02', 4), ('2026-12-08', 's01', 1)"),
  ]);
  expect(await cardViewRowsSince(env.DB, '2026-12-02')).toEqual([{ day: '2026-12-05', count: 6 }, { day: '2026-12-08', count: 1 }]);
  expect(await cardViewRowsSince(env.DB, '2026-12-09')).toEqual([]);
});
