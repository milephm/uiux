import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fixtureDish as dishById } from '../fixtures/lookup';
import { useAdmin } from './admin';
import { useBookingCache } from './bookingSync';
import { readJson } from './storage';
import { defaultSettings, readSettingsFromStorage, useMyBookings, useOrder, useSaved } from './stores';
import { resetAllStores } from './reset';

beforeEach(() => { localStorage.clear(); resetAllStores(); });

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

test('resetAllStores also clears the filters, the order and the known location', async () => {
  const { useFilters } = await import('./useFilters');
  useFilters.getState().toggle('openNow');
  useFilters.getState().toggleKind('drinks_sweets');
  useFilters.setState({ order: 'nearest', here: { lat: 21, lng: 105 } });
  resetAllStores();
  expect(useFilters.getState()).toEqual(expect.objectContaining({
    filters: { openNow: false, fitsMe: false, priceUnder: null, kinds: [], withinM: null },
    order: 'fair', here: null, locating: null, locationOff: null,
  }));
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

test('my tour requests keep each id once, are saved on the phone, and are cleared by a reset', () => {
  useMyBookings.getState().add('b1');
  useMyBookings.getState().add('b1');
  useMyBookings.getState().add('b2');
  expect(useMyBookings.getState().ids).toEqual(['b1', 'b2']);
  expect(readJson('streetbite.v2.myBookings', [], Array.isArray)).toEqual(['b1', 'b2']);
  useMyBookings.getState().remove('b1');
  expect(useMyBookings.getState().ids).toEqual(['b2']);
  resetAllStores();
  expect(useMyBookings.getState().ids).toEqual([]);
});

test('resetAllStores also clears the back-office state and the whole tour-request cache', () => {
  useAdmin.setState({ status: 'in', notice: 'x', loadFailed: true });
  useBookingCache.setState({ byId: { b1: { id: 'b1' } as never }, gone: { b2: true } });
  resetAllStores();
  expect(useAdmin.getState()).toMatchObject({ status: 'unknown', overview: null, notice: null, loadFailed: false });
  expect(useBookingCache.getState()).toMatchObject({ byId: {}, gone: {} });
});

test('keeps settings saved before appearance existed and starts on system', () => {
  localStorage.setItem('streetbite.v2.settings',
    JSON.stringify({ lang: 'vi', textSize: 'large', sunMode: true, onboarded: true }));
  expect(readSettingsFromStorage()).toEqual({ lang: 'vi', textSize: 'large', sunMode: true, onboarded: true, appearance: 'system', demoLocation: true });
});

test('falls back to the defaults when appearance is not a known value', () => {
  localStorage.setItem('streetbite.v2.settings',
    JSON.stringify({ lang: 'vi', textSize: 'large', sunMode: false, onboarded: true, appearance: 'neon' }));
  expect(readSettingsFromStorage()).toEqual(defaultSettings);
});

describe('order notes', () => {
  const dish = dishById('pho-bo')!;

  test('toggleNote adds then removes a note, keeping them in the order of the notes list', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('take_away');
    o.toggleNote('less_spicy');
    expect(useOrder.getState().notes).toEqual(['less_spicy', 'take_away']);
    o.toggleNote('take_away');
    expect(useOrder.getState().notes).toEqual(['less_spicy']);
  });
  test('"no herbs" and "extra herbs" say the opposite, so choosing one clears the other', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('no_herbs');
    o.toggleNote('extra_herbs');
    expect(useOrder.getState().notes).toEqual(['extra_herbs']);
    o.toggleNote('no_herbs');
    expect(useOrder.getState().notes).toEqual(['no_herbs']);
  });
  test('a typed note keeps its translation only while the text is the same', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.setCustomText('Extra lime');
    o.setCustomVi('Extra lime', 'Thêm chanh');
    expect(useOrder.getState().custom).toEqual({ text: 'Extra lime', vi: 'Thêm chanh' });
    o.setCustomVi('Something older', 'Cũ');
    expect(useOrder.getState().custom.vi).toBe('Thêm chanh');
    o.setCustomText('Extra lime, no ice');
    expect(useOrder.getState().custom).toEqual({ text: 'Extra lime, no ice' });
  });
  test('clear resets notes', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('no_herbs');
        o.clear();
    expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [], notes: [] });
  });
  test('emptying the order by quantity also clears notes', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('no_herbs');
        o.setQty(dish.id, 0);
    expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [], notes: [] });
  });
  test('replaceWith (switching to another stall) starts the notes afresh', () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('take_away');
    o.replaceWith(dishById('bun-cha')!);
    expect(useOrder.getState()).toMatchObject({ stallId: dishById('bun-cha')!.stallId, notes: [] });
  });
  test('notes persist and reload', async () => {
    const o = useOrder.getState();
    o.add(dish);
    o.toggleNote('less_spicy');
    vi.resetModules();
    const mod = await import('./stores');
    expect(mod.useOrder.getState()).toMatchObject({ stallId: dish.stallId, notes: ['less_spicy'] });
  });
  describe('an order saved by an earlier version or damaged keeps its lines', () => {
    const load = async (stored: unknown) => {
      localStorage.setItem('streetbite.v1.order', JSON.stringify(stored));
      vi.resetModules();
      const mod = await import('./stores');
      return mod.useOrder.getState();
    };
    const line = { dishId: 'pho-bo', qty: 2, optionIds: [] };
    test('an order saved before this work (lines only) loads with notes []', async () => {
      expect(await load({ stallId: 's01', lines: [line] })).toMatchObject({ stallId: 's01', lines: [line], notes: [] });
    });
    test('an unknown note is dropped and an unusable typed note is reset, the lines stay', async () => {
      const state = await load({ stallId: 's01', lines: [line], notes: ['less_spicy', 'sing'], custom: { text: 42 } });
      expect(state).toMatchObject({ stallId: 's01', lines: [line], notes: ['less_spicy'], custom: { text: '' } });
    });
  });
});
