import { unaccent } from './text';

// A vendor's own Zalo account or phone number is linked to the stall once, with the stall number and the PIN the
// association handed out (Phase 4: real channels). Until then the service does not know whose message it is.

/** "MA 5 482913", "Mã 5 482913", "ma quan 5 pin 482913": the stall number and the 6-digit PIN, or null. */
export function parseLink(text: string): { stallNumber: number; pin: string } | null {
  const t = unaccent(text).toLowerCase().replace(/[.,:;#]/g, ' ').replace(/\s+/g, ' ').trim();
  const m = /^ma (?:quan )?(\d{1,3}) (?:pin )?(\d{6})$/.exec(t);
  return m ? { stallNumber: Number(m[1]), pin: m[2]! } : null;
}

export const LINK_HELP = 'StreetBite: số này chưa gắn với quán nào. Nhắn: MA <số quán> <mã PIN>, ví dụ MA 5 123456. Chưa có mã thì hỏi Hội.';
export const linkedReply = (number: number, name: string): string =>
  `Đã gắn số này với quán #${String(number)} ${name}. Từ giờ nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.`;

/**
 * A phone number as the gateway may send it ("0912 345 678", "+84912345678", "84912345678"), written one way:
 * "+84912345678". Null when it is not a Vietnamese mobile or landline number of 9–10 digits after the 0.
 */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[\s().-]/g, '');
  const m = /^(?:\+?84|0)(\d{9,10})$/.exec(digits);
  return m ? `+84${m[1]!}` : null;
}
