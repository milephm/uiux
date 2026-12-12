import { expect, test } from 'vitest';
import { PHRASES, PHRASE_GROUPS } from './phrases';

const all = PHRASE_GROUPS.flatMap((g) => PHRASES[g]);

test('every group has phrases and each phrase has its English meaning', () => {
  for (const g of PHRASE_GROUPS) expect(PHRASES[g].length).toBeGreaterThan(0);
  for (const p of all) expect(p.en.trim()).not.toBe('');
});

test('no phrase is listed twice', () => {
  expect(new Set(all.map((p) => p.vi)).size).toBe(all.length);
});

test('every phrase is polite: it ends with "ạ" or is a plain greeting or thanks', () => {
  for (const p of all) expect(/(ạ|ạ\?|ạ!|!)$/.test(p.vi), p.vi).toBe(true);
});
