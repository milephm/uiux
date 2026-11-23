import type { Dish, OrderLine, OwnerTerm, Profile, Stall, Substance } from './types';
import { SUBSTANCES, inOrder } from './substances';
import { avoided } from './diet';

const upper = (s: string) => s.toLocaleUpperCase('vi');
const capitalise = (s: string) => upper(s.charAt(0)) + s.slice(1);

/** How the visitor refers to themselves when addressing this owner (doc 04 §6). */
export function selfTerm(ownerTerm: OwnerTerm): 'cháu' | 'em' {
  return ownerTerm === 'anh' || ownerTerm === 'chị' ? 'em' : 'cháu';
}

/** "a", "a hoặc b", "a, b hoặc c" (or with `conj` for English). */
function joinWith(items: string[], conj: string): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${conj} ${items[items.length - 1]}`;
}

/** The loud allergy lines the vendor reads, one per allergen (doc 04 §6). */
export function allergyWarnings(self: 'cháu' | 'em', allergies: Substance[]): { title: string; body: string }[] {
  return inOrder(allergies).map((s) => ({
    title: `${upper(self)} BỊ DỊ ỨNG ${upper(SUBSTANCES[s].vi)}`,
    body: `Xin đừng cho ${SUBSTANCES[s].vi} vào món của ${self}.`,
  }));
}

export interface OrderCard {
  greeting: string;
  items: { text: string; note?: string }[];
  warnings: { title: string; body: string }[];
  dietLine?: string;
  thanks: string;
  english: string;
}

export function buildOrderCard(stall: Stall, lines: OrderLine[], dishes: Dish[], profile: Profile): OrderCard {
  const term = stall.ownerTerm;
  const self = selfTerm(term);
  const resolved = lines.flatMap((line) => {
    const dish = dishes.find((d) => d.id === line.dishId);
    if (!dish) return [];
    const options = line.optionIds.flatMap((id) => dish.options.find((o) => o.id === id) ?? []);
    return [{ qty: line.qty, dish, options }];
  });

  const items = resolved.map(({ qty, dish, options }) => ({
    text: `${qty} × ${dish.nameVi}`,
    ...(options.length > 0 ? { note: `(${options.map((o) => o.vi).join(', ')})` } : {}),
  }));

  const allergies = inOrder(profile.allergies);
  const warnings = allergyWarnings(self, allergies);

  const avoid = inOrder(profile.avoid);
  const dietLine = avoid.length > 0
    ? `${capitalise(self)} không ăn: ${avoid.map((s) => SUBSTANCES[s].vi).join(', ')}.`
    : undefined;

  const orderEn = resolved
    .map(({ qty, dish, options }) =>
      `${qty} ${dish.nameVi}${options.length > 0 ? ` (${options.map((o) => o.en).join(', ')})` : ''}`)
    .join(', ');
  const english = [
    `Excuse me, I'd like ${orderEn}.`,
    allergies.length > 0 ? `I'm allergic to ${allergies.map((s) => SUBSTANCES[s].en).join(', ')}.` : '',
    avoid.length > 0 ? `I don't eat ${avoid.map((s) => SUBSTANCES[s].en).join(', ')}.` : '',
    'Thank you!',
  ].filter(Boolean).join(' ');

  return {
    greeting: `${capitalise(term)} ơi, cho ${self}:`,
    items,
    warnings,
    ...(dietLine !== undefined ? { dietLine } : {}),
    thanks: `${capitalise(self)} cảm ơn ${term} ạ`,
    english,
  };
}

export function buildDietQuestion(stall: Stall, dish: Dish, profile: Profile): { question: string; english: string } {
  const mine = avoided(profile);
  const doubtful = mine.filter((s) => dish.mayContain.includes(s) || dish.removable.includes(s));
  const asked = doubtful.length > 0 ? doubtful : mine;
  return {
    question: `${capitalise(stall.ownerTerm)} ơi, món ${dish.nameVi} có ${joinWith(asked.map((s) => SUBSTANCES[s].vi), 'hoặc')} không ạ?`,
    english: `Does ${dish.nameVi} contain ${joinWith(asked.map((s) => SUBSTANCES[s].en), 'or')}?`,
  };
}

/** Price range of the whole order, in thousands of đồng; unknown dishes count for nothing. */
export function orderTotal(lines: OrderLine[], dishes: Dish[]): { min: number; max: number } {
  return lines.reduce((sum, line) => {
    const dish = dishes.find((d) => d.id === line.dishId);
    return dish
      ? { min: sum.min + dish.price.min * line.qty, max: sum.max + dish.price.max * line.qty }
      : sum;
  }, { min: 0, max: 0 });
}
