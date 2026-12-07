import { calendarDay, validContact, type BookingField, type BookingInput } from './booking';
import { vnDate } from './time';
import type { Bilingual, OwnerTerm } from './types';

export interface TourStop { stallId: string; note: Bilingual }

/** The walking tour the association offers. Prices are in thousands of dong, like dish prices. */
export interface TourConfig {
  title: Bilingual;
  guide: { name: string; term: OwnerTerm };
  /** HH:MM, the only time a tour starts. */
  startTime: string;
  hours: number;
  minGroup: number;
  maxGroup: number;
  price: number;
  stops: TourStop[];
  /** Weekdays a tour runs, 0 = Sunday. */
  weekdays: number[];
  /** How many days ahead a request may be made. */
  horizonDays: number;
}

export const DEFAULT_TOUR: TourConfig = {
  title: { en: 'Eat the Old Quarter at dawn', vi: 'Ăn phố cổ lúc bình minh' },
  guide: { name: 'Hoa', term: 'cô' },
  startTime: '06:30',
  hours: 3,
  minGroup: 2,
  maxGroup: 8,
  price: 900,
  stops: [],
  weekdays: [0, 2, 4, 6],
  horizonDays: 21,
};

const MIN_DAYS_AHEAD = 2;
const DAY_MS = 86_400_000;

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isBilingual = (v: unknown): v is Bilingual => isRec(v) && typeof v.en === 'string' && typeof v.vi === 'string';
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export function isTourConfig(v: unknown): v is TourConfig {
  return isRec(v) && isBilingual(v.title)
    && isRec(v.guide) && typeof v.guide.name === 'string' && typeof v.guide.term === 'string'
    && typeof v.startTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.startTime)
    && isInt(v.hours, 1, 24) && isInt(v.minGroup, 1, 100) && isInt(v.maxGroup, 1, 100) && v.minGroup <= v.maxGroup
    && isInt(v.price, 0, 100_000)
    && Array.isArray(v.stops) && v.stops.every((s) => isRec(s) && typeof s.stallId === 'string' && isBilingual(s.note))
    && Array.isArray(v.weekdays) && v.weekdays.every((d) => isInt(d, 0, 6))
    && isInt(v.horizonDays, MIN_DAYS_AHEAD, 365);
}

/** Whether a tour runs on `day` (days since 1970-01-01), given today's day number. */
function allowed(tour: TourConfig, today: number, day: number): boolean {
  const ahead = day - today;
  return ahead >= MIN_DAYS_AHEAD && ahead <= tour.horizonDays && tour.weekdays.includes(new Date(day * DAY_MS).getUTCDay());
}

/** The next `count` dates (YYYY-MM-DD) a tour runs, counting from today in Vietnam. */
export function tourDates(tour: TourConfig, now: Date, count = 4): string[] {
  const today = calendarDay(vnDate(now));
  if (today === undefined) return [];
  const dates: string[] = [];
  for (let day = today + MIN_DAYS_AHEAD; day <= today + tour.horizonDays && dates.length < count; day += 1) {
    if (allowed(tour, today, day)) dates.push(new Date(day * DAY_MS).toISOString().slice(0, 10));
  }
  return dates;
}

/** The rules for a request to the configured tour; the error codes are those of `validateBooking`. */
export function validateTourBooking(
  input: Partial<BookingInput>, now: Date, tour: TourConfig,
): Partial<Record<BookingField, string>> {
  const errors: Partial<Record<BookingField, string>> = {};
  const today = calendarDay(vnDate(now));
  const day = input.date === undefined ? undefined : calendarDay(input.date);
  if (today === undefined || day === undefined || !allowed(tour, today, day)) errors.date = 'err.date';
  if (input.slot !== tour.startTime) errors.slot = 'err.slot';
  const g = input.groupSize;
  if (g === undefined || !Number.isInteger(g) || g < tour.minGroup || g > tour.maxGroup) errors.groupSize = 'err.groupSize';
  if ((input.contactName ?? '').trim() === '') errors.contactName = 'err.contactName';
  if (!validContact(input.contact)) errors.contact = 'err.contact';
  return errors;
}
