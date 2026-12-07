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

describe('the optional photo field', () => {
  const PHOTO = {
    src: '/photos/d04-large.webp', thumb: '/photos/d04-thumb.webp', width: 800, kind: 'logo' as const,
    source: 'beFood', sourceUrl: 'https://food.be.com.vn/ha-noi/x', fetchedOn: '2026-11-24',
  };
  const stall = FIXTURES.stalls.find((s) => !('photo' in s))!;
  const dish = FIXTURES.dishes.find((d) => !('photo' in d))!;
  const cases = [
    ['stall', (photo: unknown) => validateStall({ ...stall, photo })],
    ['dish', (photo: unknown) => validateDish({ ...dish, photo })],
  ] as const;

  test('a document without a photo validates and gains no photo key', () => {
    const s = validateStall(stall);
    const d = validateDish(dish);
    expect(s.ok && 'photo' in s.value).toBe(false);
    expect(d.ok && 'photo' in d.value).toBe(false);
  });

  describe.each(cases)('on a %s', (_name, validate) => {
    const errorsOf = (photo: unknown): string[] => {
      const r = validate(photo);
      return r.ok ? [] : Object.keys(r.errors);
    };

    test('a full photo round-trips unchanged', () => {
      const r = validate(PHOTO);
      expect(r.ok && r.value.photo).toEqual(PHOTO);
    });

    test('an https address is accepted, and the optional parts may be left out', () => {
      const minimal = { src: 'https://example.com/a.jpg', source: 'shop website', fetchedOn: '2026-11-24' };
      const r = validate(minimal);
      expect(r.ok && r.value.photo).toEqual(minimal);
    });

    test.each([
      ['plain http', 'http://example.com/a.jpg'],
      ['a script address', 'javascript:alert(1)'],
      ['a path outside /photos/', '/assets/a.webp'],
      ['a protocol-relative address', '//evil.example/a.jpg'],
      ['a path that climbs out of /photos/', '/photos/../secret.webp'],
      ['a 3 000-character address', `https://example.com/${'a'.repeat(3000)}`],
      ['an empty address', ''],
      ['a number', 7],
    ])('%s is refused under photo.src', (_what, src) => {
      expect(errorsOf({ ...PHOTO, src })).toEqual(['photo.src']);
    });

    test('a thumb that is not a picture address is refused under photo.thumb', () => {
      expect(errorsOf({ ...PHOTO, thumb: 'http://example.com/t.jpg' })).toEqual(['photo.thumb']);
    });

    test('a source page that is not https is refused under photo.sourceUrl', () => {
      expect(errorsOf({ ...PHOTO, sourceUrl: '/photos/x.webp' })).toEqual(['photo.sourceUrl']);
    });

    test('a missing source is refused under photo.source', () => {
      const { source: _source, ...rest } = PHOTO;
      expect(errorsOf(rest)).toEqual(['photo.source']);
      expect(errorsOf({ ...PHOTO, source: '  ' })).toEqual(['photo.source']);
      expect(errorsOf({ ...PHOTO, source: 'x'.repeat(81) })).toEqual(['photo.source']);
    });

    test('an impossible date is refused under photo.fetchedOn', () => {
      expect(errorsOf({ ...PHOTO, fetchedOn: '2026-13-01' })).toEqual(['photo.fetchedOn']);
    });

    test('an unknown kind is refused under photo.kind', () => {
      expect(errorsOf({ ...PHOTO, kind: 'banner' })).toEqual(['photo.kind']);
    });

    test.each([0, -5, 10_001, 1.5, '800'])('width %j is refused under photo.width', (width) => {
      expect(errorsOf({ ...PHOTO, width })).toEqual(['photo.width']);
    });

    test('a photo that is not an object is refused under photo', () => {
      expect(errorsOf('a.jpg')).toEqual(['photo']);
      expect(errorsOf(null)).toEqual(['photo']);
    });

    test('unknown keys inside a photo are dropped', () => {
      const r = validate({ ...PHOTO, onload: 'x' });
      expect(r.ok && r.value.photo).toEqual(PHOTO);
    });
  });
});

test('a stall may carry a kind of food; an unknown kind is refused', () => {
  const s = FIXTURES.stalls[0];
  const ok = validateStall({ ...s, foodKind: 'rice' });
  expect(ok.ok && ok.value.foodKind).toBe('rice');
  const { foodKind: _k, ...without } = s;
  const none = validateStall(without);
  expect(none.ok && 'foodKind' in none.value).toBe(false);
  const bad = validateStall({ ...s, foodKind: 'pizza' });
  expect(bad.ok).toBe(false);
  if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(['foodKind']);
});

describe('the optional fields added for the new design', () => {
  const stall = FIXTURES.stalls[0];
  const dish = FIXTURES.dishes[0];

  test('validateStall keeps area, foundedYear, ownerName and busyProfile', () => {
    const extra = { area: 'old_quarter', foundedYear: 1965, ownerName: ' Kim ', busyProfile: { 11: 2, 12: 3 } };
    const r = validateStall({ ...stall, ...extra });
    expect(r.ok && r.value.area).toBe('old_quarter');
    expect(r.ok && r.value.foundedYear).toBe(1965);
    expect(r.ok && r.value.ownerName).toBe('Kim');
    expect(r.ok && r.value.busyProfile).toEqual({ 11: 2, 12: 3 });
  });
  test('validateStall rejects busyProfile hour 24 and level 4 with errors under busyProfile.24 / busyProfile.5', () => {
    const r = validateStall({ ...stall, busyProfile: { 24: 2, 5: 4 } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['busyProfile.24', 'busyProfile.5']);
  });
  test('validateStall rejects foundedYear 1700 and 3000', () => {
    for (const foundedYear of [1700, 3000]) {
      const r = validateStall({ ...stall, foundedYear });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(Object.keys(r.errors)).toEqual(['foundedYear']);
    }
  });
  test('validateStall rejects an unknown area', () => {
    const r = validateStall({ ...stall, area: 'mars' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(['area']);
  });
  test('validateStall accepts a stall saved before these fields', () => {
    const r = validateStall(stall);
    expect(r.ok).toBe(true);
    if (r.ok) for (const key of ['area', 'foundedYear', 'ownerName', 'busyProfile']) expect(key in r.value).toBe(false);
  });
  test('validateDish keeps facts with all three Bilingual parts and drops an empty facts object', () => {
    const facts = { fishSauce: { en: 'None', vi: 'Không' }, broth: { en: 'Vegetable', vi: 'Rau củ' }, spiceNote: { en: 'Chili on the side', vi: 'Ớt để riêng' } };
    const kept = validateDish({ ...dish, facts });
    expect(kept.ok && kept.value.facts).toEqual(facts);
    const empty = validateDish({ ...dish, facts: {} });
    expect(empty.ok && 'facts' in empty.value).toBe(false);
  });
  test('validateStall accepts the rolls and porridge kinds of food', () => {
    for (const foodKind of ['rolls', 'porridge']) {
      const r = validateStall({ ...stall, foodKind });
      expect(r.ok && r.value.foodKind).toBe(foodKind);
    }
  });
});
