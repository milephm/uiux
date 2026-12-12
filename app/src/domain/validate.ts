import type { Bilingual, BusyLevel, Dish, DishFacts, Ingredient, OrderOption, Photo, Stall, Substance } from './types';
import { SUBSTANCES } from './substances';

export type Errors = Record<string, string>;
export type Validated<T> = { ok: true; value: T } | { ok: false; errors: Errors };

const OWNER_TERMS = ['cô', 'chú', 'bác', 'bà', 'anh', 'chị', 'anh/chị'] as const;
const ARTS = ['bowl', 'baguette', 'glass', 'plate'] as const;
const FOOD_KINDS = ['noodles', 'banh_mi', 'rice', 'snacks', 'drinks_sweets', 'rolls', 'porridge'] as const;
const AREAS = ['old_quarter', 'bach_khoa', 'other'] as const;
const AVAILABILITY = ['daily', 'lunar_1_15', 'on_request'] as const;
const DATE_PRECISION = ['month', 'year'] as const;
const SUBSTANCE_KEYS = Object.keys(SUBSTANCES) as Substance[];

const MAX_NAME = 80;
const MAX_TEXT = 300;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Collects errors under dotted field paths and returns cleaned values (trimmed, unknown keys dropped). */
class Checker {
  readonly errors: Errors = {};
  private fail(path: string, msg: string): void { this.errors[path] = msg; }

  text(v: unknown, path: string, opts: { max?: number; required?: boolean } = {}): string {
    const max = opts.max ?? MAX_TEXT;
    if (typeof v !== 'string') { this.fail(path, 'Cần nhập chữ.'); return ''; }
    const t = v.trim();
    if (opts.required && t.length === 0) this.fail(path, 'Không được để trống.');
    else if (t.length > max) this.fail(path, `Tối đa ${max} ký tự.`);
    return t;
  }
  int(v: unknown, path: string, min: number, max: number): number {
    if (!isInt(v, min, max)) { this.fail(path, `Cần là số nguyên từ ${min} đến ${max}.`); return min; }
    return v;
  }
  num(v: unknown, path: string, min: number, max: number): number {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
      this.fail(path, `Cần là số từ ${min} đến ${max}.`); return min;
    }
    return v;
  }
  bool(v: unknown, path: string): boolean {
    if (typeof v !== 'boolean') { this.fail(path, 'Cần chọn có hoặc không.'); return false; }
    return v;
  }
  time(v: unknown, path: string): string {
    if (typeof v !== 'string' || !TIME_RE.test(v.trim())) { this.fail(path, 'Giờ phải có dạng HH:MM, ví dụ 05:30.'); return ''; }
    return v.trim();
  }
  date(v: unknown, path: string): string {
    const m = typeof v === 'string' ? DATE_RE.exec(v.trim()) : null;
    if (m) {
      const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const dt = new Date(Date.UTC(y, mo - 1, d));
      if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) return (v as string).trim();
    }
    this.fail(path, 'Ngày phải có dạng YYYY-MM-DD.');
    return '';
  }
  oneOf<T extends string>(v: unknown, path: string, allowed: readonly T[]): T {
    if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) {
      this.fail(path, 'Giá trị không hợp lệ.'); return allowed[0];
    }
    return v as T;
  }
  obj(v: unknown, path: string): Rec {
    if (!isRec(v)) { this.fail(path, 'Thiếu thông tin.'); return {}; }
    return v;
  }
  array(v: unknown, path: string, max: number): unknown[] {
    if (!Array.isArray(v)) { this.fail(path, 'Cần là một danh sách.'); return []; }
    if (v.length > max) { this.fail(path, `Tối đa ${max} mục.`); return []; }
    return v;
  }
  bilingual(v: unknown, path: string): Bilingual {
    const o = this.obj(v, path);
    return { en: this.text(o.en, `${path}.en`), vi: this.text(o.vi, `${path}.vi`) };
  }
  substances(v: unknown, path: string): Substance[] {
    const list = this.array(v, path, SUBSTANCE_KEYS.length);
    if (!list.every((s): s is Substance => typeof s === 'string' && (SUBSTANCE_KEYS as string[]).includes(s))) {
      this.fail(path, 'Có chất không nhận ra.'); return [];
    }
    return list;
  }
}

const PHOTO_KINDS = ['photo', 'logo'] as const;
const MAX_ADDRESS = 500;
const MAX_SOURCE = 80;

/** A picture address: one of our own files under /photos/, or an https address. */
function isPictureAddress(v: string): boolean {
  if (v.length === 0 || v.length > MAX_ADDRESS) return false;
  if (/^\/api\/photos\/[a-f0-9]{32}$/.test(v)) return true;
  if (v.startsWith('/photos/')) return !v.includes('..') && !v.includes('\\');
  return isHttps(v);
}

function isHttps(v: string): boolean {
  if (v.length === 0 || v.length > MAX_ADDRESS || !v.startsWith('https://')) return false;
  try { return new URL(v).protocol === 'https:'; } catch { return false; }
}

/** The optional `photo` of a stall or dish: `{}` when absent, otherwise the cleaned photo (errors under `photo.*`). */
function photoOf(c: Checker, input: unknown): { photo?: Photo } {
  if (input === undefined) return {};
  if (!isRec(input)) { c.errors.photo = 'Ảnh không hợp lệ.'; return {}; }
  const address = (key: 'src' | 'thumb', msg: string): string => {
    const v = input[key];
    if (typeof v !== 'string' || !isPictureAddress(v.trim())) { c.errors[`photo.${key}`] = msg; return ''; }
    return v.trim();
  };
  const ADDRESS_MSG = 'Địa chỉ ảnh phải bắt đầu bằng https:// hoặc /photos/, tối đa 500 ký tự.';
  const src = address('src', ADDRESS_MSG);
  const source = c.text(input.source, 'photo.source', { max: MAX_SOURCE, required: true });
  const fetchedOn = c.date(input.fetchedOn, 'photo.fetchedOn');
  const photo: Photo = { src, source, fetchedOn };
  if (input.thumb !== undefined) photo.thumb = address('thumb', ADDRESS_MSG);
  if (input.width !== undefined) {
    if (isInt(input.width, 1, 10_000)) photo.width = input.width;
    else c.errors['photo.width'] = 'Chiều rộng ảnh phải là số nguyên từ 1 đến 10000.';
  }
  if (input.kind !== undefined) photo.kind = c.oneOf(input.kind, 'photo.kind', PHOTO_KINDS);
  if (input.sourceUrl !== undefined) {
    const v = input.sourceUrl;
    if (typeof v === 'string' && isHttps(v.trim())) photo.sourceUrl = v.trim();
    else c.errors['photo.sourceUrl'] = 'Trang nguồn phải bắt đầu bằng https://, tối đa 500 ký tự.';
  }
  return { photo };
}

/** The optional `busyProfile` of a stall: hour (0–23) to level (1–3); errors under `busyProfile.<hour>`. */
function busyProfileOf(c: Checker, input: unknown): { busyProfile?: Partial<Record<number, BusyLevel>> } {
  if (input === undefined) return {};
  if (!isRec(input)) { c.errors.busyProfile = 'Cần là danh sách giờ và mức đông.'; return {}; }
  const profile: Partial<Record<number, BusyLevel>> = {};
  for (const [key, level] of Object.entries(input)) {
    const hour = Number(key);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || String(hour) !== key) { c.errors[`busyProfile.${key}`] = 'Giờ phải từ 0 đến 23.'; continue; }
    if (!isInt(level, 1, 3)) { c.errors[`busyProfile.${key}`] = 'Mức đông phải từ 1 đến 3.'; continue; }
    profile[hour] = level as BusyLevel;
  }
  return { busyProfile: profile };
}

/** The optional `facts` of a dish: each part a Bilingual; `{}` when nothing is given. */
function factsOf(c: Checker, input: unknown): { facts?: DishFacts } {
  if (input === undefined) return {};
  const o = c.obj(input, 'facts');
  const facts: DishFacts = {};
  for (const key of ['fishSauce', 'broth', 'spiceNote'] as const) {
    if (o[key] !== undefined) facts[key] = c.bilingual(o[key], `facts.${key}`);
  }
  return Object.keys(facts).length > 0 ? { facts } : {};
}

const done = <T>(c: Checker, value: T): Validated<T> =>
  Object.keys(c.errors).length > 0 ? { ok: false, errors: c.errors } : { ok: true, value };

export function validateStall(input: unknown): Validated<Stall> {
  const c = new Checker();
  if (!isRec(input)) return { ok: false, errors: { _: 'Dữ liệu không hợp lệ.' } };
  const geo = c.obj(input.geo, 'geo');
  const pattern = c.obj(input.pattern, 'pattern');
  const busy = c.array(input.busyHours, 'busyHours', 24);
  const extras = c.array(input.extras, 'extras', 12);
  const stall: Stall = {
    id: c.text(input.id, 'id', { max: 40, required: true }),
    number: c.int(input.number, 'number', 1, 999),
    name: c.text(input.name, 'name', { max: MAX_NAME, required: true }),
    ownerTerm: c.oneOf(input.ownerTerm, 'ownerTerm', OWNER_TERMS),
    kind: c.bilingual(input.kind, 'kind'),
    art: c.oneOf(input.art, 'art', ARTS),
    ...(input.foodKind !== undefined ? { foodKind: c.oneOf(input.foodKind, 'foodKind', FOOD_KINDS) } : {}),
    landmark: c.bilingual(input.landmark, 'landmark'),
    geo: { lat: c.num(geo.lat, 'geo.lat', 20.9, 21.2), lng: c.num(geo.lng, 'geo.lng', 105.7, 106.0) },
    pattern: {
      opens: c.time(pattern.opens, 'pattern.opens'),
      usuallyEndsBy: c.time(pattern.usuallyEndsBy, 'pattern.usuallyEndsBy'),
      untilSoldOut: c.bool(pattern.untilSoldOut, 'pattern.untilSoldOut'),
    },
    busyHours: busy.map((h, i) => c.int(h, `busyHours.${i}`, 0, 23)),
    ...busyProfileOf(c, input.busyProfile),
    ...(input.area !== undefined ? { area: c.oneOf(input.area, 'area', AREAS) } : {}),
    ...(input.foundedYear !== undefined ? { foundedYear: c.int(input.foundedYear, 'foundedYear', 1800, 2100) } : {}),
    ...(input.ownerName !== undefined ? { ownerName: c.text(input.ownerName, 'ownerName', { max: MAX_NAME }) } : {}),
    cashOnly: c.bool(input.cashOnly, 'cashOnly'),
    extras: extras.map((e, i) => c.bilingual(e, `extras.${i}`)),
    allowOwnerPhotos: c.bool(input.allowOwnerPhotos, 'allowOwnerPhotos'),
    listed: c.bool(input.listed, 'listed'),
    dataConfirmedOn: c.date(input.dataConfirmedOn, 'dataConfirmedOn'),
    ...(input.demo !== undefined ? { demo: c.bool(input.demo, 'demo') } : {}),
    ...photoOf(c, input.photo),
  };
  return done(c, stall);
}

export function validateDish(input: unknown): Validated<Dish> {
  const c = new Checker();
  if (!isRec(input)) return { ok: false, errors: { _: 'Dữ liệu không hợp lệ.' } };
  const price = c.obj(input.price, 'price');
  const min = c.int(price.min, 'price.min', 1, 2000);
  const max = c.int(price.max, 'price.max', 1, 2000);
  if (!('price.min' in c.errors) && !('price.max' in c.errors) && min > max) {
    c.errors['price.max'] = 'Giá cao nhất phải không nhỏ hơn giá thấp nhất.';
  }
  const spice = input.spice;
  if (!isInt(spice, 0, 3)) c.errors.spice = 'Độ cay phải từ 0 đến 3.';
  const ingredients = c.array(input.ingredients, 'ingredients', 30);
  const options = c.array(input.options, 'options', 12);
  const howToEat = c.array(input.howToEat, 'howToEat', 8);
  const optionalDate = (key: 'vendorConfirmedOn' | 'associationVerifiedOn' | 'stallConfirmedOn'): Partial<Dish> =>
    input[key] !== undefined ? { [key]: c.date(input[key], key) } : {};
  const dish: Dish = {
    id: c.text(input.id, 'id', { max: 60, required: true }),
    stallId: c.text(input.stallId, 'stallId', { max: 40, required: true }),
    nameVi: c.text(input.nameVi, 'nameVi', { max: MAX_NAME, required: true }),
    sayIt: c.text(input.sayIt, 'sayIt'),
    desc: c.bilingual(input.desc, 'desc'),
    price: {
      min, max, confirmedOn: c.date(price.confirmedOn, 'price.confirmedOn'),
      ...(price.source !== undefined ? { source: c.text(price.source, 'price.source') } : {}),
      ...(price.datePrecision !== undefined
        ? { datePrecision: c.oneOf(price.datePrecision, 'price.datePrecision', DATE_PRECISION) } : {}),
    },
    spice: isInt(spice, 0, 3) ? (spice as Dish['spice']) : 0,
    ingredients: ingredients.map((x, i): Ingredient => {
      const o = c.obj(x, `ingredients.${i}`);
      return { vi: c.text(o.vi, `ingredients.${i}.vi`, { required: true }), en: c.text(o.en, `ingredients.${i}.en`, { required: true }) };
    }),
    contains: c.substances(input.contains, 'contains'),
    mayContain: c.substances(input.mayContain, 'mayContain'),
    removable: c.substances(input.removable, 'removable'),
    options: options.map((x, i): OrderOption => {
      const o = c.obj(x, `options.${i}`);
      return {
        id: c.text(o.id, `options.${i}.id`, { max: 40, required: true }),
        vi: c.text(o.vi, `options.${i}.vi`, { required: true }),
        en: c.text(o.en, `options.${i}.en`, { required: true }),
      };
    }),
    availability: c.oneOf(input.availability, 'availability', AVAILABILITY),
    ...optionalDate('vendorConfirmedOn'),
    ...optionalDate('associationVerifiedOn'),
    ...optionalDate('stallConfirmedOn'),
    howToEat: howToEat.map((x, i) => c.bilingual(x, `howToEat.${i}`)),
    ...factsOf(c, input.facts),
    listed: c.bool(input.listed, 'listed'),
    ...photoOf(c, input.photo),
  };
  return done(c, dish);
}
