import { expect, test } from 'vitest';
import { LINK_HELP, linkedReply, normalisePhone, parseLink } from './senderLink';

test.each([
  ['MA 5 482913', { stallNumber: 5, pin: '482913' }],
  ['Mã 5 482913', { stallNumber: 5, pin: '482913' }],
  ['ma quan 12 pin 482913', { stallNumber: 12, pin: '482913' }],
  ['  mã: 5, 482913 ', { stallNumber: 5, pin: '482913' }],
])('a link message: %s', (text, want) => {
  expect(parseLink(text)).toEqual(want);
});

test.each(['1', 'MA 5', 'MA 5 48291', 'MA five 482913', 'ma 5 4829131', 'Mở hàng'])('not a link message: %s', (text) => {
  expect(parseLink(text)).toBeNull();
});

test('the replies say how to link and what to send next', () => {
  expect(LINK_HELP).toContain('MA <số quán> <mã PIN>');
  expect(linkedReply(5, 'Cơm chay Chị Mai')).toBe('Đã gắn số này với quán #5 Cơm chay Chị Mai. Từ giờ nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.');
});

test('phone numbers are written one way', () => {
  for (const raw of ['0912 345 678', '+84912345678', '84912345678', '(091) 234-5678']) expect(normalisePhone(raw), raw).toBe('+84912345678');
  expect(normalisePhone('12345')).toBeNull();
  expect(normalisePhone('+1 415 555 0100')).toBeNull();
});
