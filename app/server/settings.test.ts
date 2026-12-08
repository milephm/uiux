// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { DEFAULT_TOUR } from '../src/domain/tour';
import type { Env } from './env';
import { DEFAULT_USD_RATE, readTour, readUsdRate } from './settings';
import { makeTestEnv } from './testing';

let env: Env;
let dispose: () => Promise<void>;

beforeEach(async () => { ({ env, dispose } = await makeTestEnv()); });
afterEach(async () => { await dispose(); });

const put = (key: string, value: string) =>
  env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, value).run();

test('readTour returns DEFAULT_TOUR when the setting is missing', async () => {
  expect(await readTour(env.DB)).toEqual(DEFAULT_TOUR);
});
test('readTour returns a stored valid tour', async () => {
  const tour = { ...DEFAULT_TOUR, price: 750, maxGroup: 6 };
  await put('tour', JSON.stringify(tour));
  expect(await readTour(env.DB)).toEqual(tour);
});
test('readTour falls back on garbage JSON and on JSON that is not a tour', async () => {
  await put('tour', '{not json');
  expect(await readTour(env.DB)).toEqual(DEFAULT_TOUR);
  await put('tour', JSON.stringify({ title: 'x' }));
  expect(await readTour(env.DB)).toEqual(DEFAULT_TOUR);
});
test('readUsdRate defaults to 26000 and reads 25500 when set; "0" and "abc" give 26000', async () => {
  expect(DEFAULT_USD_RATE).toBe(26000);
  expect(await readUsdRate(env.DB)).toBe(26000);
  await put('usd_rate', '25500');
  expect(await readUsdRate(env.DB)).toBe(25500);
  for (const bad of ['0', 'abc', '-5']) {
    await put('usd_rate', bad);
    expect(await readUsdRate(env.DB)).toBe(26000);
  }
});
