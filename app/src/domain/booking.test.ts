import { calendarDay, validContact } from './booking';

test('calendarDay counts days since 1970 for a real date only', () => {
  expect(calendarDay('1970-01-02')).toBe(1);
  expect(calendarDay('2026-02-30')).toBeUndefined();
  expect(calendarDay('2026-13-01')).toBeUndefined();
  expect(calendarDay('soon')).toBeUndefined();
});

test('contact: phone numbers need 8 to 15 digits', () => {
  expect(validContact('1234567')).toBe(false);          // 7 digits
  expect(validContact('12345678')).toBe(true);          // 8 digits
  expect(validContact('123456789012345')).toBe(true);   // 15 digits
  expect(validContact('1234567890123456')).toBe(false); // 16 digits
  expect(validContact('+12345678')).toBe(true);         // a leading +
  expect(validContact('12345+678')).toBe(false);        // a + anywhere else
  expect(validContact('12345')).toBe(false);
});

test('contact: an email needs a dot after the @', () => {
  expect(validContact('a@b')).toBe(false);
  expect(validContact('a@b.c')).toBe(true);
  expect(validContact('a@b.co')).toBe(true);
  expect(validContact(undefined)).toBe(false);
});
