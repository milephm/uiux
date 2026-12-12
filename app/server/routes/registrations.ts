import { Hono, type Context } from 'hono';
import { FOOD_KIND_IDS, FOOD_KIND_INFO } from '../../src/domain/foodKinds';
import type { FoodKind } from '../../src/domain/types';
import { vnDate } from '../../src/domain/time';
import { validateStall } from '../../src/domain/validate';
import type { Registration } from '../../src/shared/api';
import { audit } from '../audit';
import { requireAdmin } from '../auth';
import { serviceNow } from '../clock';
import { bumpVersion } from '../db';
import type { Env } from '../env';
import { fail, readBody as readBodyOf } from '../http';
import { clientKey, hitLimit } from '../rateLimit';
import { ensureSeeded } from '../seed';
import { notifyAssociation } from '../zalo';
import { notifyContact } from '../tourChecks';

// FR-35: a vendor asks to be listed (public), the association approves or rejects (back office).

type C = Context<{ Bindings: Env }>;

const BAD_BODY = 'Dữ liệu gửi lên chưa đúng.';
const NO_REGISTRATION = 'Không tìm thấy đăng ký này.';
const DECIDED = 'Đăng ký này đã được xử lý rồi.';
const MAX_PENDING = 200;
const SENDS_PER_HOUR = 5;
const HOUR_SEC = 3600;
const MAX_NAME = 80;
const MAX_ADDRESS = 200;
const MAX_HOURS = 200;
const MAX_REASON = 300;
/** 8 to 15 digits, with the spaces, dots, dashes, brackets and leading + people type. */
const PHONE = /^\+?[\d\s.()-]+$/;

export const registrationRoutes = new Hono<{ Bindings: Env }>();

const readBody = (c: C) => readBodyOf(c, BAD_BODY);

interface RegistrationRow {
  id: string; stall_name: string; owner_name: string; phone: string; address: string; food_kind: FoodKind; hours: string;
  allow_owner_photos: number; status: Registration['status']; reject_reason: string | null; stall_id: string | null;
  created_at: string; resolved_at: string | null; resolved_by: string | null;
}

export function toRegistration(r: RegistrationRow): Registration {
  const out: Registration = {
    id: r.id, stallName: r.stall_name, ownerName: r.owner_name, phone: r.phone, address: r.address, foodKind: r.food_kind,
    hours: r.hours, allowOwnerPhotos: r.allow_owner_photos === 1, status: r.status, createdAt: r.created_at,
  };
  if (r.reject_reason !== null) out.rejectReason = r.reject_reason;
  if (r.stall_id !== null) out.stallId = r.stall_id;
  if (r.resolved_at !== null) out.resolvedAt = r.resolved_at;
  if (r.resolved_by !== null) out.resolvedBy = r.resolved_by;
  return out;
}

/** Checks one text field; the message goes under `field` so the page can show it beside the field. */
function textOf(value: unknown, field: string, max: number, errors: Record<string, string>, empty: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    errors[field] = empty;
    return '';
  }
  const t = value.trim();
  if (t.length > max) errors[field] = `Tối đa ${String(max)} ký tự.`;
  return t;
}

registrationRoutes.post('/registrations', async (c) => {
  const body = await readBody(c);
  const errors: Record<string, string> = {};
  const stallName = textOf(body.stallName, 'stallName', MAX_NAME, errors, 'Nhập tên quán.');
  const ownerName = textOf(body.ownerName, 'ownerName', MAX_NAME, errors, 'Nhập tên chủ quán.');
  const phone = textOf(body.phone, 'phone', 20, errors, 'Nhập số điện thoại.');
  if (phone !== '' && errors.phone === undefined) {
    const digits = phone.replace(/\D/g, '').length;
    if (!PHONE.test(phone) || digits < 8 || digits > 15) errors.phone = 'Số điện thoại chưa đúng. Ví dụ: 0912 345 678.';
  }
  const address = textOf(body.address, 'address', MAX_ADDRESS, errors, 'Nhập địa chỉ hoặc chỗ dễ tìm.');
  const hours = textOf(body.hours, 'hours', MAX_HOURS, errors, 'Nhập giờ bán thường ngày.');
  if (typeof body.foodKind !== 'string' || !(FOOD_KIND_IDS as string[]).includes(body.foodKind)) errors.foodKind = 'Chọn loại món.';
  if (body.consentListing !== true) errors.consentListing = 'Cần đồng ý cho StreetBite hiển thị quán thì mới đăng ký được.';
  if (typeof body.allowOwnerPhotos !== 'boolean') errors.allowOwnerPhotos = BAD_BODY;
  const first = Object.values(errors)[0];
  if (first !== undefined) fail(400, 'invalid', first, errors);

  await ensureSeeded(c.env);
  const db = c.env.DB;
  // Its own, tighter limit: a registration is rarer than a report.
  const key = 'reg:' + (await clientKey(c.req.raw));
  if (!(await hitLimit(db, key, SENDS_PER_HOUR, HOUR_SEC, Date.now()))) {
    fail(429, 'rate_limited', 'Đã gửi nhiều lần quá. Thử lại sau một giờ.');
  }
  const pending = await db.prepare("SELECT COUNT(*) AS n FROM registrations WHERE status = 'pending'").first<{ n: number }>();
  if ((pending?.n ?? 0) >= MAX_PENDING) fail(429, 'too_many_pending', 'Đang có quá nhiều đăng ký chờ. Thử lại sau.');

  const now = await serviceNow(db);
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare(
      `INSERT INTO registrations (id, stall_name, owner_name, phone, address, food_kind, hours, allow_owner_photos, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    ).bind(id, stallName, ownerName, phone, address, body.foodKind, hours, body.allowOwnerPhotos === true ? 1 : 0, now.toISOString()),
    notifyAssociation(db, `Đăng ký quán mới: ${stallName} — ${ownerName}, ${phone}`, now),
  ]);
  return c.json({ id }, 201);
});

/** The registration, claimed for this decision: only a pending one changes, so two staff cannot both decide. */
async function claim(db: D1Database, id: string, status: 'approved' | 'rejected', username: string, reason: string | null): Promise<RegistrationRow> {
  const at = (await serviceNow(db)).toISOString();
  const row = await db
    .prepare("UPDATE registrations SET status = ?, resolved_at = ?, resolved_by = ?, reject_reason = ? WHERE id = ? AND status = 'pending' RETURNING *")
    .bind(status, at, username, reason, id)
    .first<RegistrationRow>();
  if (row) return row;
  const exists = await db.prepare('SELECT 1 AS ok FROM registrations WHERE id = ?').bind(id).first();
  if (!exists) fail(404, 'not_found', NO_REGISTRATION);
  fail(409, 'conflict', DECIDED);
}

registrationRoutes.post('/admin/registrations/:id/reject', async (c) => {
  const { username } = await requireAdmin(c);
  const { reason } = await readBody(c);
  if (reason !== undefined && reason !== null && typeof reason !== 'string') fail(400, 'invalid', BAD_BODY);
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length > MAX_REASON) fail(400, 'invalid', `Lý do tối đa ${String(MAX_REASON)} ký tự.`, { reason: `Tối đa ${String(MAX_REASON)} ký tự.` });
  const row = await claim(c.env.DB, c.req.param('id'), 'rejected', username, text === '' ? null : text);
  // The vendor who asked hears the answer by SMS (simulated, in the outbox).
  await c.env.DB.batch([
    notifyContact(c.env.DB, row.phone,
      `StreetBite: Hội ẩm thực chưa nhận quán ${row.stall_name} lúc này${text === '' ? '' : `. Lý do: ${text}`}. Cô chú cần hỏi thêm thì gọi Hội ạ.`,
      await serviceNow(c.env.DB)),
    audit(c.env.DB, username, 'registration.decide', row.id, `từ chối: ${row.stall_name}`),
  ]);
  return c.json({ registration: toRegistration(row) });
});

registrationRoutes.post('/admin/registrations/:id/approve', async (c) => {
  const { username } = await requireAdmin(c);
  await ensureSeeded(c.env);
  const db = c.env.DB;
  const row = await claim(db, c.req.param('id'), 'approved', username, null);
  try {
    const number = ((await db.prepare('SELECT MAX(number) AS n FROM stalls').first<{ n: number | null }>())?.n ?? 0) + 1;
    const id = 's' + String(number).padStart(2, '0');
    const kind = FOOD_KIND_INFO[row.food_kind];
    const now = await serviceNow(db);
    const entrance = await db.prepare("SELECT value FROM settings WHERE key = 'entrance'").first<{ value: string }>();
    // Not listed until the association has filled in the menu and set the place on the map; the entrance is a stand-in.
    const checked = validateStall({
      id, number, name: row.stall_name, ownerTerm: 'anh/chị', kind: { vi: kind.vi, en: kind.en }, art: kind.art, foodKind: row.food_kind,
      landmark: { vi: row.address, en: row.address },
      geo: entrance ? JSON.parse(entrance.value) as unknown : { lat: 21.0318, lng: 105.8523 },
      pattern: { opens: '07:00', usuallyEndsBy: '12:00', untilSoldOut: false },
      busyHours: [], cashOnly: false, extras: [], allowOwnerPhotos: row.allow_owner_photos === 1, listed: false,
      dataConfirmedOn: vnDate(now),
    });
    if (!checked.ok) fail(500, 'internal', Object.values(checked.errors)[0] ?? BAD_BODY);
    const at = now.toISOString();
    await db.batch([
      db.prepare('INSERT INTO stalls (id, number, doc, updated_at) VALUES (?, ?, ?, ?)').bind(id, number, JSON.stringify(checked.value), at),
      db.prepare('INSERT INTO zalo_senders (sender_id, stall_id) VALUES (?, ?)').bind('zalo-sim-' + id, id),
      db.prepare('UPDATE registrations SET stall_id = ? WHERE id = ?').bind(id, row.id),
      bumpVersion(db),
      notifyContact(db, row.phone,
        `StreetBite: Hội ẩm thực đã nhận quán ${row.stall_name}. Hội sẽ gọi cô chú để ghi thực đơn và đưa mã PIN, rồi quán mới hiện cho khách.`, now),
      audit(db, username, 'registration.decide', row.id, `nhận: ${row.stall_name} (${id})`),
    ]);
    return c.json({ registration: toRegistration({ ...row, stall_id: id }), stallId: id });
  } catch (err) {
    // The stall was not made: put the request back so it can be approved again.
    await db.prepare("UPDATE registrations SET status = 'pending', resolved_at = NULL, resolved_by = NULL WHERE id = ?").bind(row.id).run();
    throw err;
  }
});
