import { parseStatusMessage, replyFor } from '../src/domain/status';
import type { ThreadMessage } from '../src/shared/api';
import { serviceNow } from './clock';
import { bumpVersion } from './db';
import { fail } from './http';
import { answerCheck } from './tourChecks';
import { guessCategory, guessDish } from '../src/domain/vendorEdit';

export const MAX_MESSAGE_CHARS = 500;

/**
 * Records one vendor message for `stallId` (always the signed-in or known sender's stall,
 * never one named in the message) and answers it. Stamped with the service clock.
 */
export async function handleVendorMessage(
  db: D1Database,
  input: { stallId: string; text: string; channel: ThreadMessage['channel']; /** A channel's own message id, so a repeat is refused. */ id?: string },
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
  const message: ThreadMessage = { id: input.id ?? crypto.randomUUID(), stallId: input.stallId, channel: input.channel, text, reply, at };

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
    writes.push(vendorChange(db, input.stallId, parsed.text, at, await dishesOf(db, input.stallId)));
  }
  await db.batch(writes);
  return { reply, message };
}

/** The stall's dishes, with only what a change needs: its id and Vietnamese name. */
export async function dishesOf(db: D1Database, stallId: string): Promise<{ id: string; nameVi: string }[]> {
  const rows = await db.prepare('SELECT id, doc FROM dishes WHERE stall_id = ? ORDER BY rowid').bind(stallId).all<{ id: string; doc: string }>();
  return rows.results.map((r) => ({ id: r.id, nameVi: (JSON.parse(r.doc) as { nameVi: string }).nameVi }));
}

/**
 * A change the vendor sent that waits for the association (note D10): marked as the vendor's, tied to the dish it
 * names (`dishId` when the vendor picked one) and sorted by what it is about.
 */
export function vendorChange(
  db: D1Database, stallId: string, text: string, at: string, dishes: { id: string; nameVi: string }[], dishId?: string,
): D1PreparedStatement {
  const dish = dishId ?? guessDish(text, dishes);
  return db
    .prepare(
      `INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'vendor', 'pending', ?)`,
    )
    .bind(crypto.randomUUID(), stallId, dish ?? null, text, guessCategory(text, dishes.map((d) => d.nameVi)), at);
}
