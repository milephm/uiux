import type { Dish, OrderLine, OwnerTerm, Profile, Stall, Substance } from './types';
import { SUBSTANCES, inOrder } from './substances';
import { avoided, dietFit, isConfirmed, others } from './diet';

const upper = (s: string) => s.toLocaleUpperCase('vi');
const capitalise = (s: string) => upper(s.charAt(0)) + s.slice(1);

/** How the visitor refers to themselves when addressing this owner (doc 04 §6). */
export function selfTerm(ownerTerm: OwnerTerm): 'cháu' | 'em' {
  return ownerTerm === 'anh' || ownerTerm === 'chị' || ownerTerm === 'anh/chị' ? 'em' : 'cháu';
}

/** How the visitor talks to the vendor on the cards (Settings). `auto` follows each stall's own term (doc 04 §6). */
export type Address = 'auto' | 'co_chu' | 'anh_chi' | 'ban';
export const ADDRESSES: readonly Address[] = ['auto', 'co_chu', 'anh_chi', 'ban'];
const FIXED: Record<Exclude<Address, 'auto'>, { term: string; self: string }> = {
  co_chu: { term: 'cô/chú', self: 'cháu' },
  anh_chi: { term: 'anh/chị', self: 'em' },
  // Neutral: no age or gender in it, and polite enough for a stall.
  ban: { term: 'bạn', self: 'mình' },
};

/** What the visitor calls the vendor and themselves on a card. */
export function addressTerms(ownerTerm: OwnerTerm, address: Address = 'auto'): { term: string; self: string } {
  return address === 'auto' ? { term: ownerTerm, self: selfTerm(ownerTerm) } : FIXED[address];
}

/** "a", "a hoặc b", "a, b hoặc c" (or with `conj`, e.g. "và" for the can-omit question, or English "or"/"and"). */
function joinWith(items: string[], conj: string): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${conj} ${items[items.length - 1]}`;
}

/** The loud allergy lines the vendor reads, one per allergen (doc 04 §6). */
export function allergyWarnings(self: string, allergies: Substance[], typed: string[] = []): { title: string; body: string }[] {
  // What the visitor typed in is shown as they wrote it.
  const names = [...inOrder(allergies).map((s) => SUBSTANCES[s].vi), ...typed.map((t) => t.trim()).filter(Boolean)];
  return names.map((name) => ({
    title: `${upper(self)} BỊ DỊ ỨNG ${upper(name)}`,
    body: `Xin đừng cho ${name} vào món của ${self}. Một chút cũng nguy hiểm.`,
  }));
}

/** "Cháu không ăn: thịt, thịt lợn." (doc 04 §6); undefined when there is nothing to avoid. */
export function dietLine(self: string, avoid: Substance[], typed: string[] = []): string | undefined {
  const items = [...inOrder(avoid).map((s) => SUBSTANCES[s].vi), ...typed.map((t) => t.trim()).filter(Boolean)];
  return items.length > 0 ? `${capitalise(self)} không ăn: ${items.join(', ')}.` : undefined;
}

/** What a visitor can ask of the cook for the whole order. */
export type OrderNote = 'less_spicy' | 'no_herbs' | 'take_away';
/** The notes in the order they are printed on the card. */
export const ORDER_NOTES: readonly OrderNote[] = ['less_spicy', 'no_herbs', 'take_away'];
const NOTE_TEXT: Record<OrderNote, { vi: string; en: string }> = {
  less_spicy: { vi: 'ít cay', en: 'less spicy' },
  no_herbs: { vi: 'không rau thơm', en: 'no herbs' },
  take_away: { vi: 'mang đi', en: 'take away' },
};

export interface OrderCard {
  greeting: string;
  items: { text: string; note?: string }[];
  warnings: { title: string; body: string }[];
  dietLine?: string;
  /** "Cháu ăn chay" for a vegetarian or vegan profile: the short way to say it, above the list of what is avoided. */
  dietHeading?: string;
  /** The order's notes for the cook, e.g. "Ít cay, mang đi ạ."; absent when there are none. */
  noteLine?: string;
  /** Asks the vendor, by their own address term, whether they can make it: "Cô có làm được không ạ?" */
  question: string;
  thanks: string;
  english: string;
}

export function buildOrderCard(stall: Stall, lines: OrderLine[], dishes: Dish[], profile: Profile, notes: OrderNote[] = [], address: Address = 'auto'): OrderCard {
  const { term, self } = addressTerms(stall.ownerTerm, address);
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
  const otherAllergies = profile.otherAllergies ?? [];
  const warnings = allergyWarnings(self, allergies, otherAllergies);

  const avoid = inOrder(profile.avoid);
  const otherAvoid = profile.otherAvoid ?? [];
  const diet = dietLine(self, avoid, otherAvoid);
  const allergiesEn = [...allergies.map((s) => SUBSTANCES[s].en), ...otherAllergies];
  const avoidEn = [...avoid.map((s) => SUBSTANCES[s].en), ...otherAvoid];

  const chosen = ORDER_NOTES.filter((n) => notes.includes(n));
  const noteLine = chosen.length > 0 ? `${capitalise(chosen.map((n) => NOTE_TEXT[n].vi).join(', '))} ạ.` : undefined;

  const orderEn = resolved
    .map(({ qty, dish, options }) =>
      `${qty} ${dish.nameVi}${options.length > 0 ? ` (${options.map((o) => o.en).join(', ')})` : ''}`)
    .join(', ');
  const english = [
    `Excuse me, I'd like ${orderEn}.`,
    chosen.length > 0 ? `Note: ${chosen.map((n) => NOTE_TEXT[n].en).join(', ')}.` : '',
    allergiesEn.length > 0 ? `I'm allergic to ${allergiesEn.join(', ')}.` : '',
    avoidEn.length > 0 ? `I don't eat ${avoidEn.join(', ')}.` : '',
    'Thank you.',
  ].filter(Boolean).join(' ');

  return {
    greeting: `${capitalise(term)} ơi, cho ${self}:`,
    items,
    warnings,
    ...(diet !== undefined ? { dietLine: diet } : {}),
    ...(diet !== undefined && (profile.preset === 'vegetarian' || profile.preset === 'vegan')
      ? { dietHeading: `${capitalise(self)} ${profile.preset === 'vegan' ? 'ăn thuần chay' : 'ăn chay'}` } : {}),
    ...(noteLine !== undefined ? { noteLine } : {}),
    question: `${capitalise(term)} có làm được không ạ?`,
    thanks: `${capitalise(self)} cảm ơn ${term} ạ`,
    english,
  };
}

export interface DietQuestion {
  kind: 'contains' | 'can_omit';
  substances: Substance[];
  question: string;
  english: string;
}

/**
 * Doc 04 §6. None for a dish that is not for you (it contains something avoided that cannot be left out).
 * Otherwise first "does it contain X?" for what the dish may contain (or, when the dish is unconfirmed,
 * everything avoided); then "can it be made without Y?" for what the stall can leave out and was not
 * already asked about.
 */
export function buildDietQuestions(stall: Stall, dish: Dish, profile: Profile, address: Address = 'auto'): DietQuestion[] {
  if (dietFit(dish, profile).fit === 'not_for_you') return [];
  const mine = avoided(profile);
  const term = capitalise(addressTerms(stall.ownerTerm, address).term);
  const contains = isConfirmed(dish) ? mine.filter((s) => dish.mayContain.includes(s)) : mine;
  const canOmit = mine.filter((s) => dish.removable.includes(s) && !contains.includes(s));
  // What the visitor typed in is always asked about, as they wrote it.
  const typed = others(profile);
  const out: DietQuestion[] = [];
  if (contains.length > 0 || typed.length > 0) {
    out.push({
      kind: 'contains', substances: contains,
      question: `${term} ơi, món ${dish.nameVi} có ${joinWith([...contains.map((s) => SUBSTANCES[s].vi), ...typed], 'hoặc')} không ạ?`,
      english: `Does ${dish.nameVi} contain ${joinWith([...contains.map((s) => SUBSTANCES[s].en), ...typed], 'or')}?`,
    });
  }
  if (canOmit.length > 0) {
    out.push({
      kind: 'can_omit', substances: canOmit,
      question: `${term} ơi, món ${dish.nameVi} không cho ${joinWith(canOmit.map((s) => SUBSTANCES[s].vi), 'và')} được không ạ?`,
      english: `Can ${dish.nameVi} be made without ${joinWith(canOmit.map((s) => SUBSTANCES[s].en), 'and')}?`,
    });
  }
  return out;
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
