import type { Bilingual, Profile, Substance } from './types';

export const SUBSTANCES: Record<Substance, Bilingual> = {
  meat: { en: 'meat', vi: 'thịt' },
  pork: { en: 'pork', vi: 'thịt lợn' },
  fish: { en: 'fish', vi: 'cá' },
  shellfish: { en: 'shellfish', vi: 'tôm, cua, ốc, sò' },
  bone_broth: { en: 'bone broth', vi: 'nước xương' },
  fish_sauce: { en: 'fish sauce', vi: 'nước mắm' },
  egg: { en: 'egg', vi: 'trứng' },
  dairy: { en: 'milk', vi: 'sữa' },
  peanut: { en: 'peanuts', vi: 'lạc (đậu phộng)' },
  tree_nut: { en: 'tree nuts', vi: 'các loại hạt cây (hạt điều, óc chó, hạnh nhân)' },
  gluten: { en: 'gluten', vi: 'bột mì' },
  soy: { en: 'soy', vi: 'đậu nành' },
  sesame: { en: 'sesame', vi: 'vừng (mè)' },
};

export const AVOID_OPTIONS: Substance[] = [
  'meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy',
];

export const ALLERGY_OPTIONS: Substance[] = [
  'shellfish', 'egg', 'dairy', 'peanut', 'tree_nut', 'gluten', 'soy', 'sesame',
];

const VEGETARIAN: Substance[] = ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce'];

export const PRESETS: Record<NonNullable<Profile['preset']>, Substance[]> = {
  vegetarian: VEGETARIAN,
  vegan: [...VEGETARIAN, 'egg', 'dairy'],
  no_pork: ['pork'],
};

const ORDER = Object.keys(SUBSTANCES) as Substance[];

/** The given substances, in the order SUBSTANCES declares them. */
export function inOrder(items: Substance[]): Substance[] {
  return ORDER.filter((s) => items.includes(s));
}
