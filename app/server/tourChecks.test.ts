// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { setDemoNowStmt } from './clock';
import type { Env } from './env';
import { ensureSeeded } from './seed';
import { call, makeTestEnv, signInAdmin, signInVendor } from './testing';
import { DEFAULT_TOUR } from '../src/domain/tour';
import type { BookingRequest } from '../src/domain/types';
import type { AdminOverview, TourCheck, VendorMe } from '../src/shared/api';

let env: Env;
let dispose: () => Promise<void>;
const TUESDAY = '2026-12-08T03:00:00.000Z';
const BOOKING = { date: '2026-12-13', slot: '08:30', groupSize: 6, contactName: 'Sarah', contact: 'sarah@example.com', dietNote: '' };
const TOUR = { ...DEFAULT_TOUR, stops: [{ stallId: 's01', note: { en: 'Phở', vi: 'Phở' } }, { stallId: 's05', note: { en: 'Bánh mì', vi: 'Bánh mì' } }] };

beforeEach(async () => {
  ({ env, dispose } = await makeTestEnv());
  await ensureSeeded(env);
  await env.DB.batch([
    setDemoNowStmt(env.DB, TUESDAY),
    env.DB.prepare("UPDATE settings SET value = ? WHERE key = 'tour'").bind(JSON.stringify(TOUR)),
  ]);
});
afterEach(async () => { await dispose(); });

const outbox = async () => (await env.DB.prepare('SELECT channel, recipient, text FROM outbox ORDER BY created_at, rowid').all<{ channel: string; recipient: string; text: string }>()).results;

test('H7: the association asks every stop, vendors answer by tap or by text, and confirming tells the stops and the visitor', async () => {
  const made: BookingRequest = await (await call(env, 'POST', '/api/bookings', { body: BOOKING })).json();
  const admin = await signInAdmin(env);

  const asked = await call(env, 'POST', `/api/admin/bookings/${made.id}/ask-stalls`, { cookie: admin });
  expect(asked.status).toBe(200);
  const { checks }: { checks: TourCheck[] } = await asked.json();
  expect(checks.map((c) => [c.stallId, c.answer])).toEqual([['s01', null], ['s05', null]]);
  expect((await outbox()).filter((m) => m.recipient === 'zalo-sim-s01')[0]?.text)
    .toBe('Hội hỏi: ngày 13/12, khoảng 08:30–11:30, đoàn tour 6 khách ghé quán. Quán tiếp được mà vẫn đủ phần cho khách quen không ạ? Trả lời CÓ hoặc KHÔNG.');
  // Asking again does not ask twice.
  await call(env, 'POST', `/api/admin/bookings/${made.id}/ask-stalls`, { cookie: admin });
  expect((await outbox()).filter((m) => m.recipient === 'zalo-sim-s01')).toHaveLength(1);

  // Stall 1 taps on /vendor; stall 5 answers "không" by text, as from a basic phone.
  const v1 = await signInVendor(env, 's01');
  const me1: VendorMe = await (await call(env, 'GET', '/api/vendor/me', { cookie: v1 })).json();
  expect(me1.checks).toEqual([expect.objectContaining({ date: '2026-12-13', slot: '08:30', groupSize: 6 })]);
  expect(me1.notices?.[0]?.text).toContain('Trả lời CÓ hoặc KHÔNG');
  expect((await call(env, 'POST', `/api/vendor/tour-checks/${me1.checks![0]!.id}`, { cookie: v1, body: { answer: 'yes' } })).status).toBe(200);
  const v5 = await signInVendor(env, 's05');
  const reply: { reply: string } = await (await call(env, 'POST', '/api/vendor/messages', { cookie: v5, body: { text: 'không ạ' } })).json();
  expect(reply.reply).toBe('Đã ghi: quán KHÔNG tiếp được đoàn ngày 13/12 (6 khách). Hội sẽ sắp xếp quán khác.');

  const overview: AdminOverview = await (await call(env, 'GET', '/api/admin/overview', { cookie: admin })).json();
  expect(overview.tourChecks.map((c) => [c.stallId, c.answer])).toEqual([['s01', 'yes'], ['s05', 'no']]);
  expect(overview.outbox.filter((m) => m.recipient === 'association').map((m) => m.text)).toEqual(expect.arrayContaining([
    'Quán #1 trả lời đoàn ngày 13/12 (6 khách): TIẾP ĐƯỢC.',
    'Quán #5 trả lời đoàn ngày 13/12 (6 khách): KHÔNG tiếp được.',
  ]));

  await call(env, 'POST', `/api/admin/bookings/${made.id}`, { cookie: admin, body: { status: 'confirmed' } });
  const sent = await outbox();
  expect(sent.filter((m) => m.recipient === 'zalo-sim-s01').at(-1)?.text).toMatch(/^Hội đã chốt: ngày 13\/12, khoảng 08:30–11:30, đoàn 6 khách/);
  const visitor = sent.find((m) => m.recipient === 'sarah@example.com');
  expect(visitor?.channel).toBe('email');
  expect(visitor?.text).toMatch(/^StreetBite: your walking tour on 13\/12 at 08:30 for 6 is confirmed\. Pay 5400k in cash/);
  expect(visitor?.text).toContain(`/tour/requests/${made.id}`);
  // A vendor's late answer finds nothing open once the request is decided.
  expect((await call(env, 'POST', '/api/vendor/messages', { cookie: v5, body: { text: 'có' } })).status).toBe(200);
});

test('declining tells the stops that were asked, and the visitor by SMS', async () => {
  const made: BookingRequest = await (await call(env, 'POST', '/api/bookings', { body: { ...BOOKING, contact: '+84 901 234 567' } })).json();
  const admin = await signInAdmin(env);
  await call(env, 'POST', `/api/admin/bookings/${made.id}/ask-stalls`, { cookie: admin });
  await call(env, 'POST', `/api/admin/bookings/${made.id}`, { cookie: admin, body: { status: 'declined' } });
  const sent = await outbox();
  expect(sent.filter((m) => m.text.startsWith('Đoàn tour ngày 13/12 (6 khách) không đi nữa')).map((m) => m.recipient)).toEqual(['zalo-sim-s01', 'zalo-sim-s05']);
  expect(sent.find((m) => m.recipient === '+84 901 234 567')).toMatchObject({ channel: 'sms' });
  // Undoing to "pending" sends nothing new.
  const before = (await outbox()).length;
  await call(env, 'POST', `/api/admin/bookings/${made.id}`, { cookie: admin, body: { status: 'pending' } });
  expect(await outbox()).toHaveLength(before);
});

test('a vendor can answer only their own stall\'s open question; "có" with nothing asked gets the usual help', async () => {
  const made: BookingRequest = await (await call(env, 'POST', '/api/bookings', { body: BOOKING })).json();
  const admin = await signInAdmin(env);
  const { checks }: { checks: TourCheck[] } = await (await call(env, 'POST', `/api/admin/bookings/${made.id}/ask-stalls`, { cookie: admin })).json();
  const other = await signInVendor(env, 's02');
  expect((await call(env, 'POST', `/api/vendor/tour-checks/${checks[0]!.id}`, { cookie: other, body: { answer: 'yes' } })).status).toBe(404);
  const reply: { reply: string } = await (await call(env, 'POST', '/api/vendor/messages', { cookie: other, body: { text: 'có' } })).json();
  expect(reply.reply).toBe('Hội chưa hỏi gì đang chờ trả lời. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.');
  expect((await call(env, 'POST', `/api/vendor/tour-checks/${checks[0]!.id}`, { body: { answer: 'yes' } })).status).toBe(401);
});

test('approving or rejecting a stall registration texts the vendor who asked', async () => {
  const reg = { stallName: 'Xôi Cô Lan', ownerName: 'Lan', phone: '0912 345 678', address: '5 Hàng Bè', foodKind: 'noodles', hours: '6h đến 10h', consentListing: true, allowOwnerPhotos: false };
  expect((await call(env, 'POST', '/api/registrations', { body: reg })).status).toBe(201);
  const admin = await signInAdmin(env);
  const overview: AdminOverview = await (await call(env, 'GET', '/api/admin/overview', { cookie: admin })).json();
  await call(env, 'POST', `/api/admin/registrations/${overview.registrations[0]!.id}/approve`, { cookie: admin });
  expect((await outbox()).find((m) => m.recipient === '0912 345 678')).toMatchObject({
    channel: 'sms', text: expect.stringContaining('StreetBite: Hội ẩm thực đã nhận quán Xôi Cô Lan.') as unknown,
  });
});
