import { expect, test } from 'vitest';
import { distanceM, formatDistance, roundDistance, routeStart, walkMinutes } from './geo';

test('distance between two Old Quarter points is within 2% of 536 m', () => {
  expect(distanceM({ lat: 21.0318, lng: 105.8523 }, { lat: 21.0310, lng: 105.8472 })).toBeGreaterThan(520);
  expect(distanceM({ lat: 21.0318, lng: 105.8523 }, { lat: 21.0310, lng: 105.8472 })).toBeLessThan(550);
});

test('distance is symmetric and zero for the same point', () => {
  const a = { lat: 21.0318, lng: 105.8523 }, b = { lat: 21.0345, lng: 105.8495 };
  expect(distanceM(a, a)).toBe(0);
  expect(distanceM(a, b)).toBeCloseTo(distanceM(b, a), 6);
});

test('formatDistance rounds to 50 m and switches to km', () => {
  expect(formatDistance(337)).toBe('about 350 m');
  expect(formatDistance(20)).toBe('about 50 m');
  expect(formatDistance(1240)).toBe('about 1.2 km');
});

test('roundDistance: at least 50 m, 50 m steps, km with one decimal from 1000 m', () => {
  expect(roundDistance(0)).toEqual({ value: 50, unit: 'm' });
  expect(roundDistance(337)).toEqual({ value: 350, unit: 'm' });
  expect(roundDistance(612)).toEqual({ value: 600, unit: 'm' });
  expect(roundDistance(970)).toEqual({ value: 950, unit: 'm' });
  expect(roundDistance(980)).toEqual({ value: 1, unit: 'km' }); // 50 m steps reach 1000 m: say it in km
  expect(roundDistance(1000)).toEqual({ value: 1, unit: 'km' });
  expect(roundDistance(1240)).toEqual({ value: 1.2, unit: 'km' });
  expect(roundDistance(2960)).toEqual({ value: 3, unit: 'km' });
});

test('walkMinutes: 4.5 km/h, rounded up, never 0', () => {
  expect(walkMinutes(337)).toBe(5);
  expect(walkMinutes(10)).toBe(1);
  expect(walkMinutes(0)).toBe(1);
  expect(walkMinutes(750)).toBe(10);
});

test('routeStart uses the entrance with no location or beyond 3 km', () => {
  const stall = { lat: 21.031, lng: 105.8472 }, entrance = { lat: 21.0318, lng: 105.8523 };
  expect(routeStart(null, stall, entrance)).toEqual({ from: entrance, kind: 'entrance' });
  expect(routeStart({ lat: 21.07, lng: 105.80 }, stall, entrance).kind).toBe('entrance');
  expect(routeStart({ lat: 21.033, lng: 105.85 }, stall, entrance)).toEqual({ from: { lat: 21.033, lng: 105.85 }, kind: 'here' });
});
