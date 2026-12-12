import { fixtureDish as dishById } from '../fixtures/lookup';
import { PRESETS } from './substances';
import { dietFit, factsFromRecipe, isProfileEmpty, isSoldToday } from './diet';
import { lunarDay, isChayDay } from './lunar';

const veg = { preset: 'vegetarian' as const, avoid: PRESETS.vegetarian, allergies: [] };
const peanut = { avoid: [], allergies: ['peanut' as const] };
const dish = (id: string) => dishById(id)!;

test('spec acceptance table (doc 04 §8)', () => {
  expect(dietFit(dish('pho-bo'), veg)).toEqual({ fit: 'not_for_you', reason: 'contains', substances: ['meat', 'bone_broth', 'fish_sauce'] });
  expect(dietFit(dish('com-chay'), veg)).toEqual({ fit: 'fits', substances: [] });
  expect(dietFit(dish('banh-mi-chay'), veg)).toEqual({ fit: 'ask_first', reason: 'may_contain', substances: ['meat'] });
  expect(dietFit(dish('xoi-xeo'), veg)).toEqual({ fit: 'ask_first', reason: 'unconfirmed', substances: [] });
  expect(dietFit(dish('bun-cha'), peanut).fit).toBe('fits');
  expect(dietFit(dish('che-bon-mua'), peanut)).toEqual({ fit: 'ask_first', reason: 'may_contain', substances: ['peanut'] });
  expect(dietFit(dish('banh-cuon'), { avoid: ['fish_sauce'], allergies: [] }))
    .toEqual({ fit: 'ask_first', reason: 'removable', substances: ['fish_sauce'] });
});

test('one non-removable hit outweighs a removable one', () => {
  const r = dietFit(dish('banh-cuon'), { avoid: ['fish_sauce', 'pork'], allergies: [] });
  expect(r.fit).toBe('not_for_you');
  expect(r.substances).toEqual(['pork', 'fish_sauce']);
});

test('an unconfirmed dish is never "fits", even with nothing to avoid', () => {
  const empty = { avoid: [], allergies: [] };
  expect(isProfileEmpty(empty)).toBe(true);
  expect(dietFit(dish('xoi-xeo'), empty).fit).toBe('ask_first');
  const halfConfirmed = { ...dish('com-chay'), associationVerifiedOn: undefined };
  expect(dietFit(halfConfirmed, veg)).toEqual({ fit: 'ask_first', reason: 'unconfirmed', substances: [] });
});

test('lunar days', () => {
  expect(lunarDay(new Date('2026-02-17T05:00:00Z'))).toBe(1);   // Tết 2026
  expect(lunarDay(new Date('2026-09-25T05:00:00Z'))).toBe(15);  // Mid-Autumn 2026
  expect(isChayDay(new Date('2026-09-25T05:00:00Z'))).toBe(true);
  expect(isChayDay(new Date('2026-09-26T05:00:00Z'))).toBe(false);
  expect(isSoldToday(dish('pho-chay'), new Date('2026-09-26T05:00:00Z'))).toBe(false);
  expect(isSoldToday(dish('pho-chay'), new Date('2026-09-25T05:00:00Z'))).toBe(true);
  expect(isSoldToday(dish('pho-bo'), new Date('2026-09-26T05:00:00Z'))).toBe(true);
});

test('the lunar day follows the Vietnam day, not the UTC day', () => {
  const justAfterMidnight = new Date('2026-09-24T17:30:00Z'); // 00:30 on 25 Sep in Vietnam, still 24 Sep in UTC
  const justBeforeMidnight = new Date('2026-09-24T16:30:00Z'); // 23:30 on 24 Sep in Vietnam
  expect(lunarDay(justAfterMidnight)).toBe(15);
  expect(isChayDay(justAfterMidnight)).toBe(true);
  expect(lunarDay(justBeforeMidnight)).toBe(14);
  expect(isChayDay(justBeforeMidnight)).toBe(false);
  expect(isSoldToday(dish('pho-chay'), justAfterMidnight)).toBe(true);
});

test('something typed in under "Other" never changes the label; it comes back as something to ask about', () => {
  const kiwi = { avoid: [], allergies: [], otherAllergies: ['kiwi'] };
  expect(isProfileEmpty(kiwi)).toBe(false);
  expect(dietFit(dish('com-chay'), kiwi)).toEqual({ fit: 'fits', substances: [], others: ['kiwi'] });
  // A vegetarian who adds cilantro still sees "Fits you" on a confirmed vegetarian dish.
  expect(dietFit(dish('com-chay'), { ...veg, otherAvoid: ['cilantro'] }))
    .toEqual({ fit: 'fits', substances: [], others: ['cilantro'] });
  expect(dietFit(dish('banh-mi-chay'), { ...veg, otherAvoid: ['cilantro'] }))
    .toEqual({ fit: 'ask_first', reason: 'may_contain', substances: ['meat'], others: ['cilantro'] });
  expect(dietFit(dish('pho-bo'), { ...veg, otherAvoid: ['MSG'] }).fit).toBe('not_for_you');
  expect(dietFit(dish('com-chay'), { avoid: [], allergies: [], otherAvoid: ['  '] })).toEqual({ fit: 'fits', substances: [] });
});

test('a demo place\'s facts come from published recipes until its owner confirms the dish', () => {
  expect(factsFromRecipe({ demo: true }, {})).toBe(true);
  expect(factsFromRecipe({ demo: true }, { stallConfirmedOn: '2026-12-12' })).toBe(false);
  expect(factsFromRecipe({ demo: false }, {})).toBe(false);
  expect(factsFromRecipe(undefined, {})).toBe(false);
});
