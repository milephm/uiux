import { FIXTURES } from '../fixtures';
import { FIXTURE_DISHES as DISHES } from '../fixtures/dishes';
import { fixtureDish as dishById, fixtureStall as stallById } from '../fixtures/lookup';
import { PRESETS, SUBSTANCES } from './substances';
import { allergyWarnings, buildOrderCard, buildDietQuestions, customNoteLine, dietLine, orderTotal, readAddress, selfTerm, spokenOrder } from './orderCard';

test('card for an older vendor, with an allergy', () => {
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'bun-cha', qty: 2, optionIds: ['khong-hanh'] }], DISHES,
    { avoid: [], allergies: ['peanut'] });
  expect(card.greeting).toBe('Cô ơi, cho cháu:');
  expect(card.items).toEqual([{ text: '2 × Bún chả', note: '(không hành)' }]);
  expect(card.warnings).toEqual([{ title: 'CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)', body: 'Xin đừng cho lạc (đậu phộng) vào món của cháu. Một chút cũng nguy hiểm.' }]);
  expect(card.dietLine).toBeUndefined();
  expect(card.thanks).toBe('Cháu cảm ơn cô ạ');
  expect(card.english).toBe("Excuse me, I'd like 2 Bún chả (no spring onion). I'm allergic to peanuts. Thank you.");
});

test('the spoken order starts at "Cho em" and has no address term, whoever the vendor is', () => {
  const lines = [{ dishId: 'bun-cha', qty: 2, optionIds: [] }];
  expect(spokenOrder(buildOrderCard(stallById('s07')!, lines, DISHES, { avoid: [], allergies: [] }))).toBe('Cho cháu 2 Bún chả');
  expect(spokenOrder(buildOrderCard(stallById('s02')!, lines, DISHES, { avoid: [], allergies: [] }, [], 'anh_chi'))).toBe('Cho em 2 Bún chả');
  expect(spokenOrder({ greeting: 'Anh/chị ơi, cho em:', items: [{ text: '1 × Bánh rán đường' }, { text: '1 × Bánh rán mật' }] })).toBe('Cho em 1 Bánh rán đường, 1 Bánh rán mật');
});

test('card for a younger vendor, vegetarian, several lines', () => {
  const card = buildOrderCard(stallById('s02')!, [
    { dishId: 'banh-mi-chay', qty: 1, optionIds: ['it-cay', 'nhieu-rau'] },
    { dishId: 'banh-mi-chay', qty: 1, optionIds: [] },
  ], DISHES, { preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
  expect(card.greeting).toBe('Anh ơi, cho em:');
  expect(card.items).toEqual([{ text: '1 × Bánh mì chay', note: '(ít cay, nhiều rau)' }, { text: '1 × Bánh mì chay' }]);
  expect(card.warnings).toEqual([]);
  expect(card.dietLine).toBe('Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.');
  expect(card.thanks).toBe('Em cảm ơn anh ạ');
});

test('english mirror joins lines, options, and both sentences', () => {
  const card = buildOrderCard(stallById('s07')!, [
    { dishId: 'bun-cha', qty: 2, optionIds: ['khong-hanh'] },
    { dishId: 'bun-cha', qty: 1, optionIds: [] },
  ], DISHES, { avoid: ['pork', 'fish'], allergies: ['peanut', 'egg'] });
  expect(card.english).toBe(
    "Excuse me, I'd like 2 Bún chả (no spring onion), 1 Bún chả. I'm allergic to egg, peanuts. I don't eat pork, fish. Thank you.");
});

test('self term', () => {
  expect((['cô', 'chú', 'bác', 'bà'] as const).map(selfTerm)).toEqual(['cháu', 'cháu', 'cháu', 'cháu']);
  expect((['anh', 'chị'] as const).map(selfTerm)).toEqual(['em', 'em']);
});

test('a removable substance asks whether it can be left out', () => {
  const q = buildDietQuestions(stallById('s04')!, dishById('banh-cuon')!, { avoid: ['fish_sauce'], allergies: [] });
  expect(q).toEqual([{
    kind: 'can_omit', substances: ['fish_sauce'],
    question: 'Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?',
    english: 'Can Bánh cuốn nhân thịt be made without fish sauce?',
  }]);
});

test('a may-contain hit comes first, then the can-omit question', () => {
  const q = buildDietQuestions(stallById('s04')!, dishById('banh-cuon')!, { avoid: ['fish_sauce'], allergies: ['shellfish'] });
  expect(q.map((x) => x.kind)).toEqual(['contains', 'can_omit']);
  expect(q[0]!.question).toBe('Cô ơi, món Bánh cuốn nhân thịt có tôm, cua, ốc, sò không ạ?');
  expect(q[0]!.english).toBe('Does Bánh cuốn nhân thịt contain shellfish?');
  expect(q[1]!.question).toBe('Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?');
});

test('the contains question names only what is in doubt', () => {
  const veg = { avoid: PRESETS.vegetarian, allergies: [] };
  const q = buildDietQuestions(stallById('s02')!, dishById('banh-mi-chay')!, veg);
  expect(q).toHaveLength(1);
  expect(q[0]!.kind).toBe('contains');
  expect(q[0]!.question).toBe('Anh ơi, món Bánh mì chay có thịt không ạ?');
});

test('an unconfirmed dish asks about everything avoided', () => {
  const q = buildDietQuestions(stallById('s03')!, dishById('xoi-xeo')!, { avoid: ['meat', 'pork'], allergies: ['peanut'] });
  expect(q).toHaveLength(1);
  expect(q[0]!.question).toBe('Bà ơi, món Xôi xéo có thịt, thịt lợn hoặc lạc (đậu phộng) không ạ?');
  expect(q[0]!.english).toBe('Does Xôi xéo contain meat, pork or peanuts?');
});

test('nothing in doubt, or an empty profile, asks nothing', () => {
  expect(buildDietQuestions(stallById('s05')!, dishById('com-chay')!, { avoid: PRESETS.vegetarian, allergies: [] })).toEqual([]);
  expect(buildDietQuestions(stallById('s04')!, dishById('banh-cuon')!, { avoid: [], allergies: [] })).toEqual([]);
  expect(buildDietQuestions(stallById('s03')!, dishById('xoi-xeo')!, { avoid: [], allergies: [] })).toEqual([]);
});

test('total and unknown ids', () => {
  expect(orderTotal([{ dishId: 'bun-cha', qty: 2, optionIds: [] }], DISHES)).toEqual({ min: 70, max: 80 });
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'gone', qty: 1, optionIds: [] }, { dishId: 'bun-cha', qty: 1, optionIds: ['gone'] }], DISHES, { avoid: [], allergies: [] });
  expect(card.items).toEqual([{ text: '1 × Bún chả' }]);
});

test('dietLine is what the card and the profile preview both print', () => {
  expect(dietLine('cháu', ['pork', 'meat'])).toBe('Cháu không ăn: thịt, thịt lợn.');
  expect(dietLine('em', [])).toBeUndefined();
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'bun-cha', qty: 1, optionIds: [] }], DISHES, { avoid: ['pork'], allergies: [] });
  expect(card.dietLine).toBe(dietLine('cháu', ['pork']));
});

test('approved substance names: tree nuts carry examples, shellfish names the group, gluten stays "bột mì"', () => {
  expect(SUBSTANCES.tree_nut.vi).toBe('các loại hạt cây (hạt điều, óc chó, hạnh nhân)');
  expect(SUBSTANCES.shellfish.vi).toBe('tôm, cua, ốc, sò');
  expect(SUBSTANCES.gluten.vi).toBe('bột mì');
  expect(allergyWarnings('em', ['tree_nut'])[0]!.title).toBe('EM BỊ DỊ ỨNG CÁC LOẠI HẠT CÂY (HẠT ĐIỀU, ÓC CHÓ, HẠNH NHÂN)');
});

test('2c: a dish that is not for you asks nothing', () => {
  const veg = { avoid: PRESETS.vegetarian, allergies: [] };
  expect(buildDietQuestions(stallById('s04')!, dishById('banh-cuon')!, veg)).toEqual([]);
  expect(buildDietQuestions(stallById('s01')!, dishById('pho-bo')!, veg)).toEqual([]);
  expect(buildDietQuestions(stallById('s07')!, dishById('bun-cha')!, { avoid: ['pork'], allergies: [] })).toEqual([]);
});

test('2d: an unconfirmed dish does not ask about the same removable substance twice', () => {
  const unconfirmed = { ...dishById('banh-cuon')!, vendorConfirmedOn: undefined, associationVerifiedOn: undefined };
  const q = buildDietQuestions(stallById('s04')!, unconfirmed, { avoid: ['fish_sauce'], allergies: [] });
  expect(q.map((x) => x.kind)).toEqual(['contains']);
  expect(q[0]!.substances).toEqual(['fish_sauce']);
});

test('round 2: the can-omit question asks for all listed items ("và"/"and"), the contains question keeps "hoặc"/"or"', () => {
  const dish = { ...dishById('banh-cuon')!, removable: ['pork' as const, 'fish_sauce' as const], mayContain: ['shellfish' as const, 'egg' as const] };
  const q = buildDietQuestions(stallById('s04')!, dish, { avoid: ['pork', 'fish_sauce'], allergies: ['shellfish', 'egg'] });
  expect(q.map((x) => x.kind)).toEqual(['contains', 'can_omit']);
  expect(q[0]!.question).toBe('Cô ơi, món Bánh cuốn nhân thịt có tôm, cua, ốc, sò hoặc trứng không ạ?');
  expect(q[0]!.english).toBe('Does Bánh cuốn nhân thịt contain shellfish or egg?');
  expect(q[1]!.question).toBe('Cô ơi, món Bánh cuốn nhân thịt không cho thịt lợn và nước mắm được không ạ?');
  expect(q[1]!.english).toBe('Can Bánh cuốn nhân thịt be made without pork and fish sauce?');
});

test('a stall with the neutral owner term is addressed as "Anh/chị ơi" and the visitor is "em"', () => {
  const stall = { ...FIXTURES.stalls[0], ownerTerm: 'anh/chị' as const };
  expect(selfTerm('anh/chị')).toBe('em');
  expect(buildOrderCard(stall, [{ dishId: FIXTURES.dishes[0].id, qty: 1, optionIds: [] }], FIXTURES.dishes, { avoid: [], allergies: [] }).greeting)
    .toBe('Anh/chị ơi, cho em:');
});

test('items typed in under "Other" reach the vendor card as written', () => {
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'bun-cha', qty: 1, optionIds: [] }], DISHES,
    { avoid: [], allergies: ['peanut'], otherAllergies: ['kiwi'], otherAvoid: ['mì chính'] });
  expect(card.warnings.map((w) => w.title)).toEqual(['CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)', 'CHÁU BỊ DỊ ỨNG KIWI']);
  expect(card.dietLine).toBe('Cháu không ăn: mì chính.');
  expect(card.english).toContain("I'm allergic to peanuts, kiwi.");
});

describe('notes for the cook', () => {
  const stall = stallById('s07')!;
  const lines = [{ dishId: 'bun-cha', qty: 1, optionIds: [] }];
  const card = (notes?: Parameters<typeof buildOrderCard>[4]) => buildOrderCard(stall, lines, DISHES, { avoid: [], allergies: [] }, notes);

  test('noteLine is "Ít cay ạ." for less_spicy', () => {
    expect(card(['less_spicy']).noteLine).toBe('Ít cay ạ.');
  });
  test('noteLine is "Ít cay, mang đi ạ." for less_spicy and take_away, whatever order they were chosen in', () => {
    expect(card(['less_spicy', 'take_away']).noteLine).toBe('Ít cay, mang đi ạ.');
    expect(card(['take_away', 'less_spicy']).noteLine).toBe('Ít cay, mang đi ạ.');
  });
  test('noteLine is "Không rau thơm ạ." for no_herbs', () => {
    expect(card(['no_herbs']).noteLine).toBe('Không rau thơm ạ.');
  });
  test('there is no noteLine when there are no notes', () => {
    expect('noteLine' in card([])).toBe(false);
    expect('noteLine' in card()).toBe(false);
  });
  test('the english text mentions "less spicy" when that note is set', () => {
    expect(card(['less_spicy']).english).toContain('less spicy');
  });
  test('the existing card output is unchanged when notes is omitted', () => {
    expect(card().english).toBe("Excuse me, I'd like 1 Bún chả. Thank you.");
    expect(card().items).toEqual([{ text: '1 × Bún chả' }]);
  });
});

test('the question asks the vendor, by their own address term, whether they can make it', () => {
  const lines = [{ dishId: 'bun-cha', qty: 1, optionIds: [] }];
  expect(buildOrderCard(stallById('s07')!, lines, DISHES, { avoid: [], allergies: [] }).question).toBe('Cô có làm được không ạ?');
  expect(buildOrderCard(stallById('s02')!, lines, DISHES, { avoid: [], allergies: [] }).question).toBe('Anh có làm được không ạ?');
});

test('the address the visitor picked replaces the stall\'s own term, on the card and in the questions', () => {
  const order = [{ dishId: 'bun-cha', qty: 1, optionIds: [] }];
  const neutral = buildOrderCard(stallById('s07')!, order, DISHES, { avoid: [], allergies: ['peanut'] }, [], 'toi');
  expect(neutral.greeting).toBe('Cô ơi, cho tôi:');
  expect(neutral.question).toBe('Cô có làm được không ạ?');
  expect(neutral.thanks).toBe('Cảm ơn cô ạ');
  expect(neutral.warnings[0]?.title).toBe('TÔI BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)');
  expect(buildOrderCard(stallById('s07')!, order, DISHES, { avoid: [], allergies: [] }, [], 'anh_chi').greeting).toBe('Anh/chị ơi, cho em:');
  expect(buildOrderCard(stallById('s07')!, order, DISHES, { avoid: [], allergies: [] }).greeting).toBe('Cô ơi, cho cháu:');
});

test('a vegetarian or vegan profile gets a short heading above the list of what is avoided', () => {
  const order = [{ dishId: 'banh-mi-chay', qty: 1, optionIds: [] }];
  const veg = buildOrderCard(stallById('s02')!, order, DISHES, { preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
  expect(veg.dietHeading).toBe('Em ăn chay');
  expect(buildOrderCard(stallById('s02')!, order, DISHES, { preset: 'vegan', avoid: PRESETS.vegan, allergies: [] }).dietHeading).toBe('Em ăn thuần chay');
  expect(buildOrderCard(stallById('s02')!, order, DISHES, { avoid: ['pork'], allergies: [] }).dietHeading).toBeUndefined();
});

test('a saved "bạn · mình" choice from an older version reads as "tôi"; anything unknown is refused', () => {
  expect(readAddress('ban')).toBe('toi');
  expect(readAddress('co_chu')).toBe('co_chu');
  expect(readAddress('mày')).toBeUndefined();
});

describe('a note the visitor typed for the cook', () => {
  const order = [{ dishId: 'bun-cha', qty: 1, optionIds: [] }];
  const build = (custom?: { text: string; vi?: string }) =>
    buildOrderCard(stallById('s07')!, order, DISHES, { avoid: [], allergies: [] }, [], 'auto', custom);

  test('shows its Vietnamese translation, and the English words in the visitor\'s mirror', () => {
    const card = build({ text: 'Extra lime please', vi: 'Cho thêm chanh' });
    expect(card.customLine).toBe('Ghi chú: Cho thêm chanh');
    expect(card.english).toContain('Your note: Extra lime please.');
  });
  test('without a translation, says plainly that the words were not translated', () => {
    expect(build({ text: 'Extra lime please' }).customLine).toBe('Khách ghi (chưa dịch): Extra lime please');
  });
  test('an empty note adds nothing', () => {
    expect(build({ text: '   ' }).customLine).toBeUndefined();
    expect(customNoteLine(undefined)).toBeUndefined();
  });
});

test('the new notes for the cook print in Vietnamese', () => {
  const order = [{ dishId: 'bun-cha', qty: 1, optionIds: [] }];
  const card = buildOrderCard(stallById('s07')!, order, DISHES, { avoid: [], allergies: [] }, ['no_onion', 'sauce_aside']);
  expect(card.noteLine).toBe('Không hành, nước chấm để riêng ạ.');
});
