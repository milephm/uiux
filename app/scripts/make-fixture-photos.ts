// Draws the test photos of the fixture stalls and dishes: flat colour with the id written on it,
// as /photos/{id}-thumb.webp (240 px) and /photos/{id}-large.webp (800 px). They are test images,
// not anyone's photos. Run with `npm run photos:fixtures`; the output is committed.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT = join(import.meta.dirname, '../public/photos');

/** Fixture ids that have a photo, with a ground colour each. Keep in step with src/fixtures/photos.ts. */
const IMAGES: Record<string, string> = {
  s01: '#B5532A', s02: '#8A6D1F', s05: '#3F7A45',
  'pho-bo': '#9C4A2B', 'banh-mi-chay': '#A27B2C', 'com-chay': '#4C8A52', 'bun-cha': '#7A3F2A',
};

const svg = (id: string, colour: string, size: number) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${colour}"/>
  <circle cx="50" cy="46" r="26" fill="#FFFFFF" fill-opacity="0.18"/>
  <text x="50" y="50" font-family="sans-serif" font-size="11" font-weight="700" fill="#FFFFFF" text-anchor="middle">${id}</text>
  <text x="50" y="64" font-family="sans-serif" font-size="6" fill="#FFFFFF" text-anchor="middle">test image</text>
</svg>`;

await mkdir(OUT, { recursive: true });
for (const [id, colour] of Object.entries(IMAGES)) {
  for (const [name, size] of [['thumb', 240], ['large', 800]] as const) {
    await sharp(Buffer.from(svg(id, colour, size))).webp({ quality: 70 }).toFile(join(OUT, `${id}-${name}.webp`));
  }
}
console.log(`wrote ${Object.keys(IMAGES).length * 2} files to ${OUT}`);
