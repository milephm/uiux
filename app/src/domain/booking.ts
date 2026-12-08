import type { BookingRequest } from './types';
import { vnDate } from './time';

export type BookingInput = Pick<BookingRequest, 'date' | 'slot' | 'groupSize' | 'contactName' | 'contact' | 'dietNote'>;
export type BookingField = 'date' | 'slot' | 'groupSize' | 'contactName' | 'contact';

/** The longest food note a request may carry, as the server checks it. */
export const DIET_NOTE_MAX = 1000;

const DAY_MS = 86_400_000;

/** Whole days since 1970-01-01 for a real `YYYY-MM-DD` date, otherwise undefined. */
export function calendarDay(value: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return undefined;
  return ms / DAY_MS;
}

function validDate(date: string | undefined, now: Date): boolean {
  const day = date === undefined ? undefined : calendarDay(date);
  const today = calendarDay(vnDate(now));
  if (day === undefined || today === undefined) return false;
  const ahead = day - today;
  return ahead >= 1 && ahead <= 60;
}

export function validContact(contact: string | undefined): boolean {
  const c = (contact ?? '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return true;
  if (!/^\+?[\d\s.-]+$/.test(c)) return false;
  const digits = c.replace(/\D/g, '').length;
  return digits >= 8 && digits <= 15;
}

export function validateBooking(input: Partial<BookingInput>, now: Date): Partial<Record<BookingField, string>> {
  const errors: Partial<Record<BookingField, string>> = {};
  if (!validDate(input.date, now)) errors.date = 'err.date';
  if (input.slot !== '08:30' && input.slot !== '09:30') errors.slot = 'err.slot';
  const g = input.groupSize;
  if (g === undefined || !Number.isInteger(g) || g < 1 || g > 12) errors.groupSize = 'err.groupSize';
  if ((input.contactName ?? '').trim() === '') errors.contactName = 'err.contactName';
  if (!validContact(input.contact)) errors.contact = 'err.contact';
  return errors;
}
