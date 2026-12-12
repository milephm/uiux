import type { Dish, OrderLine, OwnerTerm, Profile, Stall, Substance } from './types';
import { SUBSTANCES, inOrder } from './substances';
import { avoided, dietFit, isConfirmed, others } from './diet';

const upper = (s: string) => s.toLocaleUpperCase('vi');
const capitalise = (s: string) => upper(s.charAt(0)) + s.slice(1);

/** How the visitor refers to themselves when addressing this owner (doc 04 §6). */
export function selfTerm(ownerTerm: OwnerTerm): 'cháu' | 'em' {
  return ownerTerm === 'anh' || ownerTerm === 'chị' || ownerTerm === 'anh/chị' ? 'em' : 'cháu';
}

/**
 * How the visitor talks to the vendor on the cards (Settings). `auto` follows each stall's own term (doc 04 §6);
 * `toi` keeps the stall's term for the vendor but says "tôi" for the visitor: neutral, right at any age.
 */
export type Address = 'auto' | 'toi' | 'co_chu' | 'anh_chi';
export const ADDRESSES: readonly Address[] = ['auto', 'toi', 'co_chu', 'anh_chi'];
const FIXED: Record<Exclude<Address, 'auto' | 'toi'>, { term: string; self: string }> = {
  co_chu: { term: 'cô/chú', self: 'cháu' },
  anh_chi: { term: 'anh/chị', self: 'em' },
};

/** A saved choice from an older version: "bạn · mình" was replaced by "tôi", which is polite to an older vendor too. */
export function readAddress(v: unknown): Address | undefined {
  if (v === 'ban') return 'toi';
  return (ADDRESSES as readonly unknown[]).includes(v) ? (v as Address) : undefined;
}

/** What the visitor calls the vendor and themselves on a card. */
export function addressTerms(ownerTerm: OwnerTerm, address: Address = 'auto'): { term: string; self: string } {
  if (address === 'auto') return { term: ownerTerm, self: selfTerm(ownerTerm) };
  if (address === 'toi') return { term: ownerTerm, self: 'tôi' };
  return FIXED[address];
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
export type OrderNote = 'less_spicy' | 'no_herbs' | 'no_onion' | 'no_msg' | 'sauce_aside' | 'take_away';
/** The notes in the order they are printed on the card. */
export const ORDER_NOTES: readonly OrderNote[] = ['less_spicy', 'no_herbs', 'no_onion', 'no_msg', 'sauce_aside', 'take_away'];
export const NOTE_TEXT: Record<OrderNote, { vi: string; en: string }> = {
  less_spicy: { vi: 'ít cay', en: 'less spicy' },
  no_herbs: { vi: 'không rau thơm', en: 'no herbs' },
  no_onion: { vi: 'không hành', en: 'no spring onion' },
  no_msg: { vi: 'không mì chính', en: 'no MSG' },
  sauce_aside: { vi: 'nước chấm để riêng', en: 'sauce on the side' },
  take_away: { vi: 'mang đi', en: 'take away' },
};

/** The longest note a visitor may type for the cook. */
export const CUSTOM_NOTE_MAX = 120;

/**
 * A note the visitor typed. `vi` is its Vietnamese translation when one was made; without it the card shows the
 * words as typed under a label that says they were not translated, so the vendor knows to ask.
 */
export interface CustomNote { text: string; vi?: string }

/** The line the vendor reads for a typed note; undefined when there is none. */
export function customNoteLine(note: CustomNote | undefined): string | undefined {
  const text = note?.text.trim() ?? '';
  if (text === '') return undefined;
  const vi = note?.vi?.trim() ?? '';
  return vi !== '' ? `Ghi chú: ${vi}` : `Khách ghi (chưa dịch): ${text}`;
}

/** The order as one short sentence to read aloud: "Cho em 1 Bánh rán đường, 1 Bánh rán mật". It leaves out the vendor's address term. */
export function spokenOrder(card: Pick<OrderCard, 'greeting' | 'items'>): string {
  const ask = card.greeting.replace(/^.*? ơi, /, '').replace(/:$/, '');
  return `${capitalise(ask)} ${card.items.map((i) => i.text.replace(' × ', ' ')).join(', ')}`;
}

export interface OrderCard {
  greeting: string;
  items: { text: string; note?: string }[];
  warnings: { title: string; body: string }[];
  dietLine?: string;
  /** "Cháu ăn chay" for a vegetarian or vegan profile: the short way to say it, above the list of what is avoided. */
  dietHeading?: string;
  /** The order's notes for the cook, e.g. "Ít cay, mang đi ạ."; absent when there are none. */
  noteLine?: string;
  /** What the visitor typed for the cook, translated when it could be: "Ghi chú: cho thêm chanh". */
  customLine?: string;
  /** Asks the vendor, by their own address term, whether they can make it: "Cô có làm được không ạ?" */
  question: string;
  thanks: string;
  english: string;
}

export function buildOrderCard(
  stall: Stall, lines: OrderLine[], dishes: Dish[], profile: Profile, notes: OrderNote[] = [], address: Address = 'auto',
  custom?: CustomNote,
): OrderCard {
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
  const customLine = customNoteLine(custom);
  const typedNote = custom?.text.trim() ?? '';
  const english = [
    `Excuse me, I'd like ${orderEn}.`,
    chosen.length > 0 ? `Note: ${chosen.map((n) => NOTE_TEXT[n].en).join(', ')}.` : '',
    typedNote !== '' ? `Your note: ${typedNote}${/[.!?]$/.test(typedNote) ? '' : '.'}` : '',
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
    ...(customLine !== undefined ? { customLine } : {}),
    question: `${capitalise(term)} có làm được không ạ?`,
    // "Tôi cảm ơn" sounds stiff; with "tôi" the thanks leaves the self out.
    thanks: self === 'tôi' ? `Cảm ơn ${term} ạ` : `${capitalise(self)} cảm ơn ${term} ạ`,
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
