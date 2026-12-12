import type { Context, Next } from 'hono';
import { normalisePhone } from '../src/domain/senderLink';
import type { Env } from './env';

// Sends what a request queued in the outbox through the real channels (Phase 4), once their secrets are set:
// Zalo OA messages to the association and to vendors' linked Zalo accounts, texts to vendors' linked phones and
// to visitors through the SMS gateway. Until then, and for e-mail (no provider), the outbox row is the record.
// Only rows written during this request are sent, so turning a channel on never sends the demo's old messages.
// Replies to the admin simulator (ids `sim:…`) are never sent: no real person wrote the message.

const ZALO_SEND_URL = 'https://openapi.zalo.me/v3.0/oa/message/cs';
const SEND_TIMEOUT_MS = 5000;

export interface OutRow { id: string; channel: 'zalo' | 'sms' | 'email'; recipient: string; text: string }
export type Send = { via: 'zalo'; userId: string; text: string } | { via: 'sms'; phone: string; text: string };

const stallOf = (recipient: string, prefix: string): string | null => (recipient.startsWith(prefix) ? recipient.slice(prefix.length) : null);

/**
 * Where one outbox row goes, given the real senders linked to each stall (`zalo:<id>`, `sms:+84…`) and the
 * association's own Zalo user id. Empty when it cannot go anywhere real.
 */
export function destinations(row: OutRow, linked: (stallId: string) => string[], associationUserId: string | undefined): Send[] {
  if (row.id.startsWith('sim:')) return [];
  const { text } = row;
  if (row.channel === 'zalo') {
    if (row.recipient === 'association') return associationUserId ? [{ via: 'zalo', userId: associationUserId, text }] : [];
    const own = stallOf(row.recipient, 'zalo:');
    if (own !== null) return [{ via: 'zalo', userId: own, text }];
    const stall = stallOf(row.recipient, 'zalo-sim-');
    if (stall === null) return [];
    // A message for a stall reaches its vendor on whichever real channel they linked.
    return linked(stall).flatMap((s): Send[] => s.startsWith('zalo:') ? [{ via: 'zalo', userId: s.slice(5), text }]
      : s.startsWith('sms:') ? [{ via: 'sms', phone: s.slice(4), text }] : []);
  }
  if (row.channel === 'sms') {
    const own = stallOf(row.recipient, 'sms:');
    if (own !== null) return [{ via: 'sms', phone: own, text }];
    const stall = stallOf(row.recipient, 'sms-sim-');
    if (stall !== null) return linked(stall).filter((s) => s.startsWith('sms:')).map((s): Send => ({ via: 'sms', phone: s.slice(4), text }));
    const phone = normalisePhone(row.recipient);
    return phone ? [{ via: 'sms', phone, text }] : [];
  }
  return [];
}

const zaloReady = (env: Env): boolean => Boolean(env.ZALO_OA_ACCESS_TOKEN);
const smsReady = (env: Env): boolean => Boolean(env.SMS_GATEWAY_URL && env.SMS_GATEWAY_TOKEN);

async function sendOne(env: Env, s: Send): Promise<void> {
  const res = s.via === 'zalo'
    ? await fetch(ZALO_SEND_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json', access_token: env.ZALO_OA_ACCESS_TOKEN ?? '' },
      body: JSON.stringify({ recipient: { user_id: s.userId }, message: { text: s.text } }), signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    })
    : await fetch(env.SMS_GATEWAY_URL ?? '', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.SMS_GATEWAY_TOKEN ?? ''}` },
      body: JSON.stringify({ to: s.phone, text: s.text }), signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  if (!res.ok) throw new Error(`${s.via} answered ${String(res.status)}`);
}

/** Sends the rows after `afterRowid`; a failure is logged and leaves the row as the record. */
async function sendNew(env: Env, afterRowid: number): Promise<void> {
  const rows = (await env.DB.prepare('SELECT id, channel, recipient, text FROM outbox WHERE rowid > ? ORDER BY rowid LIMIT 50')
    .bind(afterRowid).all<OutRow>()).results;
  if (rows.length === 0) return;
  const senders = (await env.DB.prepare("SELECT sender_id, stall_id FROM zalo_senders WHERE sender_id LIKE 'zalo:%' OR sender_id LIKE 'sms:%'")
    .all<{ sender_id: string; stall_id: string }>()).results;
  const linked = (stallId: string) => senders.filter((r) => r.stall_id === stallId).map((r) => r.sender_id);
  const sends = rows.flatMap((r) => destinations(r, linked, env.ZALO_ASSOCIATION_USER_ID))
    .filter((s) => (s.via === 'zalo' ? zaloReady(env) : smsReady(env)));
  await Promise.all(sends.map((s) => sendOne(env, s).catch((e: unknown) => { console.error('message not delivered', e); })));
}

/** Middleware: after a write, send what it queued. Does nothing (not even a read) while no channel is set. */
export async function dispatchOutbox(c: Context<{ Bindings: Env }>, next: Next): Promise<void> {
  const env = c.env;
  if (c.req.method === 'GET' || c.req.method === 'HEAD' || !(zaloReady(env) || smsReady(env))) return next();
  const before = (await env.DB.prepare('SELECT COALESCE(MAX(rowid), 0) AS n FROM outbox').first<{ n: number }>())?.n ?? 0;
  await next();
  const work = sendNew(env, before).catch((e: unknown) => { console.error('outbox not sent', e); });
  try {
    c.executionCtx.waitUntil(work);
  } catch {
    await work; // no execution context (tests): wait for it here
  }
}
