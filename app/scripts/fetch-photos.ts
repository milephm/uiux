// Photos of the demo places (docs/demo-data/README.md, "Photos").
//
//   npm run photos:manifest   finds the photos and writes docs/demo-data/photos.json
//   npm run photos:fetch      downloads them and writes public/photos/ and src/demo/photos.ts
//
// Both are run by hand; nothing here runs during build or test. Sources are the public beFood
// restaurant page of each place (one request per place) and the shop's own website. A dish photo
// is used only when it is that menu item at that shop, matched by name as prices are.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { DEMO } from '../src/demo/places.ts';
import type { Photo } from '../src/domain/types.ts';

const ROOT = join(import.meta.dirname, '..');
const DATA = join(ROOT, '../docs/demo-data');
const MANIFEST = join(DATA, 'photos.json');
const OUT = join(ROOT, 'public/photos');
const AGENT = 'Mozilla/5.0 (compatible; course-project photo fetch)';
const PAUSE_MS = 1200;
const THUMB_PX = 240;
const LARGE_PX = 800;
const LARGE_MAX_BYTES = 80_000;

interface Entry {
  id: string; type: 'stall' | 'dish'; kind?: 'photo' | 'logo'; item?: string;
  source: string; page: string; image: string;
  /** YYYY-MM-DD when this one was fetched on another day than the manifest. */
  fetched?: string;
}
interface Missing { id: string; lookedFor: string; where: string[] }
interface Manifest { fetched: string; photos: Entry[]; notFound: Missing[] }

/** The beFood extract that feeds each beFood place (the same table as src/demo/places.test.ts). */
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

/** Places that are not on beFood in our data: what their own website offers. */
const OWN_SITE: Record<string, { home: string; logo?: string; dishPages: Record<string, string>; note: string }> = {
  d01: {
    home: 'https://www.bunchata.com/',
    logo: 'https://www.bunchata.com/Logo/Bun_cha_ta_hanoi.jpg',
    dishPages: {},
    note: "a photo of this dish that the shop's site labels as this dish; its gallery photos carry no captions",
  },
  d02: {
    home: 'https://cafegiang.vn/',
    logo: 'https://cdn.hstatic.net/themes/200001193925/1001500650/14/logo.png',
    dishPages: {
      'd02-cafe-trung': 'https://cafegiang.vn/products/cafe-trung',
      'd02-cacao-trung': 'https://cafegiang.vn/products/cacao-trung',
      'd02-kem-trung': 'https://cafegiang.vn/products/kem-trung-chon-vi',
      'd02-que-trung-cafe': 'https://cafegiang.vn/products/que-trung-cafe',
      'd02-matcha-trung': 'https://cafegiang.vn/products/matcha-trung',
      'd02-cafe-sua': 'https://cafegiang.vn/products/cafe-sua',
    },
    note: "the product's picture on the shop's own product page",
  },
};
/** Places with neither a beFood page in our data nor a website of their own. */
const NO_SOURCE: Record<string, Missing['where']> = {
  d03: ['https://vietnamnet.vn/en/53-year-old-banh-cuon-shop-attracts-foreigners-praised-by-michelin-2524498.html'],
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Sales tags a beFood item name may carry, left out of our dish names: "(best seller)", "( Must Try )", "( Cốc Giấy )". */
const TAGS = /\(\s*(best\s*sel+er|must\s*try|cốc\s*giấy)\s*\)/giu;
const key = (name: string) => name.normalize('NFC').replace(TAGS, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
  .replace(/\s+/g, ' ').trim().toLocaleLowerCase('vi');
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

let lastHost = '';
async function get(url: string): Promise<Response> {
  const host = new URL(url).host;
  if (host === lastHost) await sleep(PAUSE_MS);
  lastHost = host;
  return fetch(url, { headers: { 'User-Agent': AGENT }, redirect: 'follow' });
}

async function text(url: string): Promise<string> {
  const res = await get(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

/** A string as it sits inside the page's embedded, once-escaped JSON. */
function unescapeEmbedded(s: string): string {
  try { return JSON.parse(`"${s.replace(/\\\\/g, '\\')}"`) as string; } catch { return s; }
}

/** The restaurant image and the image of every menu item on a beFood restaurant page. */
function readBeFoodPage(html: string): { restaurant?: string; items: Map<string, string> } {
  const items = new Map<string, string>();
  const add = (rawName: string, rawImage: string) => {
    const name = unescapeEmbedded(rawName);
    const image = unescapeEmbedded(rawImage);
    if (!image.includes('default_item_image') && !items.has(key(name))) items.set(key(name), image);
  };
  // The page lists an item twice: in its menu category (image fields, then the name) and in a short
  // "ordered often" list (name, prices, then the image).
  const inMenu = /\\"item_image\\":\\"([^\\]+)\\",\\"item_image_compressed\\":\\"[^\\]*\\",\\"item_image_compressed_web\\":\\"[^\\]*\\",\\"item_image_compressed_cover\\":\\"[^\\]*\\",\\"item_name\\":\\"(.*?)\\"/g;
  for (const m of html.matchAll(inMenu)) add(m[2], m[1]);
  const inShortList = /item_name\\":\\"(.*?)\\",\\"price\\":\d+,\\"old_price\\":\d+,\\"item_image\\":\\"(.*?)\\"/g;
  for (const m of html.matchAll(inShortList)) add(m[1], m[2]);
  const restaurant = /"image":"(https:\/\/media\.be\.com\.vn\/[^"]+)"/.exec(html)?.[1];
  return { restaurant, items };
}

async function buildManifest(): Promise<void> {
  const photos: Entry[] = [];
  const notFound: Missing[] = [];
  for (const stall of DEMO.stalls) {
    const dishes = DEMO.dishes.filter((d) => d.stallId === stall.id);
    const file = BEFOOD_FILE[stall.id];
    if (file) {
      const page = (JSON.parse(await readFile(join(DATA, 'befood', file), 'utf8')) as { source: string }).source;
      const { restaurant, items } = readBeFoodPage(await text(page));
      // The restaurant image is the shop's banner on its beFood listing.
      if (restaurant) photos.push({ id: stall.id, type: 'stall', kind: 'photo', source: 'beFood', page, image: restaurant });
      else notFound.push({ id: stall.id, lookedFor: 'the restaurant image on its beFood page', where: [page] });
      for (const d of dishes) {
        const image = items.get(key(d.nameVi));
        if (image) photos.push({ id: d.id, type: 'dish', item: d.nameVi, source: 'beFood', page, image });
        else notFound.push({ id: d.id, lookedFor: `the picture of the menu item "${d.nameVi}" on its beFood page`, where: [page] });
      }
      console.log(`${stall.id} ${stall.name}: ${dishes.filter((d) => items.has(key(d.nameVi))).length}/${dishes.length} dishes`);
      continue;
    }
    const own = OWN_SITE[stall.id];
    if (own) {
      if (own.logo) photos.push({ id: stall.id, type: 'stall', kind: 'logo', source: 'shop website', page: own.home, image: own.logo });
      else notFound.push({ id: stall.id, lookedFor: "the shop's logo or banner", where: [own.home] });
      for (const d of dishes) {
        const page = own.dishPages[d.id];
        const image = page ? /<meta property="og:image:secure_url" content="([^"]+)"/.exec(await text(page))?.[1] : undefined;
        if (page && image) photos.push({ id: d.id, type: 'dish', item: d.nameVi, source: 'shop website', page, image });
        else notFound.push({ id: d.id, lookedFor: own.note, where: [page ?? own.home] });
      }
      console.log(`${stall.id} ${stall.name}: own website`);
      continue;
    }
    const where = NO_SOURCE[stall.id] ?? [];
    const lookedFor = "the shop's own website or official page (none found; press photos are not the shop's own)";
    for (const x of [stall, ...dishes]) notFound.push({ id: x.id, lookedFor, where });
    console.log(`${stall.id} ${stall.name}: no source`);
  }
  await writeFile(MANIFEST, `${JSON.stringify({ fetched: today(), photos, notFound } satisfies Manifest, null, 1)}\n`);
  console.log(`wrote ${photos.length} photos and ${notFound.length} not found to ${MANIFEST}`);
}

/** beFood serves several sizes of one image; the last path segment names the size. */
async function download(entry: Entry): Promise<Buffer> {
  const candidates = entry.source === 'beFood' ? [entry.image.replace(/\/[^/]+$/, '/original'), entry.image] : [entry.image];
  for (const url of [...new Set(candidates)]) {
    const res = await get(url);
    if (res.ok && (res.headers.get('content-type') ?? '').startsWith('image/')) return Buffer.from(await res.arrayBuffer());
  }
  throw new Error(`${entry.id}: no image at ${entry.image}`);
}

async function fetchPhotos(): Promise<void> {
  const manifest = JSON.parse(await readFile(MANIFEST, 'utf8')) as Manifest;
  await mkdir(OUT, { recursive: true });
  const records: Record<string, Photo> = {};
  for (const entry of manifest.photos) {
    // A logo may be transparent; it is shown on white in every mode.
    const base = () => sharp(input, { failOn: 'none' }).rotate().flatten({ background: '#FFFFFF' });
    const input = await download(entry);
    await base().resize(THUMB_PX, THUMB_PX, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 55 }) // 55 keeps the precache of 27 places under 2 MB (NFR-05)
      .toFile(join(OUT, `${entry.id}-thumb.webp`));
    let large = Buffer.alloc(0);
    let width = 0;
    for (let quality = 76; quality >= 28; quality -= 8) {
      const out = await base().resize(LARGE_PX, LARGE_PX, { fit: 'inside', withoutEnlargement: true }).webp({ quality })
        .toBuffer({ resolveWithObject: true });
      large = out.data;
      width = out.info.width;
      if (large.byteLength <= LARGE_MAX_BYTES) break;
    }
    if (large.byteLength > LARGE_MAX_BYTES) throw new Error(`${entry.id}: large image is ${large.byteLength} bytes`);
    await writeFile(join(OUT, `${entry.id}-large.webp`), large);
    records[entry.id] = {
      src: `/photos/${entry.id}-large.webp`, thumb: `/photos/${entry.id}-thumb.webp`, width,
      ...(entry.kind === 'logo' ? { kind: 'logo' as const } : {}),
      source: entry.source, sourceUrl: entry.page, fetchedOn: entry.fetched ?? manifest.fetched,
    };
    console.log(`${entry.id}: ${width}px, ${large.byteLength} bytes`);
  }
  const body = JSON.stringify(records, null, 2);
  await writeFile(join(ROOT, 'src/demo/photos.ts'),
    '// Written by scripts/fetch-photos.ts from docs/demo-data/photos.json. Do not edit by hand.\n'
    + "import type { Photo } from '../domain/types';\n\n"
    + `export const DEMO_PHOTOS: Record<string, Photo> = ${body};\n`);
  console.log(`wrote ${Object.keys(records).length} photos`);
}

if (process.argv[2] === 'manifest') await buildManifest();
else await fetchPhotos();
