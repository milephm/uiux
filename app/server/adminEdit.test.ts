// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin, signInVendor } from './testing';
import { dishSlug } from './db';
import type { Dish, Stall } from '../src/domain/types';
import type { AdminCorrection, AdminDish, AdminOverview, AdminStall, ApiErrorBody, Snapshot } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;
let admin: string;

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  admin = await signInAdmin(env);
});
afterEach(async () => {
  await dispose();
});

const CONFLICT_EDIT = 'Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp.';
const NUMBER_TAKEN = 'Số quán này đã có.';
const DEMO_NOW = '2026-11-23T00:40:00.000Z';

type ErrorWithFields = ApiErrorBody['error'] & { fields?: Record<string, string> };

async function errorOf(res: Response): Promise<ErrorWithFields> {
  const body: { error: ErrorWithFields } = await res.json();
  return body.error;
}
async function count(sql: string, ...args: unknown[]): Promise<number> {
  const row = await env.DB.prepare(sql).bind(...args).first<{ n: number }>();
  return row?.n ?? 0;
}
async function overview(): Promise<AdminOverview> {
  const res = await call(env, 'GET', '/api/admin/overview', { cookie: admin });
  expect(res.status).toBe(200);
  return res.json();
}
async function snapshot(): Promise<Snapshot> {
  return (await call(env, 'GET', '/api/snapshot')).json();
}
async function dishOf(id: string): Promise<AdminDish> {
  return (await overview()).dishes.find((d) => d.id === id)!;
}
async function stallOf(id: string): Promise<AdminStall> {
  return (await overview()).stalls.find((s) => s.id === id)!;
}
function put(path: string, body: unknown): Promise<Response> {
  return call(env, 'PUT', path, { cookie: admin, body });
}
function post(path: string, body: unknown): Promise<Response> {
  return call(env, 'POST', path, { cookie: admin, body });
}
function strip(row: AdminDish): Dish;
function strip(row: AdminStall): Stall;
function strip(row: AdminDish | AdminStall): Dish | Stall {
  const { updatedAt: _u, ...rest } = row;
  if ('hasPin' in rest) {
    const { hasPin: _h, ...stall } = rest;
    return stall;
  }
  return rest;
}
async function addCorrection(id: string, stallId: string, dishId: string | null, status: AdminCorrection['status'] = 'pending'): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO corrections (id, stall_id, dish_id, text, category, source, status, created_at) VALUES (?, ?, ?, 'Giá nay 55k', 'price', 'visitor', ?, ?)",
  ).bind(id, stallId, dishId, status, DEMO_NOW).run();
}
/** Everything a failed save must leave alone. */
async function state(): Promise<{ version: number; stalls: string; dishes: string; corrections: string; senders: number }> {
  const all = (sql: string) => env.DB.prepare(sql).all().then((r) => JSON.stringify(r.results));
  return {
    version: (await snapshot()).version,
    stalls: await all('SELECT * FROM stalls ORDER BY id'),
    dishes: await all('SELECT * FROM dishes ORDER BY id'),
    corrections: await all('SELECT * FROM corrections ORDER BY id'),
    senders: await count('SELECT COUNT(*) AS n FROM zalo_senders'),
  };
}
function newStall(number: number, extra: Partial<Stall> = {}): Omit<Stall, 'id'> {
  return {
    number, name: 'Bún riêu Cô Nga', ownerTerm: 'cô',
    kind: { en: 'Crab noodle soup', vi: 'Bún riêu' }, art: 'bowl',
    landmark: { en: 'By the tree', vi: 'Cạnh gốc cây' },
    geo: { lat: 21.03, lng: 105.85 },
    pattern: { opens: '06:00', usuallyEndsBy: '10:00', untilSoldOut: true },
    busyHours: [7], cashOnly: true, extras: [], allowOwnerPhotos: false, listed: true,
    dataConfirmedOn: '2026-11-20', ...extra,
  };
}
function newDish(stallId: string, nameVi: string): Omit<Dish, 'id'> {
  return {
    stallId, nameVi, sayIt: 'boon chah', desc: { en: 'Grilled pork with noodles', vi: 'Bún chả' },
    price: { min: 40, max: 50, confirmedOn: '2026-11-20' }, spice: 1,
    ingredients: [{ vi: 'bún', en: 'rice noodles' }], contains: [], mayContain: [], removable: [],
    options: [], availability: 'daily', howToEat: [], listed: true,
  };
}

describe('saving a dish', () => {
  test('saving a dish price changes what the snapshot gives visitors', async () => {
    const before = await dishOf('pho-bo');
    const res = await put('/api/admin/dishes/pho-bo', {
      dish: { ...strip(before), price: { ...before.price, min: 55, max: 55 } }, expectedUpdatedAt: before.updatedAt,
    });
    expect(res.status).toBe(200);
    const { dish }: { dish: AdminDish } = await res.json();
    expect(dish.price).toMatchObject({ min: 55, max: 55 });
    expect(dish.updatedAt).not.toBe(before.updatedAt);
    expect(Number.isNaN(Date.parse(dish.updatedAt))).toBe(false);
    const snap = await snapshot();
    expect(snap.dishes.find((d) => d.id === 'pho-bo')!.price).toMatchObject({ min: 55, max: 55 });
    expect(snap.version).toBe(2);
    expect(await dishOf('pho-bo')).toEqual(dish);
  });

  test("the stall's own confirmation survives a price edit but not a change of what is in the dish", async () => {
    await env.DB.prepare("UPDATE dishes SET doc = json_set(doc, '$.stallConfirmedOn', '2026-11-20') WHERE id = 'pho-bo'").run();
    let before = await dishOf('pho-bo');
    expect(before.stallConfirmedOn).toBe('2026-11-20');
    const priced = await put('/api/admin/dishes/pho-bo', { dish: { ...strip(before), price: { ...before.price, min: 55, max: 55 } }, expectedUpdatedAt: before.updatedAt });
    expect(((await priced.json()) as { dish: AdminDish }).dish.stallConfirmedOn).toBe('2026-11-20');
    before = await dishOf('pho-bo');
    const shrimp = await put('/api/admin/dishes/pho-bo', { dish: { ...strip(before), mayContain: [...before.mayContain, 'shellfish'] }, expectedUpdatedAt: before.updatedAt });
    expect(shrimp.status).toBe(200);
    expect(((await shrimp.json()) as { dish: AdminDish }).dish).not.toHaveProperty('stallConfirmedOn');
    expect((await snapshot()).dishes.find((d) => d.id === 'pho-bo')).not.toHaveProperty('stallConfirmedOn');
  });

  test('saving with resolvesCorrectionId approves the correction in the same step', async () => {
    await addCorrection('c1', 's01', 'pho-bo');
    const before = await dishOf('pho-bo');
    const res = await put('/api/admin/dishes/pho-bo', {
      dish: { ...strip(before), price: { ...before.price, min: 55, max: 55 } }, expectedUpdatedAt: before.updatedAt, resolvesCorrectionId: 'c1',
    });
    expect(res.status).toBe(200);
    const c1 = (await overview()).corrections.find((c) => c.id === 'c1')!;
    expect(c1.status).toBe('approved');
    expect(c1.resolvedBy).toBe('hoi');
    expect(Number.isNaN(Date.parse(c1.resolvedAt!))).toBe(false);
    expect((await snapshot()).version).toBe(2);
  });

  test('a correction of another stall, or one already decided, makes the whole save fail and writes nothing', async () => {
    await addCorrection('other-stall', 's02', 'banh-mi-chay');
    await addCorrection('other-dish', 's01', 'pho-ga');
    await addCorrection('decided', 's01', 'pho-bo', 'rejected');
    const before = await dishOf('pho-bo');
    const was = await state();
    for (const id of ['other-stall', 'other-dish', 'decided', 'missing', 42]) {
      const res = await put('/api/admin/dishes/pho-bo', {
        dish: { ...strip(before), price: { ...before.price, min: 55, max: 55 } }, expectedUpdatedAt: before.updatedAt, resolvesCorrectionId: id,
      });
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe('invalid');
    }
    expect(await state()).toEqual(was);
    expect((await dishOf('pho-bo')).price).toEqual(before.price);
  });

  test('Review Focus 4: an invalid dish is refused with field errors and nothing is written', async () => {
    const before = await dishOf('pho-bo');
    const was = await state();
    const res = await put('/api/admin/dishes/pho-bo', {
      dish: { ...strip(before), price: { ...before.price, min: 60, max: 50 } }, expectedUpdatedAt: before.updatedAt,
    });
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('invalid');
    expect(error.fields).toHaveProperty(['price.max']);
    expect(error.message).toBe(error.fields!['price.max']);
    expect(await state()).toEqual(was);
  });

  test('a stale expectedUpdatedAt is a conflict', async () => {
    const before = await dishOf('pho-bo');
    const doc = { ...strip(before), price: { ...before.price, min: 55, max: 55 } };
    expect((await put('/api/admin/dishes/pho-bo', { dish: doc, expectedUpdatedAt: before.updatedAt })).status).toBe(200);
    const was = await state();
    const res = await put('/api/admin/dishes/pho-bo', { dish: { ...doc, sayIt: 'pho' }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(409);
    expect(await errorOf(res)).toEqual({ code: 'conflict', message: CONFLICT_EDIT });
    expect(await state()).toEqual(was);
  });

  test('a dish cannot be moved to another stall, and the path id wins over the body id', async () => {
    const before = await dishOf('pho-bo');
    const was = await state();
    const moved = await put('/api/admin/dishes/pho-bo', { dish: { ...strip(before), stallId: 's02' }, expectedUpdatedAt: before.updatedAt });
    expect(moved.status).toBe(400);
    expect((await errorOf(moved)).fields).toHaveProperty(['stallId']);
    expect(await state()).toEqual(was);

    const renamed = await put('/api/admin/dishes/pho-bo', { dish: { ...strip(before), id: 'pho-ga', sayIt: 'fuh' }, expectedUpdatedAt: before.updatedAt });
    expect(renamed.status).toBe(200);
    expect(((await renamed.json()) as { dish: AdminDish }).dish.id).toBe('pho-bo');
    expect((await dishOf('pho-bo')).sayIt).toBe('fuh');
    expect((await dishOf('pho-ga')).sayIt).toBe('fuh gah');
  });

  test('two new dishes named "Bún chả" get ids after the one already there; a fresh name starts without a suffix', async () => {
    // The fixtures already have `bun-cha` at s07.
    const first = await post('/api/admin/dishes', { dish: newDish('s07', 'Bún chả') });
    expect(first.status).toBe(201);
    const second = await post('/api/admin/dishes', { dish: newDish('s07', 'Bún  Chả ') });
    expect(second.status).toBe(201);
    expect(((await first.json()) as { dish: AdminDish }).dish.id).toBe('bun-cha-2');
    expect(((await second.json()) as { dish: AdminDish }).dish.id).toBe('bun-cha-3');

    const a = await post('/api/admin/dishes', { dish: { ...newDish('s01', 'Bún riêu'), id: 'ignored' } });
    const b = await post('/api/admin/dishes', { dish: newDish('s01', 'Bún riêu') });
    const { dish } = (await a.json()) as { dish: AdminDish };
    expect(dish.id).toBe('bun-rieu');
    expect(typeof dish.updatedAt).toBe('string');
    expect(((await b.json()) as { dish: AdminDish }).dish.id).toBe('bun-rieu-2');

    const snap = await snapshot();
    expect(snap.dishes.map((d) => d.id)).toEqual(expect.arrayContaining(['bun-cha-2', 'bun-cha-3', 'bun-rieu', 'bun-rieu-2']));
    expect(snap.version).toBe(5);
  });

  test('a new dish needs a stall that exists', async () => {
    const was = await state();
    const res = await post('/api/admin/dishes', { dish: newDish('s99', 'Bún chả') });
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('invalid');
    expect(error.fields).toHaveProperty(['stallId']);
    expect(await state()).toEqual(was);
  });
});

describe('dishSlug', () => {
  test('folds Vietnamese to a url-safe id', () => {
    expect(dishSlug('Bún chả')).toBe('bun-cha');
    expect(dishSlug('  Phở  Bò ')).toBe('pho-bo');
    expect(dishSlug('Đậu phụ (rán)!')).toBe('dau-phu-ran');
    expect(dishSlug('Cà phê – trứng')).toBe('ca-phe-trung');
    expect(dishSlug('Chè 3 màu')).toBe('che-3-mau');
  });
});

describe('saving a stall', () => {
  test('a new stall gets id s09, a Zalo sender row and appears in the snapshot; a taken number is a conflict', async () => {
    const res = await post('/api/admin/stalls', { stall: { ...newStall(9), id: 'ignored' } });
    expect(res.status).toBe(201);
    const { stall }: { stall: AdminStall } = await res.json();
    expect(stall).toMatchObject({ id: 's09', number: 9, hasPin: false });
    expect(typeof stall.updatedAt).toBe('string');
    expect(await count("SELECT COUNT(*) AS n FROM zalo_senders WHERE sender_id = 'zalo-sim-s09' AND stall_id = 's09'")).toBe(1);
    const snap = await snapshot();
    expect(snap.stalls.find((s) => s.id === 's09')).toMatchObject({ number: 9, name: 'Bún riêu Cô Nga' });
    expect(snap.version).toBe(2);

    const was = await state();
    const taken = await post('/api/admin/stalls', { stall: newStall(7) });
    expect(taken.status).toBe(409);
    expect(await errorOf(taken)).toEqual({ code: 'conflict', message: NUMBER_TAKEN });
    expect(await state()).toEqual(was);
  });

  test('a stall can change its number unless another stall has it; the path id wins over the body id', async () => {
    const before = await stallOf('s05');
    const was = await state();
    const taken = await put('/api/admin/stalls/s05', { stall: { ...strip(before), number: 7 }, expectedUpdatedAt: before.updatedAt });
    expect(taken.status).toBe(409);
    expect(await errorOf(taken)).toEqual({ code: 'conflict', message: NUMBER_TAKEN });
    expect(await state()).toEqual(was);

    const res = await put('/api/admin/stalls/s05', { stall: { ...strip(before), id: 's01', number: 6 }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(200);
    const { stall }: { stall: AdminStall } = await res.json();
    expect(stall).toMatchObject({ id: 's05', number: 6 });
    expect((await stallOf('s01')).number).toBe(1);
    expect((await snapshot()).stalls.find((s) => s.id === 's05')!.number).toBe(6);
    // Keeping its own number is not a clash.
    const again = await put('/api/admin/stalls/s05', { stall: { ...strip(stall), name: 'Cơm chay Mai' }, expectedUpdatedAt: stall.updatedAt });
    expect(again.status).toBe(200);
  });

  test('a stale stall save is a conflict, and a stall correction can be approved by the save', async () => {
    await addCorrection('c2', 's05', null);
    const before = await stallOf('s05');
    const ok = await put('/api/admin/stalls/s05', { stall: { ...strip(before), cashOnly: false }, expectedUpdatedAt: before.updatedAt, resolvesCorrectionId: 'c2' });
    expect(ok.status).toBe(200);
    expect((await overview()).corrections.find((c) => c.id === 'c2')).toMatchObject({ status: 'approved', resolvedBy: 'hoi' });
    const was = await state();
    const stale = await put('/api/admin/stalls/s05', { stall: { ...strip(before), cashOnly: true }, expectedUpdatedAt: before.updatedAt });
    expect(stale.status).toBe(409);
    expect(await errorOf(stale)).toEqual({ code: 'conflict', message: CONFLICT_EDIT });
    expect(await state()).toEqual(was);
  });

  test('unlisting a stall removes it and its dishes from the snapshot but keeps them in the overview', async () => {
    const before = await stallOf('s01');
    const res = await put('/api/admin/stalls/s01', { stall: { ...strip(before), listed: false }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(200);
    const snap = await snapshot();
    expect(snap.stalls.some((s) => s.id === 's01')).toBe(false);
    expect(snap.dishes.some((d) => d.stallId === 's01')).toBe(false);
    const view = await overview();
    expect(view.stalls.find((s) => s.id === 's01')!.listed).toBe(false);
    expect(view.dishes.filter((d) => d.stallId === 's01').map((d) => d.id)).toEqual(['pho-bo', 'pho-ga']);
  });

  test('an invalid stall is refused with field errors and nothing is written', async () => {
    const before = await stallOf('s05');
    const was = await state();
    const res = await put('/api/admin/stalls/s05', { stall: { ...strip(before), pattern: { ...before.pattern, opens: '25:00' } }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('invalid');
    expect(error.fields).toHaveProperty(['pattern.opens']);
    const created = await post('/api/admin/stalls', { stall: newStall(0) });
    expect(created.status).toBe(400);
    expect((await errorOf(created)).fields).toHaveProperty(['number']);
    expect(await state()).toEqual(was);
  });
});

describe('Review Focus 4: sloppy or hostile bodies', () => {
  test('a missing or non-object document, a bad expectedUpdatedAt and an unknown id get a 4xx and write nothing', async () => {
    const dish = strip(await dishOf('pho-bo'));
    const stall = strip(await stallOf('s05'));
    const updatedAt = (await dishOf('pho-bo')).updatedAt;
    const stallUpdatedAt = (await stallOf('s05')).updatedAt;
    const was = await state();
    const cases: [string, string, unknown, number][] = [
      ['POST', '/api/admin/stalls', {}, 400],
      ['POST', '/api/admin/stalls', { stall: 'nope' }, 400],
      ['POST', '/api/admin/stalls', { stall: [1, 2] }, 400],
      ['POST', '/api/admin/stalls', { stall: null }, 400],
      ['POST', '/api/admin/dishes', {}, 400],
      ['POST', '/api/admin/dishes', { dish: 7 }, 400],
      ['POST', '/api/admin/dishes', { dish: { nameVi: '!!!' } }, 400],
      ['POST', '/api/admin/dishes', '[1]', 400],
      ['PUT', '/api/admin/dishes/pho-bo', { expectedUpdatedAt: updatedAt }, 400],
      ['PUT', '/api/admin/dishes/pho-bo', { dish: 'x', expectedUpdatedAt: updatedAt }, 400],
      ['PUT', '/api/admin/dishes/pho-bo', { dish }, 400],
      ['PUT', '/api/admin/dishes/pho-bo', { dish, expectedUpdatedAt: 5 }, 400],
      ['PUT', '/api/admin/dishes/pho-bo', 'not json', 400],
      ['PUT', '/api/admin/stalls/s05', { expectedUpdatedAt: stallUpdatedAt }, 400],
      ['PUT', '/api/admin/stalls/s05', { stall: [], expectedUpdatedAt: stallUpdatedAt }, 400],
      ['PUT', '/api/admin/stalls/s05', { stall, expectedUpdatedAt: stallUpdatedAt, resolvesCorrectionId: {} }, 400],
      ['PUT', '/api/admin/dishes/no-such-dish', { dish, expectedUpdatedAt: updatedAt }, 404],
      ['PUT', '/api/admin/stalls/s99', { stall, expectedUpdatedAt: stallUpdatedAt }, 404],
      ['POST', '/api/admin/stalls/s99/pin', {}, 404],
    ];
    for (const [method, path, body, status] of cases) {
      const res = await call(env, method, path, { cookie: admin, body });
      expect(res.status, `${method} ${path} ${JSON.stringify(body)}`).toBe(status);
      const error = await errorOf(res);
      expect(error.code).toBe(status === 404 ? 'not_found' : 'invalid');
      expect(typeof error.message).toBe('string');
    }
    expect(await state()).toEqual(was);
  });
});

describe('vendor PIN', () => {
  test("a new PIN is 6 digits, signs the vendor in, replaces the old PIN and ends the stall's sessions", async () => {
    const old = await signInVendor(env, 's05', '111111');
    const other = await signInVendor(env, 's01', '222222');
    const res = await call(env, 'POST', '/api/admin/stalls/s05/pin', { cookie: admin, body: {} });
    expect(res.status).toBe(200);
    const { pin }: { pin: string } = await res.json();
    expect(pin).toMatch(/^\d{6}$/);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: old })).status).toBe(401);
    expect((await call(env, 'GET', '/api/vendor/me', { cookie: other })).status).toBe(200);
    expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '111111' } })).status).toBe(401);
    expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin } })).status).toBe(200);
    expect((await stallOf('s05')).hasPin).toBe(true);
  });

  test('a stall with no PIN yet gets one', async () => {
    expect((await stallOf('s07')).hasPin).toBe(false);
    const res = await call(env, 'POST', '/api/admin/stalls/s07/pin', { cookie: admin, body: {} });
    const { pin }: { pin: string } = await res.json();
    expect((await stallOf('s07')).hasPin).toBe(true);
    expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 7, pin } })).status).toBe(200);
  });
});

test('none of these routes work without an admin session', async () => {
  const vendor = await signInVendor(env, 's05');
  const before = await dishOf('pho-bo');
  const was = await state();
  const routes = [
    ['POST', '/api/admin/stalls', { stall: newStall(9) }],
    ['PUT', '/api/admin/stalls/s05', { stall: newStall(5), expectedUpdatedAt: 'x' }],
    ['POST', '/api/admin/dishes', { dish: newDish('s01', 'Bún riêu') }],
    ['PUT', '/api/admin/dishes/pho-bo', { dish: strip(before), expectedUpdatedAt: before.updatedAt }],
    ['POST', '/api/admin/stalls/s05/pin', {}],
  ] as const;
  for (const [method, path, body] of routes) {
    for (const cookie of [undefined, vendor]) {
      const res = await call(env, method, path, { body, cookie });
      expect(res.status).toBe(401);
      expect((await errorOf(res)).code).toBe('unauthorized');
    }
  }
  expect(await state()).toEqual(was);
  expect((await call(env, 'GET', '/api/vendor/me', { cookie: vendor })).status).toBe(200);
});

describe('photos through the back office', () => {
  const PHOTO = { src: '/photos/s01-large.webp', thumb: '/photos/s01-thumb.webp', width: 800, source: 'test image', fetchedOn: '2026-11-24' };
  const stallOf = async (id: string): Promise<AdminStall> => (await overview()).stalls.find((s) => s.id === id)!;
  const stripStall = ({ updatedAt: _u, hasPin: _h, ...doc }: AdminStall): Stall => doc;
  const putStall = (id: string, body: unknown) => call(env, 'PUT', `/api/admin/stalls/${id}`, { cookie: admin, body });

  test('a stall saved with a valid photo shows it to visitors', async () => {
    const before = await stallOf('s01');
    const res = await putStall('s01', { stall: { ...stripStall(before), photo: PHOTO }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(200);
    expect((await snapshot()).stalls.find((s) => s.id === 's01')!.photo).toEqual(PHOTO);
  });

  test('a photo address that is not a picture address is refused and nothing is saved', async () => {
    const before = await stallOf('s01');
    const res = await putStall('s01', { stall: { ...stripStall(before), photo: { ...PHOTO, src: 'http://x' } }, expectedUpdatedAt: before.updatedAt });
    expect(res.status).toBe(400);
    expect((await errorOf(res)).fields).toHaveProperty(['photo.src']);
    expect((await stallOf('s01')).updatedAt).toBe(before.updatedAt);
  });
});
