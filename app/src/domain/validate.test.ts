import { FIXTURES } from '../fixtures';
import { validateDish, validateStall } from './validate';

test('every fixture stall and dish is valid', () => {
  for (const s of FIXTURES.stalls) expect(validateStall(s)).toEqual({ ok: true, value: s });
  for (const d of FIXTURES.dishes) expect(validateDish(d)).toEqual({ ok: true, value: d });
});
test('a stall with a bad time, a far-away position and no name is refused field by field', () => {
  const bad = { ...FIXTURES.stalls[0], name: ' ', pattern: { opens: '25:00', usuallyEndsBy: '11:30', untilSoldOut: true }, geo: { lat: 48.85, lng: 2.35 } };
  const r = validateStall(bad);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['geo.lat', 'geo.lng', 'name', 'pattern.opens']);
});
test('a dish with max below min, an unknown substance and spice 7 is refused', () => {
  const d = FIXTURES.dishes[0];
  const r = validateDish({ ...d, price: { ...d.price, min: 50, max: 40 }, contains: ['gold'], spice: 7 });
  expect(r.ok).toBe(false);
  if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['contains', 'price.max', 'spice']);
});
test('unknown keys are dropped and text is trimmed', () => {
  const r = validateStall({ ...FIXTURES.stalls[0], name: '  Phở Cô Hồng ', hack: 1 });
  expect(r.ok && r.value.name).toBe('Phở Cô Hồng');
  expect(r.ok && 'hack' in r.value).toBe(false);
});
test('null, a string and an array are refused, not thrown', () => {
  for (const v of [null, 'x', []]) expect(validateStall(v).ok).toBe(false);
});
test('a price date precision is kept when it is month or year, and refused otherwise', () => {
  const d = FIXTURES.dishes[0];
  for (const datePrecision of ['month', 'year'] as const) {
    const ok = validateDish({ ...d, price: { ...d.price, datePrecision } });
    expect(ok.ok && ok.value.price.datePrecision).toBe(datePrecision);
  }
  const plain = validateDish(d);
  expect(plain.ok && 'datePrecision' in plain.value.price).toBe(false);
  const bad = validateDish({ ...d, price: { ...d.price, datePrecision: 'week' } });
  expect(bad.ok).toBe(false);
  if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(['price.datePrecision']);
});
