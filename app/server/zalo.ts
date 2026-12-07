import type { ThreadMessage } from '../src/shared/api';
import { fail } from './http';
import { handleVendorMessage } from './vendorMessage';

/** A message for the association's Zalo, queued in the outbox. Run it in the same `db.batch` as the write it announces. */
export function notifyAssociation(db: D1Database, text: string, at: Date): D1PreparedStatement {
  return db
    .prepare("INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES (?, 'zalo', 'association', ?, ?)")
    .bind(crypto.randomUUID(), text, at.toISOString());
}

// The Zalo stand-in: the shape of a Zalo Official Account "user_send_text" event, received from the admin
// simulator only. The real webhook (signature check, token) is not built; there is no public route for it.

/** The id of the association's Official Account, the recipient of every vendor message. */
export const OA_ID = 'streetbite-oa';

export interface ZaloTextEvent {
  app_id: string;
  event_name: 'user_send_text';
  timestamp: string;
  sender: { id: string };
  recipient: { id: string };
  message: { msg_id: string; text: string };
}

/** The event Zalo would send when the vendor of `stallId` types `text`. */
export function simulatedEvent(stallId: string, text: string, at: Date): ZaloTextEvent {
  return {
    app_id: 'streetbite-sim',
    event_name: 'user_send_text',
    timestamp: String(at.getTime()),
    sender: { id: 'zalo-sim-' + stallId },
    recipient: { id: OA_ID },
    message: { msg_id: crypto.randomUUID(), text },
  };
}

/** The stall registered for a Zalo sender id, or null. */
export async function stallForSender(db: D1Database, senderId: string): Promise<string | null> {
  const row = await db.prepare('SELECT stall_id FROM zalo_senders WHERE sender_id = ?').bind(senderId).first<{ stall_id: string }>();
  return row?.stall_id ?? null;
}

/** A reply to a vendor, queued in the outbox addressed to their Zalo sender id. */
export function sendZaloReply(db: D1Database, recipient: string, text: string, at: Date, id: string = crypto.randomUUID()): D1PreparedStatement {
  return db
    .prepare("INSERT INTO outbox (id, channel, recipient, text, created_at) VALUES (?, 'zalo', ?, ?, ?)")
    .bind(id, recipient, text, at.toISOString());
}

/** Handles a vendor's Zalo message like the vendor page does, and logs the reply to the outbox. */
export async function receiveZaloEvent(db: D1Database, event: ZaloTextEvent): Promise<{ reply: string; message: ThreadMessage }> {
  if (event.event_name !== 'user_send_text' || typeof event.message?.text !== 'string') {
    fail(400, 'invalid', 'Sự kiện Zalo này chưa được hỗ trợ.');
  }
  const stallId = await stallForSender(db, event.sender.id);
  if (stallId === null) fail(404, 'not_found', 'Số Zalo này chưa đăng ký cho quán nào.');
  const result = await handleVendorMessage(db, { stallId, text: event.message.text, channel: 'zalo_sim' });
  await sendZaloReply(db, event.sender.id, result.reply, new Date(result.message.at)).run();
  return result;
}
