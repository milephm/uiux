import { validateBooking } from './booking';
const now = new Date('2026-11-23T01:00:00Z'); // 23 Nov, Vietnam
const ok = { date: '2026-11-24', slot: '08:30' as const, groupSize: 6, contactName: 'Mai', contact: '+84901234567', dietNote: '' };

test('a complete request has no errors', () => expect(validateBooking(ok, now)).toEqual({}));

test('each rule', () => {
  expect(validateBooking({ ...ok, date: '2026-11-23' }, now)).toEqual({ date: 'err.date' });     // today
  expect(validateBooking({ ...ok, date: '2027-01-23' }, now)).toEqual({ date: 'err.date' });     // 61 days ahead
  expect(validateBooking({ ...ok, date: '2027-01-22' }, now)).toEqual({});                       // 60 days ahead
  expect(validateBooking({ ...ok, date: 'soon' }, now)).toEqual({ date: 'err.date' });
  expect(validateBooking({ ...ok, groupSize: 0 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, groupSize: 13 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, groupSize: 2.5 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, contactName: '   ' }, now)).toEqual({ contactName: 'err.contactName' });
  expect(validateBooking({ ...ok, contact: 'a@b.co' }, now)).toEqual({});
  expect(validateBooking({ ...ok, contact: '12345' }, now)).toEqual({ contact: 'err.contact' });
  expect(validateBooking({}, now)).toEqual({ date: 'err.date', slot: 'err.slot', groupSize: 'err.groupSize', contactName: 'err.contactName', contact: 'err.contact' });
});

test('impossible calendar dates are rejected', () => {
  expect(validateBooking({ ...ok, date: '2026-02-30' }, now)).toEqual({ date: 'err.date' });
  expect(validateBooking({ ...ok, date: '2026-13-01' }, now)).toEqual({ date: 'err.date' });
});

test('contact: phone numbers need 8 to 15 digits', () => {
  const contact = (c: string) => validateBooking({ ...ok, contact: c }, now);
  expect(contact('1234567')).toEqual({ contact: 'err.contact' });   // 7 digits
  expect(contact('12345678')).toEqual({});                          // 8 digits
  expect(contact('123456789012345')).toEqual({});                   // 15 digits
  expect(contact('1234567890123456')).toEqual({ contact: 'err.contact' }); // 16 digits
  expect(contact('+12345678')).toEqual({});                         // a leading +
  expect(contact('12345+678')).toEqual({ contact: 'err.contact' }); // a + anywhere else
});

test('contact: an e-mail needs a dot after the @', () => {
  expect(validateBooking({ ...ok, contact: 'a@b' }, now)).toEqual({ contact: 'err.contact' });
  expect(validateBooking({ ...ok, contact: 'a@b.c' }, now)).toEqual({});
});
