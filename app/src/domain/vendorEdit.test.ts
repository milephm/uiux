import { expect, test } from 'vitest';
import { fixtureDish, fixtureDishesOfStall, fixtureStall } from '../fixtures/lookup';
import {
  confirmText, guessCategory, guessDish, hoursChangeText, parsePriceInput, priceChangeText, sameFacts, VENDOR_PRICE_SOURCE, vendorConfirm, vendorHoursEdit,
  vendorPriceEdit, withoutStaleStallConfirmation,
} from './vendorEdit';

const pho = fixtureDish('pho-bo')!;
const s01 = fixtureStall('s01')!;

test('a vendor sets a new price: it is dated today and marked as the vendor\'s own', () => {
  const r = vendorPriceEdit(pho, { min: 55 }, '2026-12-12');
  expect(r.ok && r.value.price).toEqual({ min: 55, max: 55, confirmedOn: '2026-12-12', source: VENDOR_PRICE_SOURCE });
  const range = vendorPriceEdit(pho, { min: 50, max: 65 }, '2026-12-12');
  expect(range.ok && priceChangeText(pho, range.value)).toBe(`Giá Phở bò: ${pho.price.min === pho.price.max ? `${String(pho.price.min)}k` : `${String(pho.price.min)}–${String(pho.price.max)}k`} → 50–65k`);
});

test.each([[{ min: 0 }], [{ min: 2.5 }], [{ min: '50' }], [{ min: 60, max: 50 }], [null], [{ min: 2001 }]])(
  'a price that is not whole thousands from 1 to 2000, or a range the wrong way round, is refused: %j', (input) => {
    expect(vendorPriceEdit(pho, input, '2026-12-12').ok).toBe(false);
  });

test('a vendor sets the usual hours; ending before opening is refused', () => {
  const r = vendorHoursEdit(s01, { opens: '06:00', usuallyEndsBy: '10:00' });
  expect(r.ok && r.value.pattern).toEqual({ ...s01.pattern, opens: '06:00', usuallyEndsBy: '10:00' });
  expect(r.ok && hoursChangeText(s01, r.value)).toBe(`Giờ bán: ${s01.pattern.opens}–${s01.pattern.usuallyEndsBy} → 06:00–10:00`);
  expect(vendorHoursEdit(s01, { opens: '10:00', usuallyEndsBy: '06:00' })).toEqual({ ok: false, errors: { 'pattern.usuallyEndsBy': 'Giờ hết phải sau giờ mở.' } });
  expect(vendorHoursEdit(s01, { opens: '6h', usuallyEndsBy: '10:00' }).ok).toBe(false);
});

test('the dish a message is about: the whole name, typed with or without accents; none when it could be either', () => {
  const s01Dishes = fixtureDishesOfStall('s01');
  expect(guessDish('Phở gà bây giờ 50k', s01Dishes)).toBe('pho-ga');
  expect(guessDish('pho bo khong con hanh', s01Dishes)).toBe('pho-bo');
  expect(guessDish('giá phở 50k', s01Dishes)).toBeUndefined();
  expect(guessDish('giờ mở cửa 6h', s01Dishes)).toBeUndefined();
  expect(guessDish('bánh mì giờ 30k', fixtureDishesOfStall('s02'))).toBeUndefined();
  expect(guessDish('bánh mì chay có thêm trứng', fixtureDishesOfStall('s02'))).toBe('banh-mi-chay');
  expect(guessDish('cuốn 35k', fixtureDishesOfStall('s04'))).toBe('banh-cuon');
});

test.each([
  ['giá phở 50k', 'price'],
  ['Phở bò giờ 55 nghìn', 'price'],
  ['mở cửa từ 6h', 'hours'],
  ['giờ bán 6:00 đến 10:00', 'hours'],
  ['nước dùng có thêm tôm', 'ingredients'],
  ['không còn cho bột ngọt', 'ingredients'],
  ['quán chuyển sang số 5', 'other'],
] as const)('"%s" is about %s', (text, category) => {
  expect(guessCategory(text)).toBe(category);
});

test('dish names are not read as ingredients', () => {
  expect(guessCategory('giá cà phê trứng 40k', ['Cà phê trứng'])).toBe('price');
  expect(guessCategory('Phở chay 40k', ['Phở chay'])).toBe('price');
  expect(guessCategory('Phở chay 40k')).toBe('ingredients');
});

test.each([
  ['50', { min: 50, max: 50 }], ['50k', { min: 50, max: 50 }], ['50-65', { min: 50, max: 65 }], [' 50 – 65k ', { min: 50, max: 65 }],
  ['', null], ['năm mươi', null], ['50.5', null], ['50-', null],
] as const)('the price box reads "%s"', (text, want) => {
  expect(parsePriceInput(text)).toEqual(want);
});

test('a vendor confirms a dish: their date and the stall\'s own mark move to today, the association\'s check stays', () => {
  const r = vendorConfirm(pho, '2026-12-12');
  expect(r.ok && [r.value.vendorConfirmedOn, r.value.stallConfirmedOn, r.value.associationVerifiedOn]).toEqual(['2026-12-12', '2026-12-12', pho.associationVerifiedOn]);
  expect(confirmText(pho)).toBe('Chủ quán xác nhận thành phần Phở bò là đúng');
});

test('the stall\'s confirmation holds only for the facts it confirmed', () => {
  const confirmed = { ...pho, stallConfirmedOn: '2026-12-12' };
  // Another price or name keeps it.
  const renamed = { ...confirmed, nameVi: 'Phở bò tái', price: { ...pho.price, min: 60, max: 60 } };
  expect(sameFacts(confirmed, renamed)).toBe(true);
  expect(withoutStaleStallConfirmation(confirmed, renamed).stallConfirmedOn).toBe('2026-12-12');
  // A new ingredient, a new "may contain" or another day of sale drops it.
  for (const changed of [
    { ...confirmed, ingredients: [...pho.ingredients, { vi: 'tôm', en: 'shrimp' }] },
    { ...confirmed, mayContain: [...pho.mayContain, 'shellfish' as const] },
    { ...confirmed, availability: 'on_request' as const },
  ]) {
    expect(sameFacts(confirmed, changed)).toBe(false);
    expect(withoutStaleStallConfirmation(confirmed, changed)).not.toHaveProperty('stallConfirmedOn');
  }
  // A new dish has nothing confirmed yet.
  expect(withoutStaleStallConfirmation(undefined, confirmed)).not.toHaveProperty('stallConfirmedOn');
  expect(withoutStaleStallConfirmation(undefined, pho)).toBe(pho);
});
