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
  /** Whether `price` is for each person or for the whole group; absent means each person. */
  pricePer?: 'person' | 'group';
  /** How many people the association takes on one date, all requests together (pending and confirmed); absent means `maxGroup`. */
  seatsPerDay?: number;
  stops: TourStop[];
  /** Weekdays a tour runs, 0 = Sunday. */
  weekdays: number[];
  /** How many days ahead a request may be made. */
  horizonDays: number;
}

/**
 * The tour starts at 08:30, after the 6–8 breakfast rush, so a group never eats the portions regulars come for (H7, X2).
 * A visitor alone may come too: Sarah, a persona, travels alone.
 */
export const DEFAULT_TOUR: TourConfig = {
  title: { en: 'Old Quarter breakfast, after the rush', vi: 'Ăn sáng phố cổ, sau giờ đông khách' },
  guide: { name: 'Hoa', term: 'cô' },
  startTime: '08:30',
  hours: 3,
  minGroup: 1,
  maxGroup: 8,
  price: 900,
  pricePer: 'person',
  seatsPerDay: 8,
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
    && (v.pricePer === undefined || v.pricePer === 'person' || v.pricePer === 'group')
    && (v.seatsPerDay === undefined || (isInt(v.seatsPerDay, 1, 1000) && v.seatsPerDay >= v.maxGroup))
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

/** People the association takes on one date. */
export const seatsPerDay = (tour: TourConfig): number => tour.seatsPerDay ?? tour.maxGroup;

/** Places still free on `date`, given the people already asked for or confirmed, by date. */
export function seatsLeft(tour: TourConfig, taken: Readonly<Record<string, number>>, date: string): number {
  return Math.max(0, seatsPerDay(tour) - (taken[date] ?? 0));
}

/** What the visitor pays in all, in thousands of đồng, for `people`. */
export function tourTotal(tour: TourConfig, people: number): number {
  return tour.pricePer === 'group' ? tour.price : tour.price * people;
}

/**
 * The rules for a request to the configured tour. `taken`: people already asked for or confirmed on each date;
 * a group that does not fit in what is left of its date gets `err.full` on the date.
 */
export function validateTourBooking(
  input: Partial<BookingInput>, now: Date, tour: TourConfig, taken: Readonly<Record<string, number>> = {},
): Partial<Record<BookingField, string>> {
  const errors: Partial<Record<BookingField, string>> = {};
  const today = calendarDay(vnDate(now));
  const day = input.date === undefined ? undefined : calendarDay(input.date);
  if (today === undefined || day === undefined || !allowed(tour, today, day)) errors.date = 'err.date';
  if (input.slot !== tour.startTime) errors.slot = 'err.slot';
  const g = input.groupSize;
  if (g === undefined || !Number.isInteger(g) || g < tour.minGroup || g > tour.maxGroup) errors.groupSize = 'err.groupSize';
  else if (errors.date === undefined && input.date !== undefined && g > seatsLeft(tour, taken, input.date)) errors.date = 'err.full';
  if ((input.contactName ?? '').trim() === '') errors.contactName = 'err.contactName';
  if (!validContact(input.contact)) errors.contact = 'err.contact';
  return errors;
}
