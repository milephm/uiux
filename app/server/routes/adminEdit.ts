import { Hono, type Context } from 'hono';
import type { Stall } from '../../src/domain/types';
import type { Validated } from '../../src/domain/validate';
import { validateDish, validateStall } from '../../src/domain/validate';
import { withoutStaleStallConfirmation } from '../../src/domain/vendorEdit';
import type { AdminDish, AdminStall } from '../../src/shared/api';
import { audit } from '../audit';
import { endVendorSessions, requireAdmin, setPin } from '../auth';
import { serviceNow } from '../clock';
import { bumpVersion, dishSlug, rowToDish } from '../db';
import type { Env } from '../env';
import { fail, readBody as readBodyOf } from '../http';
import { ensureSeeded } from '../seed';

// Creating and editing stalls and dishes, and issuing vendor PINs. Every check runs before anything is
// written; the write itself is one `db.batch`, so a failed save leaves the database as it was.

type C = Context<{ Bindings: Env }>;
type Table = 'stalls' | 'dishes';

const BAD_BODY = 'Dữ liệu gửi lên chưa đúng.';
const EDITED_MEANWHILE = 'Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp.';
const NUMBER_TAKEN = 'Số quán này đã có.';
const SAME_NAME_MEANWHILE = 'Có người vừa thêm món cùng tên. Thử lại.';
const NO_STALL = 'Không tìm thấy quán này.';
const NO_DISH = 'Không tìm thấy món này.';
const UNKNOWN_STALL = 'Không có quán này.';
const MOVED_DISH = 'Không chuyển món sang quán khác được.';
const BAD_CORRECTION = 'Góp ý này không còn chờ duyệt hoặc không thuộc mục này.';
const MAX_KEY = 64;
const PIN_DIGITS = 6;

export const adminEditRoutes = new Hono<{ Bindings: Env }>();

const readBody = (c: C) => readBodyOf(c, BAD_BODY);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function invalid(field: string, message: string): never {
  fail(400, 'invalid', message, { [field]: message });
}

/** The validated document, or `invalid` with the first message and every field's message. */
function valid<T>(result: Validated<T>): T {
  if (!result.ok) fail(400, 'invalid', Object.values(result.errors)[0] ?? BAD_BODY, result.errors);
  return result.value;
}

/** The document with its id set by the server; anything that is not an object is left for the validator to refuse. */
const withId = (doc: unknown, id: string): unknown => (isRecord(doc) ? { ...doc, id } : doc);

/** `expectedUpdatedAt` and the optional `resolvesCorrectionId` of a save. */
function saveFields(body: Record<string, unknown>): { expectedUpdatedAt: string; correctionId: string | null } {
  const { expectedUpdatedAt, resolvesCorrectionId } = body;
  if (typeof expectedUpdatedAt !== 'string' || expectedUpdatedAt.length === 0 || expectedUpdatedAt.length > MAX_KEY) {
    invalid('expectedUpdatedAt', BAD_BODY);
  }
  if (resolvesCorrectionId === undefined || resolvesCorrectionId === null) return { expectedUpdatedAt, correctionId: null };
  if (typeof resolvesCorrectionId !== 'string' || resolvesCorrectionId.length === 0 || resolvesCorrectionId.length > MAX_KEY) {
    invalid('resolvesCorrectionId', BAD_CORRECTION);
  }
  return { expectedUpdatedAt, correctionId: resolvesCorrectionId };
}

/** Real time, always later than `previous`, so every save changes `updated_at` even within one millisecond. */
function stamp(previous?: string): string {
  const now = Date.now();
  const prev = previous === undefined ? Number.NaN : Date.parse(previous);
  return new Date(Number.isNaN(prev) ? now : Math.max(now, prev + 1)).toISOString();
}

/** A correction the save may approve: pending, of this stall and, for a dish, of this dish. */
function openCorrection(id: string, stallId: string, dishId: string | null): { sql: string; args: unknown[] } {
  return dishId === null
    ? { sql: "EXISTS (SELECT 1 FROM corrections WHERE id = ? AND status = 'pending' AND stall_id = ?)", args: [id, stallId] }
    : { sql: "EXISTS (SELECT 1 FROM corrections WHERE id = ? AND status = 'pending' AND stall_id = ? AND dish_id = ?)", args: [id, stallId, dishId] };
}

async function checkCorrection(db: D1Database, correction: { sql: string; args: unknown[] } | null): Promise<void> {
  if (!correction) return;
  const ok = await db.prepare(`SELECT ${correction.sql} AS ok`).bind(...correction.args).first<{ ok: number }>();
  if (ok?.ok !== 1) invalid('resolvesCorrectionId', BAD_CORRECTION);
}

/** Runs the batch; a unique-key clash (two saves racing past the checks) is a `conflict` with `message`. */
async function writeAll(db: D1Database, statements: D1PreparedStatement[], message: string): Promise<D1Result[]> {
  try {
    return await db.batch(statements);
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint/i.test(err.message)) fail(409, 'conflict', message);
    throw err;
  }
}

/**
 * Saves an edit of an existing row in one batch. The row update only lands while `updated_at` is still
 * `expectedUpdatedAt` (and the correction still open); the correction approval and the version bump only
 * land when the row now carries this save's stamp. A save that lost a race therefore writes nothing.
 */
async function saveEdit(
  db: D1Database,
  username: string,
  e: { table: Table; id: string; set: string; args: unknown[]; previous: string; correction: { id: string; open: { sql: string; args: unknown[] } } | null; clash: string },
): Promise<string> {
  const at = stamp(e.previous);
  const saved = { sql: `EXISTS (SELECT 1 FROM ${e.table} WHERE id = ? AND updated_at = ?)`, args: [e.id, at] };
  const guard = e.correction ? ` AND ${e.correction.open.sql}` : '';
  const statements = [
    db.prepare(`UPDATE ${e.table} SET ${e.set}, updated_at = ? WHERE id = ? AND updated_at = ?${guard}`)
      .bind(...e.args, at, e.id, e.previous, ...(e.correction ? e.correction.open.args : [])),
  ];
  if (e.correction) {
    statements.push(
      db.prepare(`UPDATE corrections SET status = 'approved', resolved_at = ?, resolved_by = ? WHERE id = ? AND ${saved.sql}`)
        .bind((await serviceNow(db)).toISOString(), username, e.correction.id, ...saved.args),
    );
  }
  statements.push(bumpVersion(db, saved));
  statements.push(audit(db, username, e.table === 'dishes' ? 'dish.save' : 'stall.save', e.id, e.correction ? `duyệt góp ý ${e.correction.id}` : null, saved));
  const [update] = await writeAll(db, statements, e.clash);
  if (update.meta.changes === 0) {
    // Someone else got in between the checks and the write: say which check now fails.
    await checkCorrection(db, e.correction?.open ?? null);
    fail(409, 'conflict', EDITED_MEANWHILE);
  }
  return at;
}

async function adminStall(db: D1Database, stall: Stall, updatedAt: string): Promise<AdminStall> {
  const pin = await db.prepare('SELECT 1 AS ok FROM vendor_access WHERE stall_id = ? AND pin_hash IS NOT NULL').bind(stall.id).first();
  return { ...stall, updatedAt, hasPin: pin !== null };
}

adminEditRoutes.post('/admin/stalls', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const body = await readBody(c);
  const draft = valid(validateStall(withId(body.stall, 'new')));
  const id = 's' + String(draft.number).padStart(2, '0');
  const stall = { ...draft, id };
  const taken = await db.prepare('SELECT 1 AS ok FROM stalls WHERE number = ? OR id = ?').bind(stall.number, id).first();
  if (taken) fail(409, 'conflict', NUMBER_TAKEN);
  const at = stamp();
  await writeAll(db, [
    db.prepare('INSERT INTO stalls (id, number, doc, updated_at) VALUES (?, ?, ?, ?)').bind(id, stall.number, JSON.stringify(stall), at),
    db.prepare('INSERT INTO zalo_senders (sender_id, stall_id) VALUES (?, ?)').bind('zalo-sim-' + id, id),
    bumpVersion(db),
    audit(db, username, 'stall.create', id, stall.name),
  ], NUMBER_TAKEN);
  return c.json({ stall: await adminStall(db, stall, at) }, 201);
});

adminEditRoutes.put('/admin/stalls/:id', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const id = c.req.param('id');
  const body = await readBody(c);
  const { expectedUpdatedAt, correctionId } = saveFields(body);
  const row = await db.prepare('SELECT updated_at FROM stalls WHERE id = ?').bind(id).first<{ updated_at: string }>();
  if (!row) fail(404, 'not_found', NO_STALL);
  const stall = valid(validateStall(withId(body.stall, id)));
  if (row.updated_at !== expectedUpdatedAt) fail(409, 'conflict', EDITED_MEANWHILE);
  const clash = await db.prepare('SELECT 1 AS ok FROM stalls WHERE number = ? AND id <> ?').bind(stall.number, id).first();
  if (clash) fail(409, 'conflict', NUMBER_TAKEN);
  const correction = correctionId === null ? null : { id: correctionId, open: openCorrection(correctionId, id, null) };
  await checkCorrection(db, correction?.open ?? null);
  const at = await saveEdit(db, username, {
    table: 'stalls', id, set: 'number = ?, doc = ?', args: [stall.number, JSON.stringify(stall)],
    previous: row.updated_at, correction, clash: NUMBER_TAKEN,
  });
  return c.json({ stall: await adminStall(db, stall, at) });
});

adminEditRoutes.post('/admin/dishes', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const body = await readBody(c);
  // A new dish has not been confirmed by its stall yet, whatever the form says.
  const draft = withoutStaleStallConfirmation(undefined, valid(validateDish(withId(body.dish, 'new'))));
  const stall = await db.prepare('SELECT 1 AS ok FROM stalls WHERE id = ?').bind(draft.stallId).first();
  if (!stall) invalid('stallId', UNKNOWN_STALL);
  const base = dishSlug(draft.nameVi);
  // A slug holds only [a-z0-9-], so it has no LIKE wildcards to escape.
  const rows = await db.prepare("SELECT id FROM dishes WHERE id = ?1 OR id LIKE ?1 || '-%'").bind(base).all<{ id: string }>();
  const taken = new Set(rows.results.map((r) => r.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  const dish = { ...draft, id };
  const at = stamp();
  await writeAll(db, [
    db.prepare('INSERT INTO dishes (id, stall_id, doc, updated_at) VALUES (?, ?, ?, ?)').bind(id, dish.stallId, JSON.stringify(dish), at),
    bumpVersion(db),
    audit(db, username, 'dish.create', id, dish.nameVi),
  ], SAME_NAME_MEANWHILE);
  const created: AdminDish = { ...dish, updatedAt: at };
  return c.json({ dish: created }, 201);
});

adminEditRoutes.put('/admin/dishes/:id', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const id = c.req.param('id');
  const body = await readBody(c);
  const { expectedUpdatedAt, correctionId } = saveFields(body);
  const row = await db.prepare('SELECT stall_id, doc, updated_at FROM dishes WHERE id = ?').bind(id).first<{ stall_id: string; doc: string; updated_at: string }>();
  if (!row) fail(404, 'not_found', NO_DISH);
  // The stall's own confirmation holds only for the facts it confirmed: changed ingredients need it again.
  const dish = withoutStaleStallConfirmation(rowToDish(row), valid(validateDish(withId(body.dish, id))));
  if (dish.stallId !== row.stall_id) invalid('stallId', MOVED_DISH);
  if (row.updated_at !== expectedUpdatedAt) fail(409, 'conflict', EDITED_MEANWHILE);
  const correction = correctionId === null ? null : { id: correctionId, open: openCorrection(correctionId, row.stall_id, id) };
  await checkCorrection(db, correction?.open ?? null);
  const at = await saveEdit(db, username, {
    table: 'dishes', id, set: 'doc = ?', args: [JSON.stringify(dish)], previous: row.updated_at, correction, clash: EDITED_MEANWHILE,
  });
  const saved: AdminDish = { ...dish, updatedAt: at };
  return c.json({ dish: saved });
});

/** `PIN_DIGITS` uniformly random digits (rejection sampling, so no digit is likelier than another). */
function randomPin(): string {
  const range = 10 ** PIN_DIGITS;
  const limit = Math.floor(2 ** 32 / range) * range;
  const draw = new Uint32Array(1);
  do crypto.getRandomValues(draw); while (draw[0] >= limit);
  return String(draw[0] % range).padStart(PIN_DIGITS, '0');
}

adminEditRoutes.post('/admin/stalls/:id/pin', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const id = c.req.param('id');
  const stall = await db.prepare('SELECT 1 AS ok FROM stalls WHERE id = ?').bind(id).first();
  if (!stall) fail(404, 'not_found', NO_STALL);
  const pin = randomPin();
  await setPin(db, id, pin);
  // Whoever signed in with the old PIN is signed out. The PIN itself is never logged.
  // A phone or Zalo account linked with the old PIN must link again (the stand-in sender stays).
  await db.batch([
    endVendorSessions(db, id),
    db.prepare("DELETE FROM zalo_senders WHERE stall_id = ? AND (sender_id LIKE 'zalo:%' OR sender_id LIKE 'sms:%')").bind(id),
    audit(db, username, 'stall.pin', id),
  ]);
  return c.json({ pin });
});
