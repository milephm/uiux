import type { Context } from 'hono';
import { isRole, type Role } from '../src/domain/accounts';
import type { Env } from './env';
import { fail } from './http';
import { hashSecret, verifySecret } from './password';

// Sessions, cookies and lock-outs run on real time (Date.now()), never on the demo clock.

export type SessionKind = 'admin' | 'vendor';

const COOKIE: Record<SessionKind, string> = { admin: '__Host-sb_admin', vendor: '__Host-sb_vendor' };
const TTL_SEC: Record<SessionKind, number> = { admin: 12 * 3600, vendor: 30 * 86_400 };
const MAX_TOKEN_LENGTH = 128;

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60_000;

export const VENDOR_SIGN_IN_AGAIN = 'Cô chú vui lòng đăng nhập lại.';
export const ADMIN_SIGN_IN_AGAIN = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';
export const WRONG_PIN = 'Số quán hoặc mã PIN chưa đúng.';
export const WRONG_LOGIN = 'Tên đăng nhập hoặc mật khẩu chưa đúng.';
export const LOCKED = 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.';

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 32 random bytes, base64url without padding. */
function newToken(): string {
  let s = '';
  for (const b of crypto.getRandomValues(new Uint8Array(32))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function setCookie(kind: SessionKind, value: string, maxAgeSec: number): string {
  return `${COOKIE[kind]}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

function readCookie(header: string | null | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

function tokenOf(request: Request, kind: SessionKind): string | undefined {
  const token = readCookie(request.headers.get('Cookie'), COOKIE[kind]);
  return token && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
}

export async function createSession(
  db: D1Database,
  s: { kind: SessionKind; stallId?: string; username?: string },
  nowMs: number,
): Promise<{ cookie: string }> {
  if (s.kind === 'vendor' ? !s.stallId : !s.username) throw new Error(`a ${s.kind} session needs its owner`);
  const token = newToken();
  const ttl = TTL_SEC[s.kind];
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(new Date(nowMs).toISOString()),
    db
      .prepare('INSERT INTO sessions (token_hash, kind, stall_id, username, expires_at) VALUES (?, ?, ?, ?, ?)')
      .bind(
        await sha256Hex(token),
        s.kind,
        s.kind === 'vendor' ? s.stallId! : null,
        s.kind === 'admin' ? s.username! : null,
        new Date(nowMs + ttl * 1000).toISOString(),
      ),
  ]);
  return { cookie: setCookie(s.kind, token, ttl) };
}

/** Deletes the request's session of `kind`, if any, and returns the cookie that clears it. */
export async function endSession(db: D1Database, request: Request, kind: SessionKind): Promise<{ cookie: string }> {
  const token = tokenOf(request, kind);
  if (token) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ? AND kind = ?').bind(await sha256Hex(token), kind).run();
  }
  return { cookie: setCookie(kind, '', 0) };
}

export function endVendorSessions(db: D1Database, stallId: string): D1PreparedStatement {
  return db.prepare("DELETE FROM sessions WHERE kind = 'vendor' AND stall_id = ?").bind(stallId);
}

async function liveSession(
  c: Context<{ Bindings: Env }>,
  kind: SessionKind,
): Promise<{ stall_id: string | null; username: string | null } | null> {
  const token = tokenOf(c.req.raw, kind);
  if (!token) return null;
  return c.env.DB
    .prepare('SELECT stall_id, username FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?')
    .bind(await sha256Hex(token), kind, new Date(Date.now()).toISOString())
    .first<{ stall_id: string | null; username: string | null }>();
}

export async function requireVendor(c: Context<{ Bindings: Env }>): Promise<{ stallId: string }> {
  const row = await liveSession(c, 'vendor');
  if (!row?.stall_id) fail(401, 'unauthorized', VENDOR_SIGN_IN_AGAIN);
  return { stallId: row.stall_id };
}

/** The signed-in back-office account and its role, read from `admins` on each request so a change counts at once. */
export async function requireAdmin(c: Context<{ Bindings: Env }>): Promise<{ username: string; role: Role }> {
  const row = await liveSession(c, 'admin');
  if (!row?.username) fail(401, 'unauthorized', ADMIN_SIGN_IN_AGAIN);
  const account = await c.env.DB.prepare('SELECT role FROM admins WHERE username = ?').bind(row.username).first<{ role: string }>();
  // A removed account is signed out, whatever its cookie says.
  if (!account) fail(401, 'unauthorized', ADMIN_SIGN_IN_AGAIN);
  return { username: row.username, role: isRole(account.role) ? account.role : 'staff' };
}

export const MANAGER_ONLY = 'Chỉ tài khoản quản lý làm được việc này.';

/** Like `requireAdmin`, for what only a manager may do: accounts, the tour, resetting the demo data. */
export async function requireManager(c: Context<{ Bindings: Env }>): Promise<{ username: string; role: Role }> {
  const who = await requireAdmin(c);
  if (who.role !== 'manager') fail(403, 'forbidden', MANAGER_ONLY);
  return who;
}

/** Ends every back-office session of `username`, except the one whose token hash is `keep`. */
export function endAdminSessions(db: D1Database, username: string, keep: string | null = null): D1PreparedStatement {
  return db.prepare("DELETE FROM sessions WHERE kind = 'admin' AND username = ? AND token_hash IS NOT ?").bind(username, keep);
}

/** The hash of the request's own session token of `kind`, to keep that session while ending the others. */
export async function sessionHash(request: Request, kind: SessionKind): Promise<string | null> {
  const token = tokenOf(request, kind);
  return token ? sha256Hex(token) : null;
}

/** Stores a new password for `username` (hashed) and lifts any lock-out. */
export async function setAdminPassword(db: D1Database, username: string, password: string): Promise<D1PreparedStatement> {
  const { hash, salt } = await hashSecret(password);
  return db.prepare('UPDATE admins SET password_hash = ?, salt = ?, failed_attempts = 0, locked_until = NULL WHERE username = ?').bind(hash, salt, username);
}

/** Sets a stall's PIN (stored hashed) and lifts any lock-out. */
export async function setPin(db: D1Database, stallId: string, pin: string): Promise<void> {
  const { hash, salt } = await hashSecret(pin);
  await db
    .prepare(
      `INSERT INTO vendor_access (stall_id, pin_hash, pin_salt, failed_attempts, locked_until) VALUES (?, ?, ?, 0, NULL)
       ON CONFLICT(stall_id) DO UPDATE SET
         pin_hash = excluded.pin_hash, pin_salt = excluded.pin_salt, failed_attempts = 0, locked_until = NULL`,
    )
    .bind(stallId, hash, salt)
    .run();
}

// Used for an unknown stall or one with no PIN, and an unknown admin, so every refusal costs the same hashing time.
const DUMMY = { hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', salt: 'AAAAAAAAAAAAAAAAAAAAAA==' };

/** The accounts that lock after too many wrong secrets: where each keeps its secret and its count. */
const LOCKABLE = {
  vendor: { table: 'vendor_access', key: 'stall_id', hash: 'pin_hash', salt: 'pin_salt' },
  admin: { table: 'admins', key: 'username', hash: 'password_hash', salt: 'salt' },
} as const;

/**
 * Counts one try against the account and returns its stored secret, or null while it is locked.
 *
 * Each try is counted before the secret is checked, in one statement, so guesses sent at once
 * cannot all slip in under the limit. The try that reaches the limit sets the lock at once;
 * a right secret lifts it again (`clearTries`). The count starts over once a lock has run out.
 */
async function claimTry(db: D1Database, kind: SessionKind, key: string, nowMs: number): Promise<{ hash: string; salt: string } | null> {
  const t = LOCKABLE[kind];
  return db
    .prepare(
      `UPDATE ${t.table} SET
         failed_attempts = CASE WHEN locked_until IS NULL THEN failed_attempts + 1 ELSE 1 END,
         locked_until = CASE WHEN (CASE WHEN locked_until IS NULL THEN failed_attempts + 1 ELSE 1 END) >= ?1
                             THEN ?2 ELSE NULL END
       WHERE ${t.key} = ?3 AND (locked_until IS NULL OR locked_until <= ?4)
       RETURNING ${t.hash} AS hash, ${t.salt} AS salt`,
    )
    .bind(MAX_FAILED_ATTEMPTS, new Date(nowMs + LOCK_MS).toISOString(), key, new Date(nowMs).toISOString())
    .first<{ hash: string; salt: string }>();
}

async function clearTries(db: D1Database, kind: SessionKind, key: string): Promise<void> {
  const t = LOCKABLE[kind];
  await db.prepare(`UPDATE ${t.table} SET failed_attempts = 0, locked_until = NULL WHERE ${t.key} = ?`).bind(key).run();
}

/** Checks a stall number and PIN; returns the stall id or throws `unauthorized` / `locked`. See `claimTry`. */
export async function checkVendorPin(db: D1Database, stallNumber: number, pin: string, nowMs: number): Promise<string> {
  const stall = await db
    .prepare(
      `SELECT s.id AS id FROM stalls s JOIN vendor_access v ON v.stall_id = s.id
       WHERE s.number = ? AND v.pin_hash IS NOT NULL`,
    )
    .bind(stallNumber)
    .first<{ id: string }>();
  if (!stall) {
    await verifySecret(pin, DUMMY.hash, DUMMY.salt);
    fail(401, 'unauthorized', WRONG_PIN);
  }
  const claimed = await claimTry(db, 'vendor', stall.id, nowMs);
  if (!claimed) fail(423, 'locked', LOCKED);
  if (!(await verifySecret(pin, claimed.hash, claimed.salt))) fail(401, 'unauthorized', WRONG_PIN);
  await clearTries(db, 'vendor', stall.id);
  return stall.id;
}

/**
 * Checks an admin's username and password; returns the username or throws `unauthorized` / `locked`.
 * An unknown username costs the same hashing time and gets the same answer as a wrong password. See `claimTry`.
 */
export async function checkAdminPassword(db: D1Database, username: string, password: string, nowMs: number): Promise<string> {
  const admin = await db
    .prepare('SELECT username FROM admins WHERE username = ? AND password_hash IS NOT NULL AND salt IS NOT NULL')
    .bind(username)
    .first<{ username: string }>();
  if (!admin) {
    await verifySecret(password, DUMMY.hash, DUMMY.salt);
    fail(401, 'unauthorized', WRONG_LOGIN);
  }
  const claimed = await claimTry(db, 'admin', admin.username, nowMs);
  if (!claimed) fail(423, 'locked', LOCKED);
  if (!(await verifySecret(password, claimed.hash, claimed.salt))) fail(401, 'unauthorized', WRONG_LOGIN);
  await clearTries(db, 'admin', admin.username);
  return admin.username;
}
