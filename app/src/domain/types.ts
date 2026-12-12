import type { TourConfig } from './tour';
export type Lang = 'en' | 'vi';
export type Bilingual = { en: string; vi: string };

export type Substance =
  | 'meat' | 'pork' | 'fish' | 'shellfish' | 'bone_broth' | 'fish_sauce'
  | 'egg' | 'dairy' | 'peanut' | 'tree_nut' | 'gluten' | 'soy' | 'sesame';

export type OwnerTerm = 'cô' | 'chú' | 'bác' | 'bà' | 'anh' | 'chị' | 'anh/chị';
/**
 * What a vendor reports. `few_left`: still selling, but the rest is kept for regulars, so visitors and groups
 * should go elsewhere for now (H7).
 */
export type StallStatus = 'open' | 'few_left' | 'sold_out' | 'closed';

export type StallArt = 'bowl' | 'baguette' | 'glass' | 'plate';
/** What a stall mostly sells, for the "Kind of food" filter. Not the same thing as its drawing (`art`). */
export type FoodKind = 'noodles' | 'banh_mi' | 'rice' | 'snacks' | 'drinks_sweets' | 'rolls' | 'porridge';
/** The part of Hà Nội a stall is in, for the line under the Home greeting. */
export type Area = 'old_quarter' | 'bach_khoa' | 'other';
/** How busy a stall usually is in one hour: 1 quiet, 2 getting busy, 3 busiest. */
export type BusyLevel = 1 | 2 | 3;

/** A photo of a dish or of a shop, with where it came from. */
export interface Photo {
  /** The large image: a path under /photos/ or an https address. */
  src: string;
  /** The small image for lists; `src` is used when absent. */
  thumb?: string;
  /** Width of the large image in px. The Home hero only uses photos of 640 or more. */
  width?: number;
  /** A logo is shown whole on a plain ground, never cropped. */
  kind?: 'photo' | 'logo';
  /** "beFood", "shop website", … */
  source: string;
  /** The page it was taken from. */
  sourceUrl?: string;
  /** YYYY-MM-DD */
  fetchedOn: string;
}

export interface Stall {
  id: string;
  number: number;
  name: string;
  ownerTerm: OwnerTerm;
  kind: Bilingual;
  art: StallArt;
  /** Absent on a stall saved before kinds existed: `foodKindOf` then falls back on the drawing. */
  foodKind?: FoodKind;
  landmark: Bilingual;
  geo: { lat: number; lng: number };
  pattern: { opens: string; usuallyEndsBy: string; untilSoldOut: boolean };
  busyHours: number[];
  /** Usual busy level per hour of the day; when absent the chart is drawn from `busyHours`. */
  busyProfile?: Partial<Record<number, BusyLevel>>;
  area?: Area;
  /** Only where a source states it. */
  foundedYear?: number;
  /** The owner's first name, set in the back office; never part of the demo data. */
  ownerName?: string;
  cashOnly: boolean;
  extras: Bilingual[];
  allowOwnerPhotos: boolean;
  listed: boolean;
  dataConfirmedOn: string;
  demo?: boolean;
  /** The shop's logo or banner when there is one. */
  photo?: Photo;
}

export interface Ingredient { vi: string; en: string }
export interface OrderOption { id: string; vi: string; en: string }

/** What the Dish page tells about a dish beyond the lists; each part falls back on the dish's other fields. */
export interface DishFacts { fishSauce?: Bilingual; broth?: Bilingual; spiceNote?: Bilingual }

export interface Dish {
  id: string;
  stallId: string;
  nameVi: string;
  sayIt: string;
  desc: Bilingual;
  /** `datePrecision`: the source gives only the month or the year of `confirmedOn` (stored as its first day); absent means the day. */
  price: { min: number; max: number; confirmedOn: string; source?: string; datePrecision?: 'month' | 'year' };
  spice: 0 | 1 | 2 | 3;
  ingredients: Ingredient[];
  contains: Substance[];
  mayContain: Substance[];
  removable: Substance[];
  options: OrderOption[];
  availability: 'daily' | 'lunar_1_15' | 'on_request';
  vendorConfirmedOn?: string;
  associationVerifiedOn?: string;
  /**
   * The day the stall's owner confirmed these ingredients themselves on `/vendor`. On a demo place the facts came
   * from published recipes until then; an association edit of the facts clears it (`withoutStaleStallConfirmation`).
   */
  stallConfirmedOn?: string;
  howToEat: Bilingual[];
  facts?: DishFacts;
  listed: boolean;
  /** A photo of this dish at this shop. */
  photo?: Photo;
}

export interface Dataset { stalls: Stall[]; dishes: Dish[]; /** The walking tour; the default tour when absent. */ tour?: TourConfig }

export interface Profile {
  preset?: 'vegetarian' | 'vegan' | 'no_pork';
  avoid: Substance[];
  allergies: Substance[];
  /** Things the visitor typed in themselves ("+ Other"). The app cannot check dishes for them, so they always mean "ask first". */
  otherAvoid?: string[];
  otherAllergies?: string[];
}

export interface StatusUpdate { stallId: string; status: StallStatus; at: string; source: 'vendor' | 'association' }
export interface OrderLine { dishId: string; qty: number; optionIds: string[] }
export interface Correction {
  id: string; stallId: string; dishId?: string; text: string; category?: 'price' | 'hours' | 'ingredients' | 'other';
  /** `vendor`: the stall's owner (a "Sửa:" message, a change form, or a price or hours edit, logged as approved).
   *  `regular`: kept only for reports saved before vendors had their own source. */
  source: 'vendor' | 'visitor' | 'regular'; status: 'pending' | 'approved' | 'rejected'; createdAt: string;
}
export interface BookingRequest {
  /** `slot` is '08:30' or '09:30' on a request made with the old form, the tour's start time on a newer one. */
  id: string; date: string; slot: string; groupSize: number;
  contactName: string; contact: string; dietNote: string;
  status: 'pending' | 'confirmed' | 'declined'; createdAt: string;
}
