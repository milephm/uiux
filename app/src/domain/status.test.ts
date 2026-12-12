import { fixtureStall as stallById } from '../fixtures/lookup';
import { vnDate, vnTime, vnEpochDay } from './time';
import { parseStatusMessage, replyFor, displayStatus, statusLine, shortStatusLine, patternSentence, isOpenCandidate, latestUpdate } from './status';

const s01 = stallById('s01')!;            // 05:00–11:30, until sold out
const at = (iso: string) => new Date(iso); // Vietnam is UTC+7
const upd = (status: 'open' | 'few_left' | 'sold_out' | 'closed', iso: string) =>
  ({ stallId: 's01', status, at: iso, source: 'vendor' as const });

test('Vietnam time ignores the device zone', () => {
  const d = at('2026-11-22T17:30:00Z');    // 00:30 on 23 Nov in Vietnam
  expect(vnDate(d)).toBe('2026-11-23');
  expect(vnTime(d)).toBe('00:30');
  expect(vnEpochDay(at('2026-11-23T05:00:00Z'))).toBe(20780);
});

test.each([
  ['1', 'open'], ['Mo hang', 'open'], ['MỞ CỬA', 'open'],
  ['2', 'sold_out'], ['2.', 'sold_out'], ['  Hết hàng. ', 'sold_out'], ['HET', 'sold_out'],
  ['3', 'closed'], ['nghỉ', 'closed'], ['Đóng  cửa', 'closed'],
  ['một', 'open'], ['số 1', 'open'], ['Nhắn số một', 'open'], ['đang bán', 'open'], ['mở lại', 'open'],
  ['hai', 'sold_out'], ['hết rồi', 'sold_out'], ['Hết hàng rồi ạ', 'sold_out'], ['đã hết', 'sold_out'],
  ['số ba', 'closed'], ['Nghỉ hôm nay', 'closed'], ['hôm nay nghỉ', 'closed'], ['hôm nay không bán', 'closed'],
])('message %j means %s', (text, status) => {
  expect(parseStatusMessage(text)).toEqual({ kind: 'status', status });
});

test('corrections and unknowns', () => {
  expect(parseStatusMessage('Sửa: giá phở 50k')).toEqual({ kind: 'correction', text: 'giá phở 50k' });
  expect(parseStatusMessage('sua gia pho 50k')).toEqual({ kind: 'correction', text: 'gia pho 50k' });
  expect(parseStatusMessage('alo')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('12')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('số 5')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('1 2')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('hôm nay hết hàng sớm vì đông khách')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('rồi')).toEqual({ kind: 'unknown' });
});

test('replies use the exact copy', () => {
  const t = at('2026-11-23T00:40:00Z');    // 07:40
  expect(replyFor({ kind: 'status', status: 'sold_out' }, t)).toBe('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.');
  expect(replyFor({ kind: 'status', status: 'open' }, t)).toBe('Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3.');
  expect(replyFor({ kind: 'unknown' }, t)).toBe('Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.');
  expect(replyFor({ kind: 'correction', text: 'x' }, t)).toBe('Cảm ơn. Hội sẽ kiểm tra trước khi sửa.');
  expect(replyFor({ kind: 'status', status: 'closed' }, t)).toBe('Đã ghi: NGHỈ lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.');
});

test('status confirmed today', () => {
  const now = at('2026-11-23T01:00:00Z');  // 08:00
  expect(displayStatus(s01, upd('sold_out', '2026-11-23T00:40:00Z'), now))
    .toEqual({ state: 'sold_out', confirmed: true, updatedAt: '07:40' });
  expect(displayStatus(s01, upd('open', '2026-11-22T22:00:00Z'), now))
    .toEqual({ state: 'open', confirmed: true, updatedAt: '05:00' });
});

test('open but past the usual sell-out time', () => {
  const now = at('2026-11-23T04:45:00Z');  // 11:45
  expect(displayStatus(s01, upd('open', '2026-11-22T22:00:00Z'), now).state).toBe('may_be_sold_out');
});

test('no update today falls back to the pattern', () => {
  expect(displayStatus(s01, undefined, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'usually_open', confirmed: false });
  expect(displayStatus(s01, undefined, at('2026-11-23T08:00:00Z')).state).toBe('usually_closed'); // 15:00
  expect(displayStatus(s01, undefined, at('2026-11-23T04:30:00Z')).state).toBe('usually_closed'); // 11:30 exactly
});

test("yesterday's sold-out does not carry over", () => {
  const yesterday = upd('sold_out', '2026-11-22T00:40:00Z');
  expect(displayStatus(s01, yesterday, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'usually_open', confirmed: false });
});

test('"today" is the Vietnamese day, not the UTC day', () => {
  const lateLastNight = upd('closed', '2026-11-22T16:00:00Z'); // 23:00 on 22 Nov, Vietnam
  const now = at('2026-11-22T17:30:00Z');                      // 00:30 on 23 Nov, Vietnam — same UTC day
  expect(displayStatus(s01, lateLastNight, now)).toEqual({ state: 'usually_closed', confirmed: false });
});

test('wording', () => {
  expect(statusLine('en', { state: 'open', confirmed: true, updatedAt: '07:40' })).toBe('Open · updated 07:40');
  expect(statusLine('vi', { state: 'may_be_sold_out', confirmed: true, updatedAt: '05:00' })).toBe('Có thể đã hết · mở lúc 05:00');
  expect(statusLine('en', { state: 'usually_open', confirmed: false })).toBe('Usually open now · not confirmed today');
  expect(patternSentence('en', s01)).toBe('Opens about 05:00, until sold out, usually before 11:30');
  expect(patternSentence('en', stallById('s11')!)).toBe('Usually 07:00–17:00');
  expect(isOpenCandidate('may_be_sold_out')).toBe(false);
});

test.each(['constructor', 'toString', 'ValueOf', '__proto__', 'hasOwnProperty'])(
  'inherited object keys are not statuses: %s',
  (text) => {
    expect(parseStatusMessage(text)).toEqual({ kind: 'unknown' });
  },
);

test('latestUpdate: two updates with the same instant, the later array entry wins', () => {
  const same = '2026-11-23T00:40:00Z';
  expect(latestUpdate([upd('open', same), upd('sold_out', same)], 's01')?.status).toBe('sold_out');
  expect(latestUpdate([upd('sold_out', same), upd('open', same)], 's01')?.status).toBe('open');
  expect(latestUpdate([upd('open', same)], 's02')).toBeUndefined();
});

// Doc 04 §3: every status line and usual-pattern sentence, word for word.
test.each([
  ['open', 'Open · updated 07:40', 'Đang mở · cập nhật 07:40'],
  ['sold_out', 'Sold out · updated 07:40', 'Hết hàng · cập nhật 07:40'],
  ['closed', 'Closed today · updated 07:40', 'Hôm nay nghỉ · cập nhật 07:40'],
  ['may_be_sold_out', 'May be sold out · opened 07:40', 'Có thể đã hết · mở lúc 07:40'],
  ['usually_open', 'Usually open now · not confirmed today', 'Thường mở giờ này · hôm nay chưa xác nhận'],
  ['usually_closed', 'Usually closed now', 'Thường nghỉ giờ này'],
] as const)('status line for %s in both languages', (state, en, vi) => {
  const d = { state, confirmed: state !== 'usually_open' && state !== 'usually_closed', updatedAt: '07:40' };
  expect(statusLine('en', d)).toBe(en);
  expect(statusLine('vi', d)).toBe(vi);
});

test.each([
  ['s01', 'en', 'Opens about 05:00, until sold out, usually before 11:30'],
  ['s01', 'vi', 'Mở khoảng 05:00, bán đến khi hết, thường trước 11:30'],
  ['s11', 'en', 'Usually 07:00–17:00'],
  ['s11', 'vi', 'Thường 07:00–17:00'],
] as const)('pattern sentence for %s in %s', (id, lang, text) => {
  expect(patternSentence(lang, stallById(id)!)).toBe(text);
});

test('boundaries: the minute a stall opens it is usually open; the minute it usually ends it is not', () => {
  expect(displayStatus(s01, undefined, at('2026-11-22T21:59:00Z')).state).toBe('usually_closed'); // 04:59
  expect(displayStatus(s01, undefined, at('2026-11-22T22:00:00Z')).state).toBe('usually_open');   // 05:00 = opens
  expect(displayStatus(s01, undefined, at('2026-11-23T04:29:00Z')).state).toBe('usually_open');   // 11:29
  expect(displayStatus(s01, undefined, at('2026-11-23T04:30:00Z')).state).toBe('usually_closed'); // 11:30 = usuallyEndsBy
});

test('boundaries: an open update turns into "may be sold out" exactly at usuallyEndsBy', () => {
  const open = upd('open', '2026-11-22T22:00:00Z');
  expect(displayStatus(s01, open, at('2026-11-23T04:29:00Z')).state).toBe('open');            // 11:29
  expect(displayStatus(s01, open, at('2026-11-23T04:30:00Z')).state).toBe('may_be_sold_out'); // 11:30
});

test('a confirmed closed update stays closed all day, even outside the usual hours', () => {
  const closed = upd('closed', '2026-11-22T22:30:00Z');
  expect(displayStatus(s01, closed, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'closed', confirmed: true, updatedAt: '05:30' });
  expect(displayStatus(s01, closed, at('2026-11-23T08:00:00Z')).state).toBe('closed');
});

test('a correction keyword with no text after it is unknown, not an empty correction', () => {
  expect(parseStatusMessage('sua')).toEqual({ kind: 'correction_empty' });
  expect(parseStatusMessage('Sửa')).toEqual({ kind: 'correction_empty' });
  expect(parseStatusMessage('sua:')).toEqual({ kind: 'correction_empty' });
  expect(parseStatusMessage('Sửa: ')).toEqual({ kind: 'correction_empty' });
  expect(parseStatusMessage('suat')).toEqual({ kind: 'unknown' });
  expect(replyFor({ kind: 'correction_empty' }, new Date())).toContain('Viết ngay sau chữ Sửa');
  expect(parseStatusMessage('sua :x')).toEqual({ kind: 'correction', text: 'x' });
});

test('an update stamped later than now is not shown (the demo clock was moved back)', () => {
  const later = upd('open', '2026-11-23T03:40:00Z');           // 10:40
  const d = displayStatus(s01, later, at('2026-11-23T00:40:00Z')); // now 07:40
  expect(d).toEqual({ state: 'usually_open', confirmed: false });
});

describe('short status line (redesign §6.2)', () => {
  // 09:00–20:15, not "until sold out"
  const stall = { ...s01, pattern: { opens: '09:00', usuallyEndsBy: '20:15', untilSoldOut: false } };
  const day = (hm: string) => at(new Date(`2026-11-23T${hm}:00+07:00`).toISOString());
  const line = (lang: 'en' | 'vi', st: typeof stall, latest: ReturnType<typeof upd> | undefined, now: Date) =>
    shortStatusLine(lang, st, displayStatus(st, latest, now), now);
  const utc = (hm: string) => new Date(`2026-11-23T${hm}:00+07:00`).toISOString();

  test.each([
    ['open', upd('open', utc('12:10')), '12:30', 'Open · updated 12:10', 'Đang mở · cập nhật 12:10'],
    ['sold out', upd('sold_out', utc('11:40')), '12:30', 'Sold out · 11:40', 'Hết hàng · 11:40'],
    ['closed', upd('closed', utc('08:00')), '12:30', 'Closed today', 'Hôm nay nghỉ'],
    ['may be sold out', upd('open', utc('09:05')), '20:30', 'May be sold out', 'Có thể đã hết'],
    ['usually open', undefined, '10:00', 'Usually open until 20:15', 'Thường mở đến 20:15'],
    ['usually closed before opening', undefined, '07:00', 'Usually opens about 09:00', 'Thường mở khoảng 09:00'],
    ['usually closed after closing', undefined, '21:00', 'Usually closed now', 'Thường nghỉ giờ này'],
  ] as const)('%s', (_name, latest, hm, en, vi) => {
    expect(line('en', stall, latest, day(hm))).toBe(en);
    expect(line('vi', stall, latest, day(hm))).toBe(vi);
  });

  test('usually open at a stall that sells until sold out names no closing time', () => {
    const untilSoldOut = { ...stall, pattern: { ...stall.pattern, untilSoldOut: true } };
    expect(line('en', untilSoldOut, undefined, day('10:00'))).toBe('Usually open · until sold out');
    expect(line('vi', untilSoldOut, undefined, day('10:00'))).toBe('Thường mở · bán đến khi hết');
  });

  test('no line ever promises: none starts with "Open until"', () => {
    for (const hm of ['07:00', '10:00', '21:00']) {
      expect(line('en', stall, undefined, day(hm))).not.toMatch(/^Open until/);
    }
  });
});

test('"có" and "không" answer the association\'s question about a tour group, in the words vendors use', () => {
  for (const yes of ['Có', 'co', 'có ạ', 'Được', 'được ạ', 'OK', 'tiếp được']) expect(parseStatusMessage(yes)).toEqual({ kind: 'tour_answer', yes: true });
  for (const no of ['Không', 'ko', 'không ạ', 'không được', 'Không tiếp được']) expect(parseStatusMessage(no)).toEqual({ kind: 'tour_answer', yes: false });
  // "Không bán" is still "closed", and the digits keep their meaning.
  expect(parseStatusMessage('không bán')).toEqual({ kind: 'status', status: 'closed' });
  expect(parseStatusMessage('2')).toEqual({ kind: 'status', status: 'sold_out' });
});

test.each([['4'], ['Còn ít'], ['còn ít ạ'], ['sắp hết'], ['gần hết'], ['bốn']])(
  '"%s" means few portions are left, kept for regulars (H7)', (text) => {
    expect(parseStatusMessage(text)).toEqual({ kind: 'status', status: 'few_left' });
  });

test('few left: shown as its own state until the usual end, and the reply says what visitors will read', () => {
  const few = upd('few_left', '2026-11-23T00:40:00Z'); // 07:40
  expect(displayStatus(s01, few, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'few_left', confirmed: true, updatedAt: '07:40' });
  expect(displayStatus(s01, few, at('2026-11-23T04:30:00Z')).state).toBe('may_be_sold_out');
  expect(statusLine('en', { state: 'few_left', confirmed: true, updatedAt: '07:40' })).toBe('Few left, kept for regulars · updated 07:40');
  expect(replyFor({ kind: 'status', status: 'few_left' }, at('2026-11-23T00:40:00Z')))
    .toBe('Đã ghi: CÒN ÍT lúc 07:40. Khách lạ được báo phần còn lại để cho khách quen. Hết hẳn nhắn 2.');
});
