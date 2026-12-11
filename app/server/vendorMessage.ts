import { parseStatusMessage, replyFor } from '../src/domain/status';
import type { ThreadMessage } from '../src/shared/api';
import { serviceNow } from './clock';
import { bumpVersion } from './db';
import { fail } from './http';
import { answerCheck } from './tourChecks';

export const MAX_MESSAGE_CHARS = 500;

/**
 * Records one vendor message for `stallId` (always the signed-in or known sender's stall,
 * never one named in the message) and answers it. Stamped with the service clock.
 */
export async function handleVendorMessage(
  db: D1Database,
  input: { stallId: string; text: string; channel: 'web' | 'zalo_sim' },
): Promise<{ reply: string; message: ThreadMessage }> {
  const text = input.text.trim();
  if (text === '') fail(400, 'invalid', 'Tin nhắn đang trống.');
  if ([...text].length > MAX_MESSAGE_CHARS) fail(400, 'invalid', `Tin nhắn dài quá ${MAX_MESSAGE_CHARS} chữ.`);

  const now = await serviceNow(db);
  const at = now.toISOString();
  const parsed = parseStatusMessage(text);
  // "Có"/"Không" answers the stall's oldest open question about a tour group (H7); without one, the usual reply.
  const answered = parsed.kind === 'tour_answer' ? await answerCheck(db, input.stallId, parsed.yes, now) : null;
  const reply = answered?.reply ?? replyFor(parsed, now);
  const message: ThreadMessage = { id: crypto.randomUUID(), stallId: input.stallId, channel: input.channel, text, reply, at };

  const writes = [
    db
      .prepare('INSERT INTO messages (id, stall_id, channel, text, parsed_kind, reply, at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(message.id, message.stallId, message.channel, text, parsed.kind, reply, at),
  ];
  if (parsed.kind === 'status') {
    writes.push(
      db
        .prepare("INSERT INTO status_updates (stall_id, status, at, source, message_id) VALUES (?, ?, ?, 'vendor', ?)")
        .bind(input.stallId, parsed.status, at, message.id),
      bumpVersion(db),
    );
  } else if (parsed.kind === 'correction') {
    writes.push(
      db
        .prepare(
          `INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at)
           VALUES (?, ?, NULL, ?, NULL, 'regular', 'pending', ?)`,
        )
        .bind(crypto.randomUUID(), input.stallId, parsed.text, at),
    );
  }
  await db.batch(writes);
  return { reply, message };
}
