// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const DIR = join(process.cwd(), 'migrations');

// `wrangler d1 migrations apply` appends its own bookkeeping INSERT to the file's text:
// without a closing semicolon the last statement runs into it and the whole migration fails.
test('every migration ends with a semicolon, so wrangler can apply it', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
  expect(files.length).toBeGreaterThan(3);
  for (const file of files) {
    expect(readFileSync(join(DIR, file), 'utf8').trimEnd().endsWith(';'), file).toBe(true);
  }
});
