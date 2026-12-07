import type { FoodKind, StallArt } from './types';

/** The kinds of food a stall sells, with their names in both languages and the drawing that goes with each. */
export const FOOD_KIND_INFO: Record<FoodKind, { vi: string; en: string; art: StallArt }> = {
  noodles: { vi: 'Bún, phở, món nước', en: 'Noodles and soups', art: 'bowl' },
  banh_mi: { vi: 'Bánh mì', en: 'Banh mi', art: 'baguette' },
  rice: { vi: 'Cơm, xôi, cháo', en: 'Rice, sticky rice and congee', art: 'bowl' },
  snacks: { vi: 'Bánh cuốn, bánh rán, món ăn vặt', en: 'Rolls, cakes and snacks', art: 'plate' },
  drinks_sweets: { vi: 'Đồ uống, chè', en: 'Drinks and sweet soups', art: 'glass' },
  rolls: { vi: 'Gỏi cuốn, nem cuốn', en: 'Fresh rolls', art: 'plate' },
  porridge: { vi: 'Cháo', en: 'Congee', art: 'bowl' },
};

export const FOOD_KIND_IDS = Object.keys(FOOD_KIND_INFO) as FoodKind[];
