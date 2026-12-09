/// <reference types="node" />
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { dietFit } from '../domain/diet';
import type { Dish, Substance } from '../domain/types';
import { isTourConfig } from '../domain/tour';
import { validateDish, validateStall } from '../domain/validate';
import { DEMO, SIMILAR } from './places';
import { DEMO_PHOTOS } from './photos';

const BEFOOD_DIR = join(process.cwd(), '../docs/demo-data/befood');

/** The beFood extract that feeds each beFood place. */
const BEFOOD_FILE: Record<string, string> = {
  d04: 'bun-cha-dac-kim-duong-thanh-1286.json',
  d05: 'bach-phuong-bun-bo-nam-bo-hang-dieu-1254.json',
  d06: 'banh-mi-bami-bread-hang-bac-25618.json',
  d07: 'che-huong-hai-85-hang-bac-1721.json',
  d08: 'bun-rieu-hang-bac-1665.json',
  d09: 'ba-thin-xoi-che-banh-troi-bat-dan-15764.json',
  d10: 'chao-suon-co-la-ly-quoc-su-1484.json',
  d11: 'bun-dau-mam-tom-goc-da-ngo-gach-2202.json',
  d12: 'banh-ran-co-truyen-52-hang-chieu-15793.json',
  d13: 'pho-bo-com-rang-duy-nhat-giai-phong-8314.json',
  d14: 'bun-bo-hue-lan-chi-dai-co-viet-9934.json',
  d15: 'com-tam-phuong-anh-bach-mai-6132.json',
  d16: 'chao-37-bach-mai-11208.json',
  d17: 'banh-mi-pate-tin-tin-bach-mai-16401.json',
  d18: '77-banh-xeo-banh-hoi-quy-nhon-dai-co-viet-69076.json',
  d19: 'banh-trang-tron-co-toan-ta-quang-buu-22043.json',
  d20: 'chanh-quan-goi-cuon-mam-nem-pho-vong-17056.json',
  d21: 'min-cafe-tea-cafe-muoi-hue-le-thanh-nghi-79579.json',
  d22: 'banh-troi-tau-che-4-mua-bach-mai-23433.json',
  d23: 'bun-oc-suon-co-sau-doan-thi-diem-1190.json',
  d24: 'mien-luon-gia-truyen-co-thien-dinh-ngang-thai-thinh-38341.json',
  d25: 'banh-goi-ha-phuong-goc-de-68900.json',
  d26: 'che-buoi-tu-dinh-tran-thai-tong-12503.json',
  d27: 'bun-oc-co-beo-hoe-nhai-2522.json',
};

/** The street of each place, as its source writes the address. */
const STREET: Record<string, string> = {
  d01: 'Nguyễn Hữu Huân', d02: 'Nguyễn Hữu Huân', d03: 'Hàng Gà', d04: 'Đường Thành',
  d05: 'Hàng Điếu', d06: 'Hàng Bạc', d07: 'Hàng Bạc', d08: 'Hàng Bạc',
  d09: 'Bát Đàn', d10: 'Lý Quốc Sư', d11: 'Ngõ Gạch', d12: 'Hàng Chiếu',
  d13: 'Giải Phóng', d14: 'Đại Cồ Việt', d15: 'Bạch Mai', d16: 'Bạch Mai', d17: 'Bạch Mai',
  d18: 'Đại Cồ Việt', d19: 'Tạ Quang Bửu', d20: 'Phố Vọng', d21: 'Lê Thanh Nghị', d22: 'Bạch Mai',
  d23: 'Đoàn Thị Điểm', d24: 'Thái Thịnh', d25: 'Gốc Đề', d26: 'Trần Thái Tông', d27: 'Hòe Nhai',
};

interface Extract {
  restaurant: { name: string; address: string; geo: { lat: number; lng: number }; hours: string[] };
  items: { name: string; price: number; active?: number }[];
}
const extract = (stallId: string): Extract =>
  JSON.parse(readFileSync(join(BEFOOD_DIR, BEFOOD_FILE[stallId]), 'utf8')) as Extract;

/** How a dish name is matched to a beFood item: Unicode-normalised, sales tags left out, spaces tidied, case-folded. */
const TAGS = /\(\s*(best\s*sel+er|must\s*try|cốc\s*giấy)\s*\)/giu;
const key = (name: string) => name.normalize('NFC').replace(TAGS, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
  .replace(/\s+/g, ' ').trim().toLocaleLowerCase('vi');

const dish = (nameVi: string): Dish => {
  const found = DEMO.dishes.find((d) => d.nameVi === nameVi);
  if (!found) throw new Error(`no demo dish ${nameVi}`);
  return found;
};

test('there are 27 valid places numbered 1 to 27, all demo, every dish and stall confirmed on 28 Nov 2026', () => {
  const numbers = Array.from({ length: 27 }, (_, i) => i + 1);
  expect(DEMO.stalls.map((s) => s.number)).toEqual(numbers);
  expect(DEMO.stalls.map((s) => s.id)).toEqual(numbers.map((n) => 'd' + String(n).padStart(2, '0')));
  for (const s of DEMO.stalls) {
    expect(validateStall(s).ok).toBe(true);
    expect(s.demo).toBe(true);
    expect(s.listed).toBe(true);
    expect(s.allowOwnerPhotos).toBe(false);
    expect(s.busyHours).toEqual([]);
    expect(s.extras).toEqual([]);
    expect(s.pattern.untilSoldOut).toBe(false);
    expect(s.dataConfirmedOn).toBe('2026-11-28');
  }
  for (const d of DEMO.dishes) {
    expect(validateDish(d)).toEqual({ ok: true, value: d });
    expect(d.vendorConfirmedOn).toBe('2026-11-28');
    expect(d.associationVerifiedOn).toBe('2026-11-28');
    expect(d.price.source).toMatch(/^(beFood|shop menu|press)$/);
  }
});

test('every place has 1 to 6 dishes and every dish belongs to a place', () => {
  const ids = new Set(DEMO.stalls.map((s) => s.id));
  for (const s of DEMO.stalls) {
    const n = DEMO.dishes.filter((d) => d.stallId === s.id).length;
    expect(n, s.name).toBeGreaterThanOrEqual(1);
    expect(n, s.name).toBeLessThanOrEqual(6);
  }
  for (const d of DEMO.dishes) expect(ids.has(d.stallId), d.id).toBe(true);
  expect(new Set(DEMO.dishes.map((d) => d.id)).size).toBe(DEMO.dishes.length);
});

/** Straight-line distance in metres. */
const metres = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
};
const BACH_KHOA = { lat: 21.00505, lng: 105.8435 };
const numbered = (from: number, to: number) => DEMO.stalls.filter((s) => s.number >= from && s.number <= to);

test('places 1-12 are in the Old Quarter, 13-22 within 1.2 km of Bách Khoa, 23-27 elsewhere in Hà Nội', () => {
  for (const s of numbered(1, 12)) {
    expect(s.geo.lat, s.id).toBeGreaterThan(21.028); expect(s.geo.lat, s.id).toBeLessThan(21.040);
    expect(s.geo.lng, s.id).toBeGreaterThan(105.844); expect(s.geo.lng, s.id).toBeLessThan(105.857);
  }
  for (const s of numbered(13, 22)) expect(metres(s.geo, BACH_KHOA), s.id).toBeLessThan(1200);
  for (const s of numbered(23, 27)) {
    expect(metres(s.geo, BACH_KHOA), s.id).toBeGreaterThan(1200);
    expect(s.geo.lat, s.id).toBeGreaterThan(20.95); expect(s.geo.lat, s.id).toBeLessThan(21.10);
    expect(s.geo.lng, s.id).toBeGreaterThan(105.75); expect(s.geo.lng, s.id).toBeLessThan(105.90);
  }
});

test('every beFood price matches the saved beFood extract', () => {
  const fromBeFood = DEMO.dishes.filter((d) => d.price.source === 'beFood');
  expect(new Set(fromBeFood.map((d) => d.stallId))).toEqual(new Set(Object.keys(BEFOOD_FILE)));
  for (const d of fromBeFood) {
    const items = extract(d.stallId).items.filter((i) => key(i.name) === key(d.nameVi));
    expect(items, `${d.id} matches one item by name`).toHaveLength(1);
    expect(items[0].active, `${d.id} is an active item`).toBe(1);
    expect(d.price.min * 1000).toBe(items[0].price);
    expect(d.price.max).toBe(d.price.min);
    expect(d.price.confirmedOn).toBe('2026-11-24');
  }
});

test('beFood places take position, hours and address from the extract', () => {
  for (const [stallId] of Object.entries(BEFOOD_FILE)) {
    const s = DEMO.stalls.find((x) => x.id === stallId)!;
    const r = extract(stallId).restaurant;
    expect(s.geo).toEqual({ lat: Number(r.geo.lat.toFixed(5)), lng: Number(r.geo.lng.toFixed(5)) });
    expect(s.pattern.opens).toBe(r.hours.map((h) => h.slice(0, 5)).sort()[0]);
    expect(s.pattern.usuallyEndsBy).toBe(r.hours.map((h) => h.slice(6)).sort().at(-1));
    expect(s.landmark.vi).toBe(r.address.split(',')[0].trim());
  }
});

test('spot checks against the research', () => {
  expect(dish('Bún chả Ta').price).toMatchObject({ min: 80, max: 80, source: 'shop menu' });
  expect(dish('Cafe trứng').contains).toContain('egg');
  expect(dish('Bún bò Nam Bộ').contains).toContain('peanut');
  expect(dish('Bánh cuốn nhân thịt lợn').price).toMatchObject({ min: 45, max: 45, source: 'press' });
  expect(dish('Bánh cuốn nhân thịt lợn').contains).toEqual(expect.arrayContaining(['pork', 'fish_sauce', 'bone_broth']));
  expect(DEMO.stalls.find((s) => s.id === 'd03')).toMatchObject({
    landmark: { vi: '14 Hàng Gà' }, pattern: { opens: '06:30', usuallyEndsBy: '22:00' },
  });
  expect(DEMO.stalls.find((s) => s.id === 'd10')?.ownerTerm).toBe('cô');
  expect(DEMO.stalls.find((s) => s.id === 'd09')?.ownerTerm).toBe('bà');
  expect(DEMO.stalls.filter((s) => s.ownerTerm === 'anh/chị')).toHaveLength(21);
  expect(DEMO.stalls.filter((s) => s.ownerTerm === 'cô').map((s) => s.id)).toEqual(['d10', 'd19', 'd23', 'd24', 'd27']);
  expect(dish('Cafe muối').price).toMatchObject({ min: 30, source: 'beFood' });
  expect(dish('Bún bò thập cẩm').contains).toEqual(expect.arrayContaining(['shellfish', 'pork', 'bone_broth']));
});

test('confirmed demo dishes can be "Fits", but never for a profile that avoids something they contain or may contain', () => {
  const vegan = { avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy'] as Substance[], allergies: [] };
  const vegetarian = { avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce'] as Substance[], allergies: [] };
  const fits = (profile: typeof vegan) => DEMO.dishes.filter((d) => dietFit(d, profile).fit === 'fits').map((d) => d.id);
  // Vegetarian: the vegetarian spring rolls and the tofu dish at Bún Chả Ta (soy-based sauces, no fish sauce), and sweets.
  expect(fits(vegetarian)).toEqual(expect.arrayContaining(['d01-bun-nem-chay-ta', 'd01-bun-dau-chay-ta', 'd07-che-buoi']));
  // Vegan: not the spring rolls (egg may bind the filling); a plain chè bưởi, yes.
  expect(fits(vegan)).not.toContain('d01-bun-nem-chay-ta');
  expect(fits(vegan)).toContain('d07-che-buoi');
  // Nothing that has a substance in contains or mayContain is ever "Fits" for a profile avoiding it.
  for (const d of DEMO.dishes) {
    for (const s of [...d.contains, ...d.mayContain]) expect(dietFit(d, { avoid: [s], allergies: [] }).fit, `${d.id} ${s}`).not.toBe('fits');
  }
  // A peanut allergy: Bún chả Ta fits, Bún bò Nam Bộ (roasted peanuts) is not for you.
  expect(dietFit(dish('Bún chả Ta'), { avoid: [], allergies: ['peanut'] }).fit).toBe('fits');
  expect(dietFit(dish('Bún bò Nam Bộ'), { avoid: [], allergies: ['peanut'] }).fit).toBe('not_for_you');
});

test('removable ones are ones the dish contains, and nothing is in both lists', () => {
  for (const d of DEMO.dishes) {
    for (const s of d.removable) expect(d.contains, d.id).toContain(s);
    for (const s of d.mayContain) expect(d.contains, d.id).not.toContain(s);
  }
});

test('no place or dish text names an owner beyond the business name, and every landmark has its street', () => {
  const OWNER = /(^|[\s(])(Ông|Bà|Cô|Chú|Bác|Anh|Chị|Mr|Mrs|Ms)\.?\s+\p{Lu}/u;
  const PEOPLE = ['Thìn', 'Cô Là', 'Giảng', 'Thanh Vân', 'Đắc Kim', 'Bách Phương', 'Hương Hải',
    'Duy Nhất', 'Lan Chi', 'Phương Anh', 'Tìn Tìn', 'Toàn', 'Chảnh', 'Cô Sáu', 'Thiện', 'Hà Phượng', 'Tư Đỉnh', 'Cô Béo'];
  for (const s of DEMO.stalls) {
    const texts = [s.kind.en, s.kind.vi, s.landmark.en, s.landmark.vi, ...s.extras.flatMap((x) => [x.en, x.vi])];
    for (const t of texts) {
      expect(t, s.id).not.toMatch(OWNER);
      for (const p of PEOPLE) expect(t, s.id).not.toContain(p);
    }
    expect(s.landmark.vi, s.id).toContain(STREET[s.id]);
    expect(s.landmark.en, s.id).toContain(STREET[s.id]);
  }
  for (const d of DEMO.dishes) {
    const texts = [d.sayIt, d.desc.en, d.desc.vi, ...d.ingredients.flatMap((i) => [i.vi, i.en]),
      ...d.howToEat.flatMap((h) => [h.en, h.vi]), ...d.options.flatMap((o) => [o.en, o.vi])];
    for (const t of texts) {
      expect(t, d.id).not.toMatch(OWNER);
      for (const p of PEOPLE) expect(t, d.id).not.toContain(p);
    }
  }
});

/** Words in an ingredient's English name that mean the dish has the substance (whole words, any case). */
const NAMED: [Substance, RegExp][] = [
  ['pork', /\b(pork|ham|lard)\b/i],
  ['meat', /\b(pork|ham|beef|chicken|meat sauce)\b/i],
  ['shellfish', /\b(crab|shrimp|oyster)\b/i],
  ['fish_sauce', /\bfish[- ]sauce\b/i],
  ['egg', /\begg\b/i],
  ['dairy', /\b(condensed|fresh milk|cheese|butter)\b/i],
  ['peanut', /\bpeanuts?\b/i],
  ['gluten', /\b(wheat|breadcrumbs)\b/i],
  ['soy', /\btofu\b/i],
  ['sesame', /\bsesame\b/i],
];

test('a substance named in the ingredient list is in contains, never only in mayContain', () => {
  for (const d of DEMO.dishes) {
    for (const i of d.ingredients) {
      for (const [s, re] of NAMED) {
        if (re.test(i.en)) expect(d.contains, `${d.id}: "${i.en}" names ${s}`).toContain(s);
      }
    }
  }
});

test('allergen corrections of the review', () => {
  const at = (id: string) => DEMO.dishes.find((d) => d.id === id)!;
  expect(at('d05-nem-chua-ran').contains).toEqual(expect.arrayContaining(['gluten', 'egg']));
  for (const id of ['d08-bun-bo-dau', 'd08-bun-bo-gio-dau']) expect(at(id).contains).toContain('shellfish');
  for (const id of ['d05-bun-bo-nam-bo', 'd05-bun-bo-nam-bo-dac-biet']) expect(at(id).mayContain).toContain('shellfish');
  expect(at('d04-bun-nem').contains).toContain('egg');
  expect(at('d06-pate-cha').mayContain).toContain('soy');
  expect(at('d12-banh-ran-mat').contains).toContain('sesame');
});

test('removable only where leaving the item out really removes the substance', () => {
  const removable = Object.fromEntries(DEMO.dishes.filter((d) => d.removable.length > 0).map((d) => [d.id, d.removable]));
  expect(removable).toEqual({
    'd03-banh-cuon-thit-lon': ['bone_broth'],
    'd03-banh-cuon-thit-ga': ['bone_broth'],
    'd03-banh-cuon-tom': ['bone_broth'],
    'd10-chao-suon-quay': ['gluten'],
    'd10-chao-suon-quay-ruoc': ['gluten'],
    'd20-goi-cuon-tom-thit': ['fish'],
    'd20-goi-cuon-thit-heo': ['fish'],
    'd20-goi-cuon-tom': ['fish'],
  });
});

test('price dates carry no more precision than the source gives', () => {
  for (const d of DEMO.dishes) {
    if (d.stallId === 'd01') expect(d.price).toMatchObject({ confirmedOn: '2026-01-01', datePrecision: 'year' });
    else if (d.stallId === 'd02') expect(d.price).toMatchObject({ confirmedOn: '2026-07-01', datePrecision: 'month' });
    else expect(d.price.datePrecision).toBeUndefined();
  }
});

// --- photos (docs/demo-data/photos.json → public/photos → src/demo/photos.ts) ---

interface ManifestEntry {
  id: string; type: 'stall' | 'dish'; kind?: 'photo' | 'logo'; item?: string;
  source: string; page: string; image: string; fetched?: string;
}
interface Manifest { fetched: string; photos: ManifestEntry[]; notFound: { id: string; lookedFor: string; where: string[] }[] }
const MANIFEST = JSON.parse(readFileSync(join(process.cwd(), '../docs/demo-data/photos.json'), 'utf8')) as Manifest;
const PUBLIC = join(process.cwd(), 'public');
const withPhoto = [...DEMO.stalls, ...DEMO.dishes].filter((x) => x.photo);
/** A dish with no photo of its own shows the photo of the same recipe at another stall, credited "similar dish". */
const isBorrowed = (x: { photo?: { source: string } }) => x.photo?.source === 'similar dish';
const ownPhotos = withPhoto.filter((x) => !isBorrowed(x));
const borrowedPhotos = withPhoto.filter(isBorrowed);

test('every demo photo is one of our own files and the file exists', () => {
  expect(ownPhotos.length).toBeGreaterThan(30);
  for (const x of ownPhotos) {
    const { src, thumb } = x.photo!;
    expect(src, x.id).toBe(`/photos/${x.id}-large.webp`);
    expect(thumb, x.id).toBe(`/photos/${x.id}-thumb.webp`);
    expect(existsSync(join(PUBLIC, src)), src).toBe(true);
    expect(existsSync(join(PUBLIC, thumb!)), thumb).toBe(true);
  }
  // A borrowed photo is the donor dish's file, which exists.
  for (const x of borrowedPhotos) {
    const donor = DEMO.dishes.find((d) => d.id === SIMILAR[x.id]);
    expect(donor?.photo, x.id).toBeDefined();
    expect(x.photo!.src, x.id).toBe(donor!.photo!.src);
    expect(existsSync(join(PUBLIC, x.photo!.src)), x.photo!.src).toBe(true);
    expect(existsSync(join(PUBLIC, x.photo!.thumb!)), x.photo!.thumb).toBe(true);
  }
});

test('every photo record belongs to a demo stall or dish and names where it came from', () => {
  const ids = new Set([...DEMO.stalls, ...DEMO.dishes].map((x) => x.id));
  for (const id of Object.keys(DEMO_PHOTOS)) expect(ids.has(id), id).toBe(true);
  for (const x of ownPhotos) {
    const entry = MANIFEST.photos.find((p) => p.id === x.id);
    expect(entry, x.id).toBeDefined();
    expect(x.photo!.source).toBe(entry!.source);
    expect(x.photo!.sourceUrl).toBe(entry!.page);
    expect(x.photo!.fetchedOn).toBe(entry!.fetched ?? MANIFEST.fetched);
    expect(x.photo!.width, x.id).toBeGreaterThan(0);
    expect(x.photo!.width, x.id).toBeLessThanOrEqual(800);
  }
  // A borrowed photo keeps the donor's record apart from the credit, which says it is of a similar dish.
  for (const x of borrowedPhotos) {
    const donor = DEMO.dishes.find((d) => d.id === SIMILAR[x.id])!;
    expect(x.photo, x.id).toEqual({ ...donor.photo, source: 'similar dish' });
  }
});

test('a beFood dish photo is the photo of the menu item with the same name at that place', () => {
  const beFoodDishes = MANIFEST.photos.filter((p) => p.type === 'dish' && p.source === 'beFood');
  expect(beFoodDishes.length).toBeGreaterThan(20);
  for (const p of beFoodDishes) {
    const d = DEMO.dishes.find((x) => x.id === p.id)!;
    expect(d, p.id).toBeDefined();
    expect(key(p.item!), p.id).toBe(key(d.nameVi));
    const ex = extract(d.stallId);
    expect(ex.items.some((i) => key(i.name) === key(p.item!)), p.id).toBe(true);
    expect(p.page, p.id).toBe((ex as unknown as { source: string }).source);
  }
});

test('photos come only from beFood restaurant pages, the shop\'s own site, or (for what neither shows) Wikimedia Commons', () => {
  const OWN_SITES: Record<string, string> = { d01: 'https://www.bunchata.com/', d02: 'https://cafegiang.vn/' };
  for (const p of MANIFEST.photos) {
    const stallId = p.type === 'stall' ? p.id : DEMO.dishes.find((d) => d.id === p.id)!.stallId;
    if (p.source === 'beFood') {
      expect(p.page, p.id).toMatch(/^https:\/\/food\.be\.com\.vn\/ha-noi\//);
      expect(p.image, p.id).not.toContain('default_item_image');
    } else if (p.source === 'Wikimedia Commons') {
      // Added on 9 December 2026 at the product owner's request, for the dishes no shop source shows.
      expect(p.page, p.id).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    } else {
      expect(p.source, p.id).toBe('shop website');
      expect(p.page.startsWith(OWN_SITES[stallId]), p.id).toBe(true);
    }
  }
});

test('a stall photo is the shop\'s logo or banner', () => {
  for (const p of MANIFEST.photos.filter((x) => x.type === 'stall')) {
    expect(['photo', 'logo'], p.id).toContain(p.kind);
    expect(DEMO.stalls.find((s) => s.id === p.id)!.photo!.kind ?? 'photo').toBe(p.kind);
  }
});

test('the photo files keep to the size budget', () => {
  const files = readdirSync(join(PUBLIC, 'photos'));
  const size = (f: string) => statSync(join(PUBLIC, 'photos', f)).size;
  const thumbs = files.filter((f) => f.endsWith('-thumb.webp'));
  // About 10 KB a thumbnail for the 27 places (145 photos). The service worker precaches every thumbnail for offline use.
  expect(thumbs.reduce((n, f) => n + size(f), 0)).toBeLessThan(1_400_000);
  for (const f of files.filter((x) => x.endsWith('-large.webp'))) expect(size(f), f).toBeLessThanOrEqual(80_000);
});

test('every demo stall and dish either has a photo or is listed as not found', () => {
  const missing = new Set(MANIFEST.notFound.map((n) => n.id));
  for (const x of [...DEMO.stalls, ...DEMO.dishes]) {
    // A borrowed photo is not its own: such a dish is still listed as not found.
    expect(Boolean(x.photo && !isBorrowed(x)) !== missing.has(x.id), `${x.id}: exactly one of photo / notFound`).toBe(true);
  }
  for (const n of MANIFEST.notFound) {
    expect(n.lookedFor.length, n.id).toBeGreaterThan(0);
    expect(n.where.length, n.id).toBeGreaterThan(0);
  }
});

test('every demo place has a kind of food that matches what it sells, whatever its drawing', () => {
  const kind = (id: string) => DEMO.stalls.find((s) => s.id === id)!.foodKind;
  for (const s of DEMO.stalls) expect(s.foodKind, s.name).toBeDefined();
  expect(kind('d09')).toBe('rice');           // Bà Thìn – Xôi Chè (drawn as a bowl)
  expect(kind('d10')).toBe('porridge');       // Cháo Sườn Cô Là
  expect(kind('d11')).toBe('noodles');        // Bún Đậu Gốc Đa (drawn as a plate)
  expect(kind('d12')).toBe('snacks');         // Bánh Rán Cổ Truyền
  expect(kind('d03')).toBe('snacks');         // Bánh Cuốn Thanh Vân
  expect(kind('d06')).toBe('banh_mi');
  expect(kind('d02')).toBe('drinks_sweets');  // Cà Phê Giảng
  expect(kind('d07')).toBe('drinks_sweets');  // Chè Hương Hải
  for (const id of ['d01', 'd04', 'd05', 'd08', 'd14', 'd23', 'd24', 'd27']) expect(kind(id), id).toBe('noodles');
  for (const id of ['d13', 'd15']) expect(kind(id), id).toBe('rice');                  // fried rice, broken rice
  expect(kind('d16')).toBe('porridge');       // Cháo 37
  expect(kind('d20')).toBe('rolls');          // Chảnh Quán – Gỏi Cuốn
  for (const id of ['d18', 'd19', 'd25']) expect(kind(id), id).toBe('snacks');
  for (const id of ['d21', 'd22', 'd26']) expect(kind(id), id).toBe('drinks_sweets');
  expect(kind('d17')).toBe('banh_mi');
});

test('every place has the area its number range says (1-12, 13-22, 23-27)', () => {
  for (const s of DEMO.stalls) {
    const expected = s.number <= 12 ? 'old_quarter' : s.number <= 22 ? 'bach_khoa' : 'other';
    expect(s.area, s.id).toBe(expected);
  }
});

test('every place has a busyProfile within hours 6 to 22 and levels 1 to 3, with at least one level-3 hour', () => {
  for (const s of DEMO.stalls) {
    const entries = Object.entries(s.busyProfile ?? {});
    expect(entries.length, s.id).toBeGreaterThan(0);
    for (const [hour, level] of entries) {
      expect(Number(hour), s.id).toBeGreaterThanOrEqual(6);
      expect(Number(hour), s.id).toBeLessThanOrEqual(22);
      expect([1, 2, 3], s.id).toContain(level);
    }
    expect(entries.some(([, level]) => level === 3), s.id).toBe(true);
  }
});

test('places whose kind mentions cháo are porridge, and places whose kind mentions gỏi cuốn or nem cuốn are rolls', () => {
  for (const s of DEMO.stalls) {
    if (/cháo/i.test(s.kind.vi)) expect(s.foodKind, s.id).toBe('porridge');
    if (/gỏi cuốn|nem cuốn/i.test(s.kind.vi)) expect(s.foodKind, s.id).toBe('rolls');
  }
  expect(DEMO.stalls.filter((s) => s.foodKind === 'porridge').length).toBeGreaterThanOrEqual(2);
  expect(DEMO.stalls.filter((s) => s.foodKind === 'rolls').length).toBeGreaterThanOrEqual(1);
});

test('no demo stall has an ownerName or a foundedYear', () => {
  for (const s of DEMO.stalls) {
    expect('ownerName' in s, s.id).toBe(false);
    expect('foundedYear' in s, s.id).toBe(false);
  }
});

test('the demo tour has 4 stops, each an Old Quarter demo stall with both notes, and is a valid tour', () => {
  expect(isTourConfig(DEMO.tour)).toBe(true);
  const stops = DEMO.tour?.stops ?? [];
  expect(stops).toHaveLength(4);
  for (const stop of stops) {
    const stall = DEMO.stalls.find((s) => s.id === stop.stallId);
    expect(stall, stop.stallId).toBeDefined();
    expect(stall!.area, stop.stallId).toBe('old_quarter');
    expect(stop.note.en.length).toBeGreaterThan(0);
    expect(stop.note.vi.length).toBeGreaterThan(0);
  }
  expect(new Set(stops.map((s) => s.stallId)).size).toBe(4);
});

test('a dish borrows a photo only from the same recipe at another stall, never one that changes what animal is in it', () => {
  const ANIMAL: Substance[] = ['meat', 'pork', 'fish', 'shellfish'];
  const missing = new Set(MANIFEST.notFound.map((n) => n.id));
  expect(Object.keys(SIMILAR).length).toBeGreaterThan(0);
  for (const [id, donorId] of Object.entries(SIMILAR)) {
    const dish = DEMO.dishes.find((d) => d.id === id)!;
    const donor = DEMO.dishes.find((d) => d.id === donorId)!;
    expect(dish, id).toBeDefined();
    expect(donor, donorId).toBeDefined();
    expect(missing.has(id), `${id} has no photo of its own`).toBe(true);
    expect(donor.stallId, id).not.toBe(dish.stallId);
    expect(DEMO_PHOTOS[donorId], donorId).toBeDefined();
    expect(ANIMAL.filter((s) => dish.contains.includes(s)), id).toEqual(ANIMAL.filter((s) => donor.contains.includes(s)));
  }
});
