// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { destinations, type OutRow } from './dispatch';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin } from './testing';

const row = (over: Partial<OutRow>): OutRow => ({ id: 'r1', channel: 'zalo', recipient: 'association', text: 'hi', ...over });
const linked = (stallId: string) => (stallId === 's05' ? ['zalo-sim-s05', 'zalo:u-42', 'sms:+84912345678'] : []);

describe('destinations', () => {
  test("the association's Zalo, once its user id is known", () => {
    expect(destinations(row({}), linked, 'assoc-1')).toEqual([{ via: 'zalo', userId: 'assoc-1', text: 'hi' }]);
    expect(destinations(row({}), linked, undefined)).toEqual([]);
  });
  test("a message for a stall reaches every real channel its vendor linked, and none when they linked none", () => {
    expect(destinations(row({ recipient: 'zalo-sim-s05' }), linked, undefined)).toEqual([
      { via: 'zalo', userId: 'u-42', text: 'hi' }, { via: 'sms', phone: '+84912345678', text: 'hi' },
    ]);
    expect(destinations(row({ recipient: 'zalo-sim-s01' }), linked, undefined)).toEqual([]);
    expect(destinations(row({ channel: 'sms', recipient: 'sms-sim-s05' }), linked, undefined)).toEqual([{ via: 'sms', phone: '+84912345678', text: 'hi' }]);
  });
  test('a reply to a real sender, a text to a visitor; never a simulator reply or an e-mail', () => {
    expect(destinations(row({ recipient: 'zalo:u-7' }), linked, undefined)).toEqual([{ via: 'zalo', userId: 'u-7', text: 'hi' }]);
    expect(destinations(row({ channel: 'sms', recipient: '0912 345 678' }), linked, undefined)).toEqual([{ via: 'sms', phone: '+84912345678', text: 'hi' }]);
    expect(destinations(row({ channel: 'sms', recipient: 'not a phone' }), linked, undefined)).toEqual([]);
    expect(destinations(row({ id: 'sim:1', recipient: 'zalo-sim-s05' }), linked, 'assoc-1')).toEqual([]);
    expect(destinations(row({ channel: 'email', recipient: 'a@b.c' }), linked, 'assoc-1')).toEqual([]);
  });
});

describe('sending what a request queued', () => {
  let env: Env;
  let dispose: () => Promise<void>;
  let sent: ReturnType<typeof vi.fn<typeof fetch>>;
  beforeEach(async () => {
    ({ env, dispose } = await makeTestEnv());
    await ensureSeeded(env);
    await env.DB.prepare("INSERT INTO zalo_senders (sender_id, stall_id) VALUES ('zalo:u-42', 's05')").run();
    sent = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', sent);
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await dispose();
  });
  const bodies = () => sent.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as unknown);

  test('nothing is sent while no channel is set', async () => {
    const cookie = await signInAdmin(env);
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie, body: { text: 'Hỏi thử' } })).status).toBe(201);
    expect(sent).not.toHaveBeenCalled();
  });

  test("with the OA token, the association's question reaches the vendor's linked Zalo; old rows and simulator replies stay", async () => {
    await env.DB.prepare("INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES ('old', 'zalo', 'zalo-sim-s05', 'tin cũ', '2026-01-01T00:00:00.000Z')").run();
    env.ZALO_OA_ACCESS_TOKEN = 'token-1';
    const cookie = await signInAdmin(env);
    sent.mockClear();
    await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie, body: { text: 'Hỏi thử' } });
    expect(bodies()).toEqual([{ recipient: { user_id: 'u-42' }, message: { text: 'Hỏi thử' } }]);
    sent.mockClear();
    await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie, body: { stallId: 's05', text: '1' } });
    expect(sent).not.toHaveBeenCalled();
  });

  test('a failed send leaves the request as it was', async () => {
    env.ZALO_OA_ACCESS_TOKEN = 'token-1';
    const cookie = await signInAdmin(env);
    sent.mockResolvedValue(new Response('no', { status: 500 }));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await call(env, 'POST', '/api/admin/stalls/s05/ask', { cookie, body: { text: 'Hỏi thử' } })).status).toBe(201);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
