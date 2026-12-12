import type { Lang, Stall, StallStatus, StatusUpdate } from './types';
import { foldChar, normalise } from './text';
import { hmToMinutes, vnDate, vnMinutes, vnTime } from './time';

export type ParsedMessage =
  | { kind: 'status'; status: StallStatus }
  | { kind: 'correction'; text: string }
  | { kind: 'correction_empty' }
  /** "Có" / "Không": the vendor's answer to the association's question about a tour group. */
  | { kind: 'tour_answer'; yes: boolean }
  | { kind: 'unknown' };

export type DisplayState =
  | 'open' | 'few_left' | 'sold_out' | 'closed' | 'may_be_sold_out' | 'usually_open' | 'usually_closed';

// --- vendor messages (doc 04 §4) ---

function normaliseKeyword(text: string): string {
  return normalise(text).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

const KEYWORDS = new Map<string, StallStatus>(Object.entries({
  '1': 'open', mot: 'open', mo: 'open', 'mo hang': 'open', 'mo cua': 'open', 'mo lai': 'open',
  ban: 'open', 'dang ban': 'open', 'van ban': 'open', open: 'open',
  '4': 'few_left', bon: 'few_left', 'con it': 'few_left', 'sap het': 'few_left', 'gan het': 'few_left', 'few left': 'few_left',
  '2': 'sold_out', hai: 'sold_out', het: 'sold_out', 'het hang': 'sold_out', 'het mon': 'sold_out',
  'da het': 'sold_out', 'da het hang': 'sold_out', 'sold out': 'sold_out',
  '3': 'closed', ba: 'closed', nghi: 'closed', 'nghi ban': 'closed', 'khong ban': 'closed',
  dong: 'closed', 'dong cua': 'closed', closed: 'closed',
}));

// Words vendors put around a keyword: "nhắn số 1", "hết rồi ạ", "hôm nay nghỉ".
const LEAD = /^(nhan|so|hom nay|quan) /;
const TAIL = / (roi|hom nay|a|nhe|nha)$/;

function keywordStatus(text: string): StallStatus | undefined {
  let key = normaliseKeyword(text);
  for (;;) {
    const status = KEYWORDS.get(key);
    if (status) return status;
    const shorter = key.replace(LEAD, '').replace(TAIL, '');
    if (shorter === key) return undefined;
    key = shorter;
  }
}

// A vendor's answer to "can you serve this tour group?" (doc 04 §4). "Không bán" stays "closed" above.
const ANSWERS = new Map<string, boolean>(Object.entries({
  co: true, 'co a': true, duoc: true, 'duoc a': true, ok: true, 'tiep duoc': true, yes: true,
  khong: false, ko: false, 'khong a': false, 'khong duoc': false, 'khong tiep duoc': false, no: false,
}));

function tourAnswer(text: string): boolean | undefined {
  let key = normaliseKeyword(text);
  for (;;) {
    const yes = ANSWERS.get(key);
    if (yes !== undefined) return yes;
    const shorter = key.replace(LEAD, '').replace(TAIL, '');
    if (shorter === key) return undefined;
    key = shorter;
  }
}

function parseCorrection(text: string): string | undefined {
  const chars = [...text.trim().normalize('NFC')];
  let folded = '';
  let i = 0;
  while (i < chars.length && folded.length < 3) folded += foldChar(chars[i++]);
  if (folded !== 'sua') return undefined;
  if (i < chars.length && chars[i] !== ' ' && chars[i] !== ':') return undefined;
  return chars.slice(i).join('').replace(/^[:\s]+/, '');
}

export function parseStatusMessage(text: string): ParsedMessage {
  const status = keywordStatus(text);
  if (status) return { kind: 'status', status };
  const yes = tourAnswer(text);
  if (yes !== undefined) return { kind: 'tour_answer', yes };
  const correction = parseCorrection(text);
  if (correction === '') return { kind: 'correction_empty' };
  if (correction !== undefined) return { kind: 'correction', text: correction };
  return { kind: 'unknown' };
}

export function replyFor(parsed: ParsedMessage, at: Date): string {
  const t = vnTime(at);
  switch (parsed.kind) {
    case 'status':
      if (parsed.status === 'open') return `Đã ghi: MỞ HÀNG lúc ${t}. Hết hàng nhắn 2, nghỉ nhắn 3.`;
      if (parsed.status === 'few_left') return `Đã ghi: CÒN ÍT lúc ${t}. Khách lạ được báo phần còn lại để cho khách quen. Hết hẳn nhắn 2.`;
      if (parsed.status === 'sold_out') return `Đã ghi: HẾT HÀNG lúc ${t}. Nhắn nhầm? Nhắn 1 để mở lại.`;
      return `Đã ghi: NGHỈ lúc ${t}. Nhắn nhầm? Nhắn 1 để mở lại.`;
    case 'correction':
      return 'Cảm ơn. Hội sẽ kiểm tra trước khi sửa.';
    case 'correction_empty':
      return 'Chưa có điều cần sửa. Viết ngay sau chữ Sửa, trong cùng một tin. Ví dụ: Sửa: phở bò giá 50 nghìn.';
    case 'tour_answer':
      // The server replies with the group it recorded the answer for; this is the reply when nothing was asked.
      return 'Hội chưa hỏi gì đang chờ trả lời. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.';
    case 'unknown':
      return 'Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.';
  }
}

// --- status rules (doc 04 §3) ---

export function displayStatus(
  stall: Stall,
  latest: StatusUpdate | undefined,
  now: Date,
): { state: DisplayState; confirmed: boolean; updatedAt?: string } {
  const nowMin = vnMinutes(now);
  const endsBy = hmToMinutes(stall.pattern.usuallyEndsBy);
  if (latest) {
    const at = new Date(latest.at);
    if (at.getTime() <= now.getTime() && vnDate(at) === vnDate(now)) {
      const updatedAt = vnTime(at);
      if (latest.status === 'sold_out') return { state: 'sold_out', confirmed: true, updatedAt };
      if (latest.status === 'closed') return { state: 'closed', confirmed: true, updatedAt };
      if (nowMin >= endsBy) return { state: 'may_be_sold_out', confirmed: true, updatedAt };
      if (latest.status === 'few_left') return { state: 'few_left', confirmed: true, updatedAt };
      return { state: 'open', confirmed: true, updatedAt };
    }
  }
  if (hmToMinutes(stall.pattern.opens) <= nowMin && nowMin < endsBy) {
    return { state: 'usually_open', confirmed: false };
  }
  return { state: 'usually_closed', confirmed: false };
}

const LINES: Record<DisplayState, Record<Lang, string>> = {
  open: { en: 'Open · updated {t}', vi: 'Đang mở · cập nhật {t}' },
  few_left: { en: 'Few left, kept for regulars · updated {t}', vi: 'Còn ít, để cho khách quen · cập nhật {t}' },
  sold_out: { en: 'Sold out · updated {t}', vi: 'Hết hàng · cập nhật {t}' },
  closed: { en: 'Closed today · updated {t}', vi: 'Hôm nay nghỉ · cập nhật {t}' },
  may_be_sold_out: { en: 'May be sold out · opened {t}', vi: 'Có thể đã hết · mở lúc {t}' },
  usually_open: { en: 'Usually open now · not confirmed today', vi: 'Thường mở giờ này · hôm nay chưa xác nhận' },
  usually_closed: { en: 'Usually closed now', vi: 'Thường nghỉ giờ này' },
};

export function statusLine(lang: Lang, d: ReturnType<typeof displayStatus>): string {
  return LINES[d.state][lang].replace('{t}', d.updatedAt ?? '');
}

const SHORT: Record<string, Record<Lang, string>> = {
  open: { en: 'Open · updated {t}', vi: 'Đang mở · cập nhật {t}' },
  few_left: { en: 'Few left · kept for regulars', vi: 'Còn ít · để cho khách quen' },
  sold_out: { en: 'Sold out · {t}', vi: 'Hết hàng · {t}' },
  closed: { en: 'Closed today', vi: 'Hôm nay nghỉ' },
  may_be_sold_out: { en: 'May be sold out', vi: 'Có thể đã hết' },
  usually_open: { en: 'Usually open until {end}', vi: 'Thường mở đến {end}' },
  usually_open_until_sold_out: { en: 'Usually open · until sold out', vi: 'Thường mở · bán đến khi hết' },
  usually_opens: { en: 'Usually opens about {opens}', vi: 'Thường mở khoảng {opens}' },
  usually_closed: { en: 'Usually closed now', vi: 'Thường nghỉ giờ này' },
};

/**
 * The one short line shown for a stall in lists and in its summary (redesign §6.2).
 * "Usually" is what says the stall has not confirmed today; no line promises an opening or closing time.
 */
export function shortStatusLine(lang: Lang, stall: Stall, d: ReturnType<typeof displayStatus>, now: Date): string {
  const { opens, usuallyEndsBy, untilSoldOut } = stall.pattern;
  let key: string = d.state;
  if (d.state === 'usually_open' && untilSoldOut) key = 'usually_open_until_sold_out';
  if (d.state === 'usually_closed' && vnMinutes(now) < hmToMinutes(opens)) key = 'usually_opens';
  return SHORT[key][lang]
    .replace('{t}', d.updatedAt ?? '')
    .replace('{end}', usuallyEndsBy)
    .replace('{opens}', opens);
}

export function patternSentence(lang: Lang, stall: Stall): string {
  const { opens, usuallyEndsBy, untilSoldOut } = stall.pattern;
  if (untilSoldOut) {
    return lang === 'en'
      ? `Opens about ${opens}, until sold out, usually before ${usuallyEndsBy}`
      : `Mở khoảng ${opens}, bán đến khi hết, thường trước ${usuallyEndsBy}`;
  }
  return lang === 'en' ? `Usually ${opens}–${usuallyEndsBy}` : `Thường ${opens}–${usuallyEndsBy}`;
}

export function isOpenCandidate(state: DisplayState): boolean {
  return state === 'open' || state === 'usually_open';
}

export function latestUpdate(updates: StatusUpdate[], stallId: string): StatusUpdate | undefined {
  let best: StatusUpdate | undefined;
  for (const u of updates) {
    if (u.stallId === stallId && (!best || Date.parse(u.at) >= Date.parse(best.at))) best = u;
  }
  return best;
}
