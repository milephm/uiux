// Prepares the database of the end-to-end server: a fresh local D1 in `.wrangler/e2e`, the migrations,
// and the back-office account `hoi` with the test password. Run by `npm run e2e:serve` before
// `wrangler pages dev`; the server seeds the fixture stalls itself on its first request (SEED=fixtures).
//
// Node runs this file as is (it strips the types), so it uses only erasable TypeScript and `.ts` imports.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashSecret } from '../server/password.ts';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const PERSIST = join(APP, '.wrangler', 'e2e');
const DATABASE = 'streetbite-preview';
const ADMIN_PASSWORD = 'e2e-password-1';
const WRANGLER = join(APP, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

function wrangler(args: string[]): void {
  // wrangler's own entry point, run by this Node: no shell, so the SQL needs no quoting on any platform.
  const run = spawnSync(process.execPath, [WRANGLER, ...args, '--local', '--persist-to', PERSIST], {
    cwd: APP, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CI: '1' },
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(`wrangler ${args.slice(0, 3).join(' ')} failed (exit ${String(run.status)})`);
}

rmSync(PERSIST, { recursive: true, force: true });
wrangler(['d1', 'migrations', 'apply', DATABASE]);
const { hash, salt } = await hashSecret(ADMIN_PASSWORD);
wrangler(['d1', 'execute', DATABASE, '--command',
  `INSERT OR REPLACE INTO admins (username, password_hash, salt, failed_attempts, locked_until, role) VALUES ('hoi', '${hash}', '${salt}', 0, NULL, 'manager')`]);
console.log('e2e database ready in .wrangler/e2e');
