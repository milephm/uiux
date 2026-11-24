/// <reference types="node" />
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { dietFit } from '../domain/diet';
import type { Dish, Substance } from '../domain/types';
import { validateDish, validateStall } from '../domain/validate';
import { DEMO } from './places';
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
};

/** The street of each place, as its source writes the address. */
const STREET: Record<string, string> = {
  d01: 'Nguyễn Hữu Huân', d02: 'Nguyễn Hữu Huân', d03: 'Hàng Gà', d04: 'Đường Thành',
  d05: 'Hàng Điếu', d06: 'Hàng Bạc', d07: 'Hàng Bạc', d08: 'Hàng Bạc',
  d09: 'Bát Đàn', d10: 'Lý Quốc Sư', d11: 'Ngõ Gạch', d12: 'Hàng Chiếu',
};

interface Extract {
  restaurant: { name: string; address: string; geo: { lat: number; lng: number }; hours: string[] };
  items: { name: string; price: number; active?: number }[];
}
const extract = (stallId: string): Extract =>
  JSON.parse(readFileSync(join(BEFOOD_DIR, BEFOOD_FILE[stallId]), 'utf8')) as Extract;

/** How a dish name is matched to a beFood item: trimmed, Unicode-normalised, case-folded. */
const key = (name: string) => name.normalize('NFC').trim().toLocaleLowerCase('vi');

const dish = (nameVi: string): Dish => {
  const found = DEMO.dishes.find((d) => d.nameVi === nameVi);
  if (!found) throw new Error(`no demo dish ${nameVi}`);
  return found;
};

test('there are 12 valid places numbered 1 to 12, all demo, none confirmed', () => {
  expect(DEMO.stalls.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  expect(DEMO.stalls.map((s) => s.id)).toEqual(['d01', 'd02', 'd03', 'd04', 'd05', 'd06', 'd07', 'd08', 'd09', 'd10', 'd11', 'd12']);
  for (const s of DEMO.stalls) {
    expect(validateStall(s).ok).toBe(true);
    expect(s.demo).toBe(true);
    expect(s.listed).toBe(true);
    expect(s.allowOwnerPhotos).toBe(false);
    expect(s.busyHours).toEqual([]);
    expect(s.extras).toEqual([]);
    expect(s.pattern.untilSoldOut).toBe(false);
  }
  for (const d of DEMO.dishes) {
    expect(validateDish(d)).toEqual({ ok: true, value: d });
    expect(d.vendorConfirmedOn).toBeUndefined();
    expect(d.associationVerifiedOn).toBeUndefined();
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

test('every place is inside the Old Quarter box', () => {
  for (const s of DEMO.stalls) {
    expect(s.geo.lat).toBeGreaterThan(21.028); expect(s.geo.lat).toBeLessThan(21.040);
    expect(s.geo.lng).toBeGreaterThan(105.844); expect(s.geo.lng).toBeLessThan(105.857);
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
  expect(DEMO.stalls.filter((s) => s.ownerTerm === 'anh/chị')).toHaveLength(10);
});

test('no demo dish can be shown as "Fits": a vegan profile gets ask_first or not_for_you for every dish', () => {
  const vegan = { preset: 'vegan' as const, avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy'] as Substance[], allergies: [] };
  for (const d of DEMO.dishes) expect(dietFit(d, vegan).fit).not.toBe('fits');
  for (const d of DEMO.dishes) expect(dietFit(d, { avoid: [], allergies: ['sesame'] }).fit).not.toBe('fits');
});

test('every dish names at least one tracked substance, and removable ones are ones it contains', () => {
  for (const d of DEMO.dishes) {
    expect(d.contains.length + d.mayContain.length, d.id).toBeGreaterThan(0);
    for (const s of d.removable) expect(d.contains, d.id).toContain(s);
    for (const s of d.mayContain) expect(d.contains, d.id).not.toContain(s);
  }
});

test('no place or dish text names an owner beyond the business name, and every landmark has its street', () => {
  const OWNER = /(^|[\s(])(Ông|Bà|Cô|Chú|Bác|Anh|Chị|Mr|Mrs|Ms)\.?\s+\p{Lu}/u;
  const PEOPLE = ['Thìn', 'Cô Là', 'Giảng', 'Thanh Vân', 'Đắc Kim', 'Bách Phương', 'Hương Hải'];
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
  source: string; page: string; image: string;
}
interface Manifest { fetched: string; photos: ManifestEntry[]; notFound: { id: string; lookedFor: string; where: string[] }[] }
const MANIFEST = JSON.parse(readFileSync(join(process.cwd(), '../docs/demo-data/photos.json'), 'utf8')) as Manifest;
const PUBLIC = join(process.cwd(), 'public');
const withPhoto = [...DEMO.stalls, ...DEMO.dishes].filter((x) => x.photo);

test('every demo photo is one of our own files and the file exists', () => {
  expect(withPhoto.length).toBeGreaterThan(30);
  for (const x of withPhoto) {
    const { src, thumb } = x.photo!;
    expect(src, x.id).toBe(`/photos/${x.id}-large.webp`);
    expect(thumb, x.id).toBe(`/photos/${x.id}-thumb.webp`);
    expect(existsSync(join(PUBLIC, src)), src).toBe(true);
    expect(existsSync(join(PUBLIC, thumb!)), thumb).toBe(true);
  }
});

test('every photo record belongs to a demo stall or dish and names where it came from', () => {
  const ids = new Set([...DEMO.stalls, ...DEMO.dishes].map((x) => x.id));
  for (const id of Object.keys(DEMO_PHOTOS)) expect(ids.has(id), id).toBe(true);
  for (const x of withPhoto) {
    const entry = MANIFEST.photos.find((p) => p.id === x.id);
    expect(entry, x.id).toBeDefined();
    expect(x.photo!.source).toBe(entry!.source);
    expect(x.photo!.sourceUrl).toBe(entry!.page);
    expect(x.photo!.fetchedOn).toBe(MANIFEST.fetched);
    expect(x.photo!.width, x.id).toBeGreaterThan(0);
    expect(x.photo!.width, x.id).toBeLessThanOrEqual(800);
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

test('photos come only from beFood restaurant pages or the shop\'s own site', () => {
  const OWN_SITES: Record<string, string> = { d01: 'https://www.bunchata.com/', d02: 'https://cafegiang.vn/' };
  for (const p of MANIFEST.photos) {
    const stallId = p.type === 'stall' ? p.id : DEMO.dishes.find((d) => d.id === p.id)!.stallId;
    if (p.source === 'beFood') {
      expect(p.page, p.id).toMatch(/^https:\/\/food\.be\.com\.vn\/ha-noi\//);
      expect(p.image, p.id).not.toContain('default_item_image');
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
  expect(thumbs.reduce((n, f) => n + size(f), 0)).toBeLessThan(700_000);
  for (const f of files.filter((x) => x.endsWith('-large.webp'))) expect(size(f), f).toBeLessThanOrEqual(80_000);
});

test('every demo stall and dish either has a photo or is listed as not found', () => {
  const missing = new Set(MANIFEST.notFound.map((n) => n.id));
  for (const x of [...DEMO.stalls, ...DEMO.dishes]) {
    expect(Boolean(x.photo) !== missing.has(x.id), `${x.id}: exactly one of photo / notFound`).toBe(true);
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
  expect(kind('d10')).toBe('rice');           // Cháo Sườn Cô Là
  expect(kind('d11')).toBe('noodles');        // Bún Đậu Gốc Đa (drawn as a plate)
  expect(kind('d12')).toBe('snacks');         // Bánh Rán Cổ Truyền
  expect(kind('d03')).toBe('snacks');         // Bánh Cuốn Thanh Vân
  expect(kind('d06')).toBe('banh_mi');
  expect(kind('d02')).toBe('drinks_sweets');  // Cà Phê Giảng
  expect(kind('d07')).toBe('drinks_sweets');  // Chè Hương Hải
  for (const id of ['d01', 'd04', 'd05', 'd08']) expect(kind(id), id).toBe('noodles');
});
