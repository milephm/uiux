import { Hono } from 'hono';
import { LINK_HELP, linkedReply, normalisePhone, parseLink } from '../../src/domain/senderLink';
import { unaccent } from '../../src/domain/text';
import { checkVendorPin, sha256Hex } from '../auth';
import type { Env } from '../env';
import { ApiError, fail } from '../http';
import { ensureSeeded } from '../seed';
import { handleVendorMessage, MAX_MESSAGE_CHARS } from '../vendorMessage';
import { stallForSender } from '../zalo';

// The real vendor channels (Phase 4). Zalo's Official Account and an SMS gateway call these from their servers.
// Each route is off (404) until its secrets are set. A message from an account or a number not yet linked to a
// stall gets the way to link it ("MA <số quán> <mã PIN>"); after that it is handled like any vendor message.
// Every reply is written to the outbox, so the association sees it; server/dispatch.ts sends it out.

export const hookRoutes = new Hono<{ Bindings: Env }>();

/** How far a Zalo event's own time may be from ours: older calls are refused as replays. */
const MAX_SKEW_MS = 15 * 60_000;

/** Equal strings in a time that does not depend on where they differ. */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** Zalo's webhook signature: `mac=` + sha256(app id + raw body + the event's timestamp + the OA secret key). */
export async function zaloMac(appId: string, body: string, timestamp: string, secret: string): Promise<string> {
  return `mac=${await sha256Hex(appId + body + timestamp + secret)}`;
}

/** The reply's id starts with the message's (`<message id>>…`), so the admin screen can show the two together. */
function outboxRow(db: D1Database, channel: 'zalo' | 'sms', messageId: string, recipient: string, text: string): D1PreparedStatement {
  return db.prepare('INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(`${messageId}>${crypto.randomUUID()}`, channel, recipient, text, new Date().toISOString());
}

/**
 * What to answer a sender: link them when the text is "MA <số quán> <PIN>" and the PIN is right, explain how to
 * link when they are unknown, else handle the message for their stall. `messageId` refuses a repeat delivery.
 */
async function answer(db: D1Database, sender: string, text: string, channel: 'zalo' | 'sms', messageId: string): Promise<string | null> {
  if ([...text].length > MAX_MESSAGE_CHARS) return `Tin nhắn dài quá ${String(MAX_MESSAGE_CHARS)} chữ.`;
  const stallId = await stallForSender(db, sender);
  const link = parseLink(text);
  if (link) {
    try {
      const linked = await checkVendorPin(db, link.stallNumber, link.pin, Date.now());
      await db.prepare('INSERT INTO zalo_senders (sender_id, stall_id) VALUES (?, ?) ON CONFLICT(sender_id) DO UPDATE SET stall_id = excluded.stall_id')
        .bind(sender, linked).run();
      const row = await db.prepare('SELECT doc FROM stalls WHERE id = ?').bind(linked).first<{ doc: string }>();
      const name = row ? (JSON.parse(row.doc) as { name: string }).name : '';
      return linkedReply(link.stallNumber, name);
    } catch (e) {
      if (e instanceof ApiError) return `StreetBite: ${e.message}`;
      throw e;
    }
  }
  if (stallId === null) return LINK_HELP;
  if (await db.prepare('SELECT 1 AS ok FROM messages WHERE id = ?').bind(messageId).first()) return null; // already handled
  try {
    return (await handleVendorMessage(db, { stallId, text, channel, id: messageId })).reply;
  } catch (e) {
    if (e instanceof ApiError && e.status === 400) return e.message;
    throw e;
  }
}

hookRoutes.post('/hooks/zalo', async (c) => {
  const { ZALO_APP_ID: appId, ZALO_OA_SECRET: secret } = c.env;
  if (!appId || !secret) fail(404, 'not_found', 'Not found');
  const raw = await c.req.text();
  let event: { app_id?: unknown; event_name?: unknown; timestamp?: unknown; sender?: { id?: unknown }; message?: { msg_id?: unknown; text?: unknown } };
  try {
    event = JSON.parse(raw) as typeof event;
  } catch {
    fail(400, 'invalid', 'Not JSON');
  }
  const timestamp = typeof event.timestamp === 'string' || typeof event.timestamp === 'number' ? String(event.timestamp) : '';
  const signature = c.req.header('X-ZEvent-Signature') ?? '';
  if (!safeEqual(signature, await zaloMac(appId, raw, timestamp, secret)) || event.app_id !== appId) fail(401, 'unauthorized', 'Bad signature');
  if (!(Math.abs(Date.now() - Number(timestamp)) <= MAX_SKEW_MS)) fail(401, 'unauthorized', 'Too old');
  // Only a vendor's text message is handled; Zalo's other events (follow, seen, …) are acknowledged and left.
  if (event.event_name !== 'user_send_text' || typeof event.sender?.id !== 'string' || typeof event.message?.text !== 'string'
    || typeof event.message.msg_id !== 'string') return c.json({ ok: true });
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const userId = event.sender.id;
  const messageId = `zalo:${event.message.msg_id}`;
  const reply = await answer(db, `zalo:${userId}`, event.message.text.trim(), 'zalo', messageId);
  if (reply === null) return c.json({ ok: true, repeat: true });
  await outboxRow(db, 'zalo', messageId, `zalo:${userId}`, reply).run(); // sent by server/dispatch.ts
  return c.json({ ok: true });
});

hookRoutes.post('/hooks/sms', async (c) => {
  const { SMS_WEBHOOK_SECRET: secret } = c.env;
  if (!secret) fail(404, 'not_found', 'Not found');
  if (!safeEqual(c.req.header('Authorization') ?? '', `Bearer ${secret}`)) fail(401, 'unauthorized', 'Bad secret');
  let body: { from?: unknown; text?: unknown; id?: unknown };
  try {
    body = await c.req.json();
  } catch {
    fail(400, 'invalid', 'Not JSON');
  }
  const phone = typeof body.from === 'string' ? normalisePhone(body.from) : null;
  if (phone === null || typeof body.text !== 'string') fail(400, 'invalid', 'Expected { from, text }');
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const id = typeof body.id === 'string' && body.id.length <= 100 ? `sms:${body.id}` : `sms:${crypto.randomUUID()}`;
  const said = await answer(db, `sms:${phone}`, body.text.trim(), 'sms', id);
  if (said === null) return c.json({ ok: true, repeat: true });
  // A basic phone may not show Vietnamese marks: the reply goes without them (FR-30).
  const reply = unaccent(said);
  // `sms:` marks a real vendor number, not a visitor's; server/dispatch.ts sends it.
  await outboxRow(db, 'sms', id, `sms:${phone}`, reply).run();
  return c.json({ ok: true, reply });
});
