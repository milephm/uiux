import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { app } from './app';
import type { Env } from './env';

const MIGRATIONS_DIR = join(process.cwd(), 'migrations');

function statements(sql: string): string[] {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A fresh local D1 with every migration applied. */
export async function makeTestEnv(): Promise<{ env: Env; dispose(): Promise<void> }> {
  const proxy = await getPlatformProxy<Env>({ configPath: 'wrangler.toml', persist: false });
  const env = proxy.env;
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
