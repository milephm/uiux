import { DEFAULT_TOUR, isTourConfig, tourDates, validateTourBooking } from './tour';

const TUESDAY = new Date('2026-12-08T03:00:00Z'); // Tuesday 10:00 in Vietnam
const GOOD = { date: '2026-12-13', slot: '06:30', groupSize: 2, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' };

test('tourDates gives the next four allowed dates, at least two days ahead', () => {
  expect(tourDates(DEFAULT_TOUR, TUESDAY)).toEqual(['2026-12-10', '2026-12-12', '2026-12-13', '2026-12-15']);
});
test('tourDates just after midnight in Vietnam counts from the Vietnamese date, not the UTC one', () => {
  // 17:30 UTC on Tuesday is already 00:30 on Wednesday 9 December in Vietnam: Friday 11 is not allowed, Saturday 12 is.
  expect(tourDates(DEFAULT_TOUR, new Date('2026-12-08T17:30:00Z'))[0]).toBe('2026-12-12');
});
test('tourDates never goes past the horizon', () => {
  const all = tourDates(DEFAULT_TOUR, TUESDAY, 100);
  expect(all).toHaveLength(12);
  expect(all.at(-1)).toBe('2026-12-29');
});
test('validateTourBooking accepts the tour slot on an allowed date for a group inside the limits', () => {
  expect(validateTourBooking(GOOD, TUESDAY, DEFAULT_TOUR)).toEqual({});
  expect(validateTourBooking({ ...GOOD, date: '2026-12-29', groupSize: 8 }, TUESDAY, DEFAULT_TOUR)).toEqual({});
});
test('validateTourBooking rejects a Wednesday, a date one day ahead and a date past the horizon', () => {
  expect(validateTourBooking({ ...GOOD, date: '2026-12-09' }, TUESDAY, DEFAULT_TOUR).date).toBe('err.date');
  expect(validateTourBooking({ ...GOOD, date: '2026-12-31' }, TUESDAY, DEFAULT_TOUR).date).toBe('err.date');
  expect(validateTourBooking({ ...GOOD, date: 'soon' }, TUESDAY, DEFAULT_TOUR).date).toBe('err.date');
});
test('validateTourBooking rejects the old slot and groups outside 2 to 8', () => {
  expect(validateTourBooking({ ...GOOD, slot: '08:30' }, TUESDAY, DEFAULT_TOUR).slot).toBe('err.slot');
  expect(validateTourBooking({ ...GOOD, groupSize: 1 }, TUESDAY, DEFAULT_TOUR).groupSize).toBe('err.groupSize');
  expect(validateTourBooking({ ...GOOD, groupSize: 9 }, TUESDAY, DEFAULT_TOUR).groupSize).toBe('err.groupSize');
});
test('validateTourBooking checks the name and the contact like the old form', () => {
  const errors = validateTourBooking({ ...GOOD, contactName: ' ', contact: 'nope' }, TUESDAY, DEFAULT_TOUR);
  expect(errors).toEqual({ contactName: 'err.contactName', contact: 'err.contact' });
});
test('isTourConfig accepts the default tour and refuses anything else', () => {
  expect(isTourConfig(DEFAULT_TOUR)).toBe(true);
  expect(isTourConfig({})).toBe(false);
  expect(isTourConfig({ ...DEFAULT_TOUR, weekdays: [9] })).toBe(false);
  expect(isTourConfig({ ...DEFAULT_TOUR, minGroup: 9, maxGroup: 2 })).toBe(false);
  expect(isTourConfig(null)).toBe(false);
});
