// @vitest-environment node
import { expect, test } from 'vitest';
import { hashSecret, verifySecret } from './password';

test('a hash verifies with the right secret and not with another', async () => {
  const { hash, salt } = await hashSecret('482913');
  expect(await verifySecret('482913', hash, salt)).toBe(true);
  expect(await verifySecret('482914', hash, salt)).toBe(false);
});
test('two hashes of one secret differ (random salt)', async () => {
  expect((await hashSecret('x')).hash).not.toBe((await hashSecret('x')).hash);
});
test('a given salt gives the same hash; the hash is 32 bytes and the salt 16, both base64', async () => {
  const first = await hashSecret('482913');
  const again = await hashSecret('482913', first.salt);
  expect(again).toEqual(first);
  expect(atob(first.hash)).toHaveLength(32);
  expect(atob(first.salt)).toHaveLength(16);
});
test('a malformed hash or salt verifies as false instead of throwing', async () => {
  const { hash, salt } = await hashSecret('482913');
  expect(await verifySecret('482913', 'not base64!', salt)).toBe(false);
  expect(await verifySecret('482913', hash, 'not base64!')).toBe(false);
  expect(await verifySecret('482913', hash.slice(0, 20), salt)).toBe(false);
  expect(await verifySecret('', hash, salt)).toBe(false);
});
