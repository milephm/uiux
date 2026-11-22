import { stallById } from '../data/stalls';
import { DISHES, dishById } from '../data/dishes';
import { PRESETS } from './substances';
import { buildOrderCard, buildDietQuestion, orderTotal, selfTerm } from './orderCard';

test('card for an older vendor, with an allergy', () => {
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'bun-cha', qty: 2, optionIds: ['khong-hanh'] }], DISHES,
    { avoid: [], allergies: ['peanut'] });
  expect(card.greeting).toBe('Cô ơi, cho cháu:');
  expect(card.items).toEqual([{ text: '2 × Bún chả', note: '(không hành)' }]);
  expect(card.warnings).toEqual([{ title: 'CHÁU BỊ DỊ ỨNG ĐẬU PHỘNG (LẠC)', body: 'Xin đừng cho đậu phộng (lạc) vào món của cháu.' }]);
  expect(card.dietLine).toBeUndefined();
  expect(card.thanks).toBe('Cháu cảm ơn cô ạ');
  expect(card.english).toBe("Excuse me, I'd like 2 Bún chả (no onion). I'm allergic to peanuts. Thank you!");
});

test('card for a younger vendor, vegetarian, several lines', () => {
  const card = buildOrderCard(stallById('s02')!, [
    { dishId: 'banh-mi-chay', qty: 1, optionIds: ['it-cay', 'nhieu-rau'] },
    { dishId: 'banh-mi-chay', qty: 1, optionIds: [] },
  ], DISHES, { preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
  expect(card.greeting).toBe('Anh ơi, cho em:');
  expect(card.items).toEqual([{ text: '1 × Bánh mì chay', note: '(ít cay, nhiều rau)' }, { text: '1 × Bánh mì chay' }]);
  expect(card.warnings).toEqual([]);
  expect(card.dietLine).toBe('Em không ăn: thịt, thịt lợn, cá, tôm cua, nước xương, nước mắm.');
  expect(card.thanks).toBe('Em cảm ơn anh ạ');
});

test('english mirror joins lines, options, and both sentences', () => {
  const card = buildOrderCard(stallById('s07')!, [
    { dishId: 'bun-cha', qty: 2, optionIds: ['khong-hanh'] },
    { dishId: 'bun-cha', qty: 1, optionIds: [] },
  ], DISHES, { avoid: ['pork', 'fish'], allergies: ['peanut', 'egg'] });
  expect(card.english).toBe(
    "Excuse me, I'd like 2 Bún chả (no onion), 1 Bún chả. I'm allergic to egg, peanuts. I don't eat pork, fish. Thank you!");
});

test('self term', () => {
  expect((['cô', 'chú', 'bác', 'bà'] as const).map(selfTerm)).toEqual(['cháu', 'cháu', 'cháu', 'cháu']);
  expect((['anh', 'chị'] as const).map(selfTerm)).toEqual(['em', 'em']);
});

test('diet question names only what is in doubt', () => {
  const veg = { avoid: PRESETS.vegetarian, allergies: [] };
  expect(buildDietQuestion(stallById('s02')!, dishById('banh-mi-chay')!, veg).question)
    .toBe('Anh ơi, món Bánh mì chay có thịt không ạ?');
  expect(buildDietQuestion(stallById('s04')!, dishById('banh-cuon')!, { avoid: ['fish_sauce'], allergies: ['shellfish'] }).question)
    .toBe('Cô ơi, món Bánh cuốn nhân thịt có tôm cua hoặc nước mắm không ạ?');
});

test('an unconfirmed dish asks about everything avoided', () => {
  const q = buildDietQuestion(stallById('s03')!, dishById('xoi-xeo')!, { avoid: ['meat', 'pork'], allergies: ['peanut'] });
  expect(q.question).toBe('Bà ơi, món Xôi xéo có thịt, thịt lợn hoặc đậu phộng (lạc) không ạ?');
  expect(q.english).toBe('Does Xôi xéo contain meat, pork or peanuts?');
});

test('total and unknown ids', () => {
  expect(orderTotal([{ dishId: 'bun-cha', qty: 2, optionIds: [] }], DISHES)).toEqual({ min: 70, max: 80 });
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'gone', qty: 1, optionIds: [] }, { dishId: 'bun-cha', qty: 1, optionIds: ['gone'] }], DISHES, { avoid: [], allergies: [] });
  expect(card.items).toEqual([{ text: '1 × Bún chả' }]);
});
