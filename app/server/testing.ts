import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { app } from './app';
import { setPin } from './auth';
import type { Env } from './env';
import { hashSecret } from './password';
import { ensureSeeded } from './seed';

const MIGRATIONS_DIR = join(process.cwd(), 'migrations');

function statements(sql: string): string[] {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A fresh local D1 with every migration applied, seeded on first use with the fixtures unless `seed` says otherwise. */
export async function makeTestEnv(opts: { seed?: Env['SEED'] } = {}): Promise<{ env: Env; dispose(): Promise<void> }> {
  const proxy = await getPlatformProxy<Env>({ configPath: 'wrangler.toml', persist: false });
  const env: Env = { ...proxy.env, SEED: opts.seed ?? 'fixtures' };
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    for (const stmt of statements(sql)) await env.DB.prepare(stmt).run();
  }
  return { env, dispose: () => proxy.dispose() };
}

export interface CallOptions {
  body?: unknown;
  cookie?: string;
  origin?: string | null;
  contentType?: string | null;
  ip?: string;
}

export function call(env: Env, method: string, path: string, opts: CallOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  const hasBody = method !== 'GET' && method !== 'HEAD';
  if (hasBody) {
    const origin = opts.origin === undefined ? 'http://test.local' : opts.origin;
    if (origin !== null) headers['Origin'] = origin;
    const type = opts.contentType === undefined ? 'application/json' : opts.contentType;
    if (type !== null) headers['Content-Type'] = type;
  }
  if (opts.cookie) headers['Cookie'] = opts.cookie;
  if (opts.ip) headers['CF-Connecting-IP'] = opts.ip;
  let body: string | undefined;
  if (hasBody && opts.body !== undefined) {
    body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
  }
  return Promise.resolve(app.request('http://test.local' + path, { method, headers, body }, env));
}

/** Sets the stall's PIN, signs in with it and returns the `Cookie` header value for later calls. */
export async function signInVendor(env: Env, stallId: string, pin = '482913'): Promise<string> {
  await ensureSeeded(env);
  await setPin(env.DB, stallId, pin);
  const stall = await env.DB.prepare('SELECT number FROM stalls WHERE id = ?').bind(stallId).first<{ number: number }>();
  if (!stall) throw new Error(`no stall ${stallId}`);
  const res = await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: stall.number, pin } });
  const setCookie = res.headers.get('Set-Cookie');
  if (res.status !== 200 || !setCookie) throw new Error(`vendor sign-in failed: ${res.status}`);
  return setCookie.split(';')[0];
}

/** Puts the admin `hoi` with the password `test-password` in place, signs in and returns the `Cookie` header value. */
export async function signInAdmin(env: Env): Promise<string> {
  const { hash, salt } = await hashSecret('test-password');
  await env.DB
    .prepare("INSERT OR REPLACE INTO admins (username, password_hash, salt, failed_attempts, locked_until, role) VALUES ('hoi', ?, ?, 0, NULL, 'manager')")
    .bind(hash, salt)
    .run();
  const res = await call(env, 'POST', '/api/admin/login', { body: { username: 'hoi', password: 'test-password' } });
  const setCookie = res.headers.get('Set-Cookie');
  if (res.status !== 200 || !setCookie) throw new Error(`admin sign-in failed: ${res.status}`);
  return setCookie.split(';')[0];
}
