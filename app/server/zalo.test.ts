// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin } from './testing';
import { OA_ID, receiveZaloEvent, simulatedEvent, stallForSender, type ZaloTextEvent } from './zalo';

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

const count = async (table: string) => (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

test('a simulated "1" for stall s03 updates s03 exactly as the vendor page would and logs the reply to the outbox', async () => {
  const res = await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 's03', text: 'mở hàng' } });
  expect(((await res.json()) as { reply: string }).reply).toMatch(/^Đã ghi: MỞ HÀNG lúc/);
  expect(await env.DB.prepare('SELECT recipient, text FROM outbox').first()).toMatchObject({ recipient: 'zalo-sim-s03' });
  expect(await env.DB.prepare('SELECT channel FROM messages').first()).toEqual({ channel: 'zalo_sim' });
  expect(await env.DB.prepare('SELECT stall_id FROM status_updates').first()).toEqual({ stall_id: 's03' });
});

test('an event from an unregistered sender changes nothing', async () => {
  await expect(receiveZaloEvent(env.DB, { ...simulatedEvent('s03', '2', new Date()), sender: { id: 'stranger' } })).rejects.toMatchObject({ status: 404 });
  expect(await count('status_updates')).toBe(0);
  expect(await count('outbox')).toBe(0);
  expect(await count('messages')).toBe(0);
});

test('an event that is not user_send_text is refused', async () => {
  const event = { ...simulatedEvent('s03', '2', new Date()), event_name: 'follow' } as unknown as ZaloTextEvent;
  await expect(receiveZaloEvent(env.DB, event)).rejects.toMatchObject({ status: 400, code: 'invalid' });
  expect(await count('status_updates')).toBe(0);
  expect(await count('messages')).toBe(0);
});

test('the simulated event has the Zalo shape and the sender is found again', async () => {
  const event = simulatedEvent('s03', '1', new Date('2026-11-23T01:00:00.000Z'));
  expect(event).toMatchObject({ event_name: 'user_send_text', sender: { id: 'zalo-sim-s03' }, recipient: { id: OA_ID }, message: { text: '1' } });
  expect(await stallForSender(env.DB, event.sender.id)).toBe('s03');
  expect(await stallForSender(env.DB, 'stranger')).toBeNull();
});

test('a simulated message for a stall that does not exist is refused', async () => {
  const res = await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 'nope', text: '1' } });
  expect(res.status).toBe(404);
});

test('the simulator route needs an admin session; there is no public webhook route', async () => {
  expect((await call(env, 'POST', '/api/admin/zalo-sim/messages', { body: { stallId: 's03', text: '1' } })).status).toBe(401);
  expect((await call(env, 'POST', '/api/zalo/webhook', { body: {} })).status).toBe(404);
});

test('an SMS from a basic phone (FR-30) updates the stall the same way; the reply SMS has no Vietnamese marks', async () => {
  const res = await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 's03', text: 'hết hàng', channel: 'sms' } });
  expect(res.status).toBe(200);
  const reply = ((await res.json()) as { reply: string }).reply;
  expect(reply).toMatch(/^Da ghi: HET HANG luc \d\d:\d\d\. Nhan nham\? Nhan 1 de mo lai\.$/);
  expect(await env.DB.prepare('SELECT channel, recipient, text FROM outbox').first()).toEqual({ channel: 'sms', recipient: 'sms-sim-s03', text: reply });
  expect(await env.DB.prepare('SELECT channel FROM messages').first()).toEqual({ channel: 'sms_sim' });
  expect(await env.DB.prepare('SELECT stall_id, status FROM status_updates').first()).toEqual({ stall_id: 's03', status: 'sold_out' });
  expect((await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 's03', text: '1', channel: 'fax' } })).status).toBe(400);
  expect((await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 'nope', text: '1', channel: 'sms' } })).status).toBe(404);
});
