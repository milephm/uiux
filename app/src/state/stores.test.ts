import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fixtureDish as dishById } from '../fixtures/lookup';
import { readJson } from './storage';
import { useOrder, useService, useSaved } from './stores';
import { resetAllStores } from './reset';

beforeEach(() => { localStorage.clear(); resetAllStores(); });
const t = new Date('2026-11-23T00:40:00Z');

test('a vendor message sets the status and returns the reply', () => {
  const reply = useService.getState().receiveMessage('s02', ' Hết hàng ', t);
  expect(reply).toBe('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.');
  expect(useService.getState().updates).toEqual([{ stallId: 's02', status: 'sold_out', at: t.toISOString(), source: 'vendor' }]);
  expect(JSON.parse(localStorage.getItem('streetbite.v1.statusUpdates')!)).toHaveLength(1);
});

test('unknown messages change nothing; corrections are queued', () => {
  const s = useService.getState();
  expect(s.receiveMessage('s02', 'alo', t)).toMatch(/^Chưa hiểu/);
  expect(useService.getState().updates).toEqual([]);
  s.receiveMessage('s01', 'Sửa: phở bò 50k', t);
  expect(useService.getState().corrections).toMatchObject([{ stallId: 's01', text: 'phở bò 50k', source: 'regular', status: 'pending' }]);
});

test('visitor reports are trimmed, capped and never blank', () => {
  const s = useService.getState();
  s.reportWrongInfo('s01', 'pho-bo', '   ', t);
  s.reportWrongInfo('s01', 'pho-bo', 'x'.repeat(400), t);
  const cs = useService.getState().corrections;
  expect(cs).toHaveLength(1);
  expect(cs[0]).toMatchObject({ source: 'visitor', dishId: 'pho-bo' });
  expect(cs[0].text).toHaveLength(280);
});

test('bookings start pending and can be resolved', () => {
  const b = useService.getState().submitBooking({ date: '2026-11-24', slot: '08:30', groupSize: 6, contactName: 'Mai', contact: 'a@b.co', dietNote: '' }, t);
  expect(b.status).toBe('pending');
  useService.getState().resolveBooking(b.id, 'confirmed');
  expect(useService.getState().bookings[0].status).toBe('confirmed');
});

test('an order belongs to one stall', () => {
  const o = useOrder.getState();
  expect(o.add(dishById('bun-cha')!)).toBe('added');
  expect(o.add(dishById('bun-cha')!)).toBe('added');
  expect(useOrder.getState().lines).toEqual([{ dishId: 'bun-cha', qty: 2, optionIds: [] }]);
  expect(o.add(dishById('pho-bo')!)).toBe('other_stall');
  expect(useOrder.getState().stallId).toBe('s07');
  o.replaceWith(dishById('pho-bo')!);
  expect(useOrder.getState()).toMatchObject({ stallId: 's01', lines: [{ dishId: 'pho-bo', qty: 1, optionIds: [] }] });
  o.setQty('pho-bo', 12);
  expect(useOrder.getState().lines[0].qty).toBe(9);
  o.setQty('pho-bo', 0);
  expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [] });
});

test('malformed storage falls back to defaults', () => {
  localStorage.setItem('streetbite.v1.saved', '{not json');
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
  localStorage.setItem('streetbite.v1.saved', '"a string"');
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
});

test('storage that throws does not break the stores', () => {
  const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
  const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
  expect(() => useSaved.getState().toggle('s01')).not.toThrow();
  expect(useSaved.getState().isSaved('s01')).toBe(true);
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
  set.mockRestore(); get.mockRestore();
});

test('corrections from vendor messages have no category; visitor reports keep theirs', () => {
  useService.getState().receiveMessage('s01', 'Sửa: phở bò 50k', t);
  useService.getState().reportWrongInfo('s01', undefined, 'wrong hours', t, 'hours');
  const [vendor, visitor] = useService.getState().corrections;
  expect(vendor).not.toHaveProperty('category');
  expect(visitor).toMatchObject({ category: 'hours', text: 'wrong hours' });
});

test('ids work where crypto.randomUUID is unavailable (insecure origins)', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
  try {
    const s = useService.getState();
    s.receiveMessage('s01', 'Sửa: phở bò 50k', t);
    s.reportWrongInfo('s01', 'pho-bo', 'wrong price', t);
    s.submitBooking({ date: '2026-11-24', slot: '08:30', groupSize: 6, contactName: 'Mai', contact: 'a@b.co', dietNote: '' }, t);
    const { corrections, bookings } = useService.getState();
    const ids = [...corrections.map((c) => c.id), ...bookings.map((b) => b.id)];
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('ids still work with no crypto at all', () => {
  vi.stubGlobal('crypto', undefined);
  try {
    useService.getState().reportWrongInfo('s01', undefined, 'a', t);
    useService.getState().reportWrongInfo('s01', undefined, 'b', t);
    const [a, b] = useService.getState().corrections;
    expect(a.id).not.toBe(b.id);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('resetAllStores also clears the filter chips', async () => {
  const { useFilters } = await import('./useFilters');
  useFilters.getState().toggle('openNow');
  resetAllStores();
  expect(useFilters.getState().filters).toEqual({ openNow: false, fitsMe: false, under50: false });
});

describe('C15: a stored order that does not make sense falls back to the empty order', () => {
  const load = async (stored: unknown) => {
    localStorage.setItem('streetbite.v1.order', JSON.stringify(stored));
    vi.resetModules();
    const mod = await import('./stores');
    return mod.useOrder.getState();
  };
  const line = { dishId: 'pho-bo', qty: 2, optionIds: [] };

  test('a well-formed order is kept', async () => {
    expect(await load({ stallId: 's01', lines: [line] })).toMatchObject({ stallId: 's01', lines: [line] });
    expect(await load({ stallId: null, lines: [] })).toMatchObject({ stallId: null, lines: [] });
  });

  test.each([
    ['quantity 0', { stallId: 's01', lines: [{ ...line, qty: 0 }] }],
    ['quantity 10', { stallId: 's01', lines: [{ ...line, qty: 10 }] }],
    ['fractional quantity', { stallId: 's01', lines: [{ ...line, qty: 1.5 }] }],
    ['negative quantity', { stallId: 's01', lines: [{ ...line, qty: -1 }] }],
    ['NaN quantity', { stallId: 's01', lines: [{ ...line, qty: null }] }],
    ['lines without a stall', { stallId: null, lines: [line] }],
    ['a stall without lines', { stallId: 's01', lines: [] }],
  ])('%s', async (_name, stored) => {
    expect(await load(stored)).toMatchObject({ stallId: null, lines: [] });
  });
});
