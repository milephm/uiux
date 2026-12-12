import { Hono, type Context } from 'hono';
import { isRole, leavesNoManager, passwordProblem, usernameProblem } from '../../src/domain/accounts';
import type { AuditEntry } from '../../src/shared/api';
import { audit } from '../audit';
import {
  checkAdminPassword, endAdminSessions, requireAdmin, requireManager, sessionHash, setAdminPassword,
} from '../auth';
import type { Env } from '../env';
import { ApiError, fail, readBody as readBodyOf } from '../http';
import { hashSecret } from '../password';

// Back-office accounts (Phase 3): everyone changes their own password and reads the audit log; a manager adds,
// removes and unlocks accounts, sets their role and gives a new password to someone who lost theirs.

type C = Context<{ Bindings: Env }>;
const BAD_BODY = 'Yêu cầu chưa đúng dạng.';
const NO_ACCOUNT = 'Không có tài khoản này.';
const LAST_MANAGER = 'Phải còn ít nhất một tài khoản quản lý.';
const LOG_LIMIT = 200;
const MAX_PASSWORD = 1000;
const readBody = (c: C) => readBodyOf(c, BAD_BODY);

export const accountRoutes = new Hono<{ Bindings: Env }>();

/**
 * A password to hand over once, for a new account or a reset: 14 characters from an alphabet without look-alikes
 * (no 0/O, 1/l/I), in groups of four, five, five so it can be read out over the phone.
 */
export function newPassword(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const limit = Math.floor(256 / alphabet.length) * alphabet.length;
  let out = '';
  while (out.length < 14) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) {
      if (b < limit && out.length < 14) out += alphabet[b % alphabet.length];
    }
  }
  return `${out.slice(0, 4)}-${out.slice(4, 9)}-${out.slice(9)}`;
}

async function managers(db: D1Database): Promise<number> {
  return (await db.prepare("SELECT COUNT(*) AS n FROM admins WHERE role = 'manager'").first<{ n: number }>())?.n ?? 0;
}

async function accountOf(db: D1Database, username: string): Promise<{ username: string; role: string }> {
  const row = await db.prepare('SELECT username, role FROM admins WHERE username = ?').bind(username).first<{ username: string; role: string }>();
  if (!row) fail(404, 'not_found', NO_ACCOUNT);
  return row;
}

accountRoutes.get('/admin/audit', async (c) => {
  await requireAdmin(c);
  const rows = await c.env.DB
    .prepare('SELECT id, at, username, action, target, detail FROM audit_log ORDER BY at DESC, rowid DESC LIMIT ?')
    .bind(LOG_LIMIT)
    .all<AuditEntry>();
  return c.json({ entries: rows.results });
});

/** The signed-in account's own password: the current one first. Every other session of the account ends. */
accountRoutes.post('/admin/account/password', async (c) => {
  const { username } = await requireAdmin(c);
  const { current, next } = await readBody(c);
  if (typeof current !== 'string' || typeof next !== 'string' || current.length > MAX_PASSWORD || next.length > MAX_PASSWORD) fail(400, 'invalid', BAD_BODY);
  const problem = passwordProblem(next, username);
  if (problem) fail(400, 'invalid', problem, { next: problem });
  // Counts as a sign-in try: five wrong current passwords lock the account like five wrong sign-ins.
  try {
    await checkAdminPassword(c.env.DB, username, current, Date.now());
  } catch (e) {
    if (e instanceof ApiError && e.code === 'unauthorized') fail(400, 'invalid', 'Mật khẩu hiện tại chưa đúng.', { current: 'Mật khẩu hiện tại chưa đúng.' });
    throw e;
  }
  if (next === current) fail(400, 'invalid', 'Mật khẩu mới phải khác mật khẩu cũ.', { next: 'Mật khẩu mới phải khác mật khẩu cũ.' });
  const db = c.env.DB;
  await db.batch([
    await setAdminPassword(db, username, next),
    endAdminSessions(db, username, await sessionHash(c.req.raw, 'admin')),
    audit(db, username, 'account.password', username),
  ]);
  return c.json({ ok: true });
});

accountRoutes.post('/admin/accounts', async (c) => {
  const { username: by } = await requireManager(c);
  const { username, role } = await readBody(c);
  if (typeof username !== 'string' || !isRole(role)) fail(400, 'invalid', BAD_BODY);
  const problem = usernameProblem(username);
  if (problem) fail(400, 'invalid', problem, { username: problem });
  const db = c.env.DB;
  const password = newPassword();
  const { hash, salt } = await hashSecret(password);
  const [inserted] = await db.batch([
    db.prepare('INSERT INTO admins (username, password_hash, salt, failed_attempts, locked_until, role) VALUES (?, ?, ?, 0, NULL, ?) ON CONFLICT(username) DO NOTHING')
      .bind(username, hash, salt, role),
    audit(db, by, 'account.create', username, role, { sql: 'changes() = 1', args: [] }),
  ]);
  if (inserted.meta.changes === 0) fail(409, 'conflict', 'Tên đăng nhập này đã có.', { username: 'Tên đăng nhập này đã có.' });
  // Shown once to the manager, who hands it over; never stored or logged in clear.
  return c.json({ username, role, password }, 201);
});

accountRoutes.post('/admin/accounts/:username/password', async (c) => {
  const { username: by } = await requireManager(c);
  await readBody(c);
  const db = c.env.DB;
  const { username } = await accountOf(db, c.req.param('username'));
  if (username === by) fail(400, 'invalid', 'Đổi mật khẩu của mình ở mục “Mật khẩu của tôi”.');
  const password = newPassword();
  await db.batch([
    await setAdminPassword(db, username, password),
    endAdminSessions(db, username),
    audit(db, by, 'account.resetPassword', username),
  ]);
  return c.json({ username, password });
});

accountRoutes.post('/admin/accounts/:username/unlock', async (c) => {
  const { username: by } = await requireManager(c);
  await readBody(c);
  const db = c.env.DB;
  const { username } = await accountOf(db, c.req.param('username'));
  await db.batch([
    db.prepare('UPDATE admins SET failed_attempts = 0, locked_until = NULL WHERE username = ?').bind(username),
    audit(db, by, 'account.unlock', username),
  ]);
  return c.json({ ok: true });
});

accountRoutes.put('/admin/accounts/:username/role', async (c) => {
  const { username: by } = await requireManager(c);
  const { role } = await readBody(c);
  if (!isRole(role)) fail(400, 'invalid', BAD_BODY);
  const db = c.env.DB;
  const account = await accountOf(db, c.req.param('username'));
  if (account.role === 'manager' && role === 'staff' && leavesNoManager(await managers(db), 1)) fail(409, 'conflict', LAST_MANAGER);
  await db.batch([
    db.prepare('UPDATE admins SET role = ? WHERE username = ?').bind(role, account.username),
    audit(db, by, 'account.role', account.username, role),
  ]);
  return c.json({ username: account.username, role });
});

accountRoutes.post('/admin/accounts/:username/remove', async (c) => {
  const { username: by } = await requireManager(c);
  await readBody(c);
  const db = c.env.DB;
  const account = await accountOf(db, c.req.param('username'));
  if (account.username === by) fail(400, 'invalid', 'Không tự xoá tài khoản của mình được.');
  if (account.role === 'manager' && leavesNoManager(await managers(db), 1)) fail(409, 'conflict', LAST_MANAGER);
  await db.batch([
    db.prepare('DELETE FROM admins WHERE username = ?').bind(account.username),
    endAdminSessions(db, account.username),
    audit(db, by, 'account.remove', account.username),
  ]);
  return c.json({ ok: true });
});
