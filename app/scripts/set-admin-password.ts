// Sets the password of a back-office account in the D1 database, creating the account if it is missing.
//
//   SB_ADMIN_PASSWORD=… node scripts/set-admin-password.ts local|remote [username] [manager|staff]
//
// Without a username the account is `hoi`. A new account is staff unless a role is given; an existing account keeps
// its role unless one is given. Managers manage the other accounts from the back office (Công cụ).
//
// The password is read from the environment, hashed here, and only the hash and salt are sent to
// wrangler. Neither the password nor the hash is printed. Node runs this file as is (it strips the
// types), so it and `server/password.ts` use only erasable TypeScript and explicit `.ts` imports.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashSecret } from '../server/password.ts';

const DATABASE = 'streetbite-preview';
const MIN_LENGTH = 10;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const where = process.argv[2];
const username = process.argv[3] ?? 'hoi';
const role = process.argv[4];
if (where !== 'local' && where !== 'remote') stop('Usage: node scripts/set-admin-password.ts <local|remote> [username] [manager|staff]');
if (role !== undefined && role !== 'manager' && role !== 'staff') stop('The role is manager or staff.');
// Lower case letters and digits only, so the name cannot break out of the SQL quotes.
if (!/^[a-z][a-z0-9_]{1,31}$/.test(username)) stop('The user name is 2 to 32 characters: lower case letters, digits and _, starting with a letter.');

const password = process.env.SB_ADMIN_PASSWORD ?? '';
if (password.length < MIN_LENGTH) stop(`Set SB_ADMIN_PASSWORD to a password of at least ${String(MIN_LENGTH)} characters.`);

const { hash, salt } = await hashSecret(password);
// Both are base64 (A–Z, a–z, 0–9, +, /, =), so they cannot break out of the SQL quotes.
if (!/^[A-Za-z0-9+/=]+$/.test(hash + salt)) stop('Unexpected hash output.');
// An existing account keeps its last sign-in; a new password lifts any lock-out.
// The role is one of two fixed words, checked above.
const sql = `INSERT INTO admins (username, password_hash, salt, failed_attempts, locked_until, role) VALUES ('${username}', '${hash}', '${salt}', 0, NULL, '${role ?? 'staff'}') ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, salt = excluded.salt, failed_attempts = 0, locked_until = NULL${role === undefined ? '' : ', role = excluded.role'}`;

// wrangler's own entry point, run by this Node: no shell, so the SQL needs no shell quoting on any platform.
const wrangler = join(dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const run = spawnSync(process.execPath, [wrangler, 'd1', 'execute', DATABASE, `--${where}`, '--command', sql], {
  stdio: ['inherit', 'ignore', 'inherit'],
});
if (run.error) stop(`Could not run wrangler: ${run.error.message}`);
if (run.status !== 0) stop(`wrangler failed (exit ${String(run.status)}).`);
console.log(`The password of "${username}" is set in the ${where} database.`);
