import { expect, test } from 'vitest';
import { mapFlavor, tileTouchesBox } from './tiles';

const box = { minLon: 105.76, minLat: 20.97, maxLon: 105.88, maxLat: 21.06 };

test('a tile that overlaps the box belongs to our map, one outside it to OpenStreetMap', () => {
  // z15 tile of the Old Quarter (about 105.852 E, 21.032 N).
  const x = Math.floor(((105.852 + 180) / 360) * 2 ** 15);
  const lat = (21.032 * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * 2 ** 15);
  expect(tileTouchesBox(15, x, y, box)).toBe(true);
  expect(tileTouchesBox(15, x + 200, y, box)).toBe(false); // east of the box
  expect(tileTouchesBox(15, x, y - 400, box)).toBe(false); // north of it
  expect(tileTouchesBox(0, 0, 0, box)).toBe(true); // the world tile covers it
  expect(tileTouchesBox(2, 0, 0, box)).toBe(false); // the north-west quarter does not
  expect(tileTouchesBox(15, x + 2 ** 15, y, box)).toBe(true); // the same place one world to the east
});

test('the map follows dark mode, and sun mode takes the plainest map', () => {
  expect(mapFlavor(false, false)).toBe('light');
  expect(mapFlavor(true, false)).toBe('dark');
  expect(mapFlavor(true, true)).toBe('white');
  expect(mapFlavor(false, true)).toBe('white');
});
