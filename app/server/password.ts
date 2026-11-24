// No imports: scripts/set-admin-password.ts runs this file in Node, so it uses only WebCrypto.

const ITERATIONS = 100_000; // the most Cloudflare Workers allow for PBKDF2
const SALT_BYTES = 16;
const KEY_BITS = 256;

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(text: string): Uint8Array {
  const s = atob(text);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

async function derive(secret: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    key,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

/** PBKDF2-SHA256 of `secret`; a fresh random salt unless one is given. Both values are base64. */
export async function hashSecret(secret: string, saltB64?: string): Promise<{ hash: string; salt: string }> {
  const salt = saltB64 === undefined ? crypto.getRandomValues(new Uint8Array(SALT_BYTES)) : fromBase64(saltB64);
  return { hash: toBase64(await derive(secret, salt)), salt: toBase64(salt) };
}

/** True when `secret` hashes to `hash` with `salt`. Compares in constant time; malformed input is false. */
export async function verifySecret(secret: string, hash: string, salt: string): Promise<boolean> {
  let expected: Uint8Array;
  let actual: Uint8Array;
  try {
    expected = fromBase64(hash);
    actual = await derive(secret, fromBase64(salt));
  } catch {
    return false;
  }
  let diff = expected.length ^ actual.length;
  // Past the end of a shorter `expected`, the read is undefined, which XOR treats as 0.
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}
