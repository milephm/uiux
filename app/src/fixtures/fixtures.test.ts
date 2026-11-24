import { FIXTURES } from './index';
import { GUIDE } from '../data/guide';
import { PRESETS, SUBSTANCES } from '../domain/substances';

const STALLS = FIXTURES.stalls;
const DISHES = FIXTURES.dishes;
const stallById = (id: string) => STALLS.find((s) => s.id === id);

test('seed matches the spec tables', () => {
  expect(STALLS.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 7, 11, 15]);
  expect(DISHES).toHaveLength(12);
  expect(stallById('s01')).toMatchObject({
    name: 'Phở Cô Hồng', ownerTerm: 'cô', allowOwnerPhotos: false,
    pattern: { opens: '05:00', usuallyEndsBy: '11:30', untilSoldOut: true }, busyHours: [6, 7],
  });
  expect(stallById('s03')!.dataConfirmedOn).toBe('2026-10-01');
});

test('data invariants hold', () => {
  for (const d of DISHES) {
    expect(stallById(d.stallId)).toBeDefined();
    expect(d.price.min).toBeLessThanOrEqual(d.price.max);
    expect(d.removable.every((s) => d.contains.includes(s))).toBe(true);
    expect(d.contains.some((s) => d.mayContain.includes(s))).toBe(false);
    if (d.contains.includes('pork')) expect(d.contains).toContain('meat');
    expect(new Set(d.options.map((o) => o.id)).size).toBe(d.options.length);
    expect(d.ingredients.length).toBeGreaterThanOrEqual(3);
    expect(d.howToEat.length).toBeGreaterThanOrEqual(2);
  }
});

test('only xoi-xeo is unconfirmed; pho-chay is lunar', () => {
  expect(DISHES.filter((d) => !d.vendorConfirmedOn).map((d) => d.id)).toEqual(['xoi-xeo']);
  expect(DISHES.find((d) => d.id === 'pho-chay')!.availability).toBe('lunar_1_15');
});

test('presets and names', () => {
  expect(PRESETS.vegetarian).toEqual(['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce']);
  expect(PRESETS.vegan).toEqual([...PRESETS.vegetarian, 'egg', 'dairy']);
  expect(SUBSTANCES.peanut.vi).toBe('lạc (đậu phộng)');
});

test('the substance order is pinned (cards, lists and sorting all follow it)', () => {
  expect(Object.keys(SUBSTANCES)).toEqual([
    'meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce',
    'egg', 'dairy', 'peanut', 'tree_nut', 'gluten', 'soy', 'sesame',
  ]);
});

test('review copy fixes in the data', () => {
  expect(DISHES.find((d) => d.id === 'ca-phe-trung')!.desc.vi)
    .toBe('Cà phê đậm, phủ lớp kem sánh ngọt đánh từ lòng đỏ trứng và sữa đặc.');
  const meats = DISHES.find((d) => d.id === 'banh-mi-thap-cam')!.ingredients.find((i) => i.vi === 'giò chả và thịt lợn')!;
  expect(meats.en).toBe('pork sausage and sliced pork');
  expect(JSON.stringify(GUIDE)).toContain('Khăn ướt trên bàn có thể bị tính thêm tiền.');
});
