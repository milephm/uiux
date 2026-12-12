// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { setPin } from './auth';
import type { Env } from './env';
import { app } from './app';
import { zaloMac } from './routes/hooks';
import { datasetFor, ensureSeeded, seedDatabase } from './seed';
import { call, makeTestEnv, signInAdmin, signInVendor } from './testing';

let env: Env;
let dispose: () => Promise<void>;
const PIN = '482913';

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  await setPin(env.DB, 's05', PIN);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await dispose();
});

const outbox = async () => (await env.DB.prepare('SELECT channel, recipient, text FROM outbox ORDER BY created_at, rowid').all<{ channel: string; recipient: string; text: string }>()).results;
const latestStatus = async () => env.DB.prepare("SELECT status FROM status_updates WHERE stall_id = 's05' ORDER BY id DESC").first<{ status: string }>();

describe('Zalo Official Account webhook', () => {
  const APP = 'app-123';
  const SECRET = 'oa-secret';
  const event = (text: string, msgId: string, user = 'u-42', at = Date.now()) => JSON.stringify({
    app_id: APP, event_name: 'user_send_text', timestamp: String(at), sender: { id: user }, recipient: { id: 'oa' }, message: { msg_id: msgId, text },
  });
  async function zalo(body: string, signature?: string): Promise<Response> {
    const ts = String((JSON.parse(body) as { timestamp: string }).timestamp);
    return app.request('http://test.local/api/hooks/zalo', {
      method: 'POST', body,
      headers: { 'Content-Type': 'application/json', 'X-ZEvent-Signature': signature ?? await zaloMac(APP, body, ts, SECRET) },
    }, env);
  }

  test('is off (404) until its secrets are set', async () => {
    expect((await zalo(event('1', 'm1'))).status).toBe(404);
  });

  test('refuses a wrong signature, another app and an old event', async () => {
    Object.assign(env, { ZALO_APP_ID: APP, ZALO_OA_SECRET: SECRET });
    expect((await zalo(event('1', 'm1'), 'mac=deadbeef')).status).toBe(401);
    const other = event('1', 'm1').replace(APP, 'other-app');
    expect((await zalo(other)).status).toBe(401);
    expect((await zalo(event('1', 'm1', 'u-42', Date.now() - 60 * 60_000))).status).toBe(401);
    expect(await outbox()).toEqual([]);
  });

  test('an unknown account is told how to link; MA <số quán> <PIN> links it; then its messages count, once each', async () => {
    Object.assign(env, { ZALO_APP_ID: APP, ZALO_OA_SECRET: SECRET });
    expect((await zalo(event('1', 'm1'))).status).toBe(200);
    expect((await outbox()).at(-1)?.text).toMatch(/^StreetBite: số này chưa gắn với quán nào/);
    expect(await latestStatus()).toBeNull();

    await zalo(event('MA 5 000000', 'm2'));
    expect((await outbox()).at(-1)?.text).toBe('StreetBite: Số quán hoặc mã PIN chưa đúng.');
    await zalo(event(`MA 5 ${PIN}`, 'm3'));
    expect((await outbox()).at(-1)).toMatchObject({ channel: 'zalo', recipient: 'zalo:u-42' });
    expect((await outbox()).at(-1)?.text).toMatch(/^Đã gắn số này với quán #5 /);

    await zalo(event('2', 'm4'));
    expect((await latestStatus())?.status).toBe('sold_out');
    const before = (await outbox()).length;
    await zalo(event('2', 'm4')); // Zalo delivers it again
    expect((await outbox()).length).toBe(before);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE id = 'zalo:m4'").first<{ n: number }>())?.n).toBe(1);
  });

  test('with an access token, the reply also goes out through Zalo', async () => {
    Object.assign(env, { ZALO_APP_ID: APP, ZALO_OA_SECRET: SECRET, ZALO_OA_ACCESS_TOKEN: 'token-1' });
    const sent = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', sent);
    await zalo(event('hello', 'm1'));
    expect(sent).toHaveBeenCalledTimes(1);
    const [url, init] = sent.mock.calls[0]!;
    expect(url).toBe('https://openapi.zalo.me/v3.0/oa/message/cs');
    expect(init?.headers).toMatchObject({ access_token: 'token-1' });
    expect(JSON.parse(String(init?.body))).toMatchObject({ recipient: { user_id: 'u-42' } });
  });

  test('a new PIN unlinks the accounts linked with the old one', async () => {
    Object.assign(env, { ZALO_APP_ID: APP, ZALO_OA_SECRET: SECRET });
    await zalo(event(`MA 5 ${PIN}`, 'm1'));
    expect(await env.DB.prepare("SELECT stall_id FROM zalo_senders WHERE sender_id = 'zalo:u-42'").first()).toEqual({ stall_id: 's05' });
    const cookie = await signInAdmin(env);
    await call(env, 'POST', '/api/admin/stalls/s05/pin', { cookie, body: {} });
    expect(await env.DB.prepare("SELECT stall_id FROM zalo_senders WHERE sender_id = 'zalo:u-42'").first()).toBeNull();
    expect(await env.DB.prepare("SELECT stall_id FROM zalo_senders WHERE sender_id = 'zalo-sim-s05'").first()).toEqual({ stall_id: 's05' });
  });
});

describe('SMS gateway webhook', () => {
  const sms = (body: unknown, secret = 'sms-secret') => app.request('http://test.local/api/hooks/sms', {
    method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
  }, env);

  test('is off (404) until its secret is set, and refuses a wrong secret', async () => {
    expect((await sms({ from: '0912345678', text: '1' })).status).toBe(404);
    env.SMS_WEBHOOK_SECRET = 'sms-secret';
    expect((await sms({ from: '0912345678', text: '1' }, 'wrong')).status).toBe(401);
    expect((await sms({ from: 'abc', text: '1' })).status).toBe(400);
  });

  test('a basic phone links with MA, then reports; replies go without Vietnamese marks, also to the gateway', async () => {
    Object.assign(env, { SMS_WEBHOOK_SECRET: 'sms-secret', SMS_GATEWAY_URL: 'https://gateway.example/send', SMS_GATEWAY_TOKEN: 'g-token' });
    const sent = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', sent);
    const first = (await (await sms({ from: '0912 345 678', text: '1' })).json()) as { reply: string };
    expect(first.reply).toMatch(/^StreetBite: so nay chua gan voi quan nao/);
    await sms({ from: '+84912345678', text: `Mã 5 ${PIN}` });
    const open = (await (await sms({ from: '84912345678', text: '1', id: 'g-1' })).json()) as { reply: string };
    expect(open.reply).toMatch(/^Da ghi: MO HANG/i);
    expect((await latestStatus())?.status).toBe('open');
    expect((await outbox()).at(-1)).toMatchObject({ channel: 'sms', recipient: 'sms:+84912345678' });
    expect(sent).toHaveBeenCalledTimes(3);
    expect(JSON.parse(String(sent.mock.calls[2]![1]?.body))).toEqual({ to: '+84912345678', text: open.reply });
  });
});

test('a demo reset keeps a real linked account', async () => {
  await env.DB.prepare("INSERT INTO zalo_senders (sender_id, stall_id) VALUES ('zalo:u-42', 's05')").run();
  await seedDatabase(env.DB, datasetFor(env));
  expect(await env.DB.prepare("SELECT stall_id FROM zalo_senders WHERE sender_id = 'zalo:u-42'").first()).toEqual({ stall_id: 's05' });
  expect(await env.DB.prepare("SELECT stall_id FROM zalo_senders WHERE sender_id = 'zalo-sim-s05'").first()).toEqual({ stall_id: 's05' });
});

test('the vendor page learns which real channels are connected', async () => {
  const channels = async () => ((await (await call(env, 'GET', '/api/vendor/me', { cookie: await signInVendor(env, 's05', PIN) })).json()) as { channels: string[] }).channels;
  expect(await channels()).toEqual([]);
  Object.assign(env, { ZALO_APP_ID: 'a', ZALO_OA_SECRET: 'b', SMS_WEBHOOK_SECRET: 'c' });
  expect(await channels()).toEqual(['zalo', 'sms']);
});
