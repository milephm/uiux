import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { BookingRequest } from '../../domain/types';
import type { AdminCorrection, AdminOverview } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

const NOW = '2026-11-23T00:40:00.000Z'; // Monday 07:40 in Vietnam
const ago = (minutes: number) => new Date(Date.parse(NOW) - minutes * 60_000).toISOString();
const correction = (id: string, stallId: string, text: string, source: AdminCorrection['source']): AdminCorrection => ({
  id, stallId, text, source, status: 'pending', createdAt: '2026-11-23T00:20:00.000Z',
});
const booking = (id: string, over: Partial<BookingRequest> = {}): BookingRequest => ({
  id, date: '2026-11-28', slot: '06:30', groupSize: 2, contactName: 'Ann', contact: 'ann@example.com', dietNote: '', status: 'pending',
  createdAt: '2026-11-22T03:00:00.000Z', ...over,
});
const DASHBOARD: AdminOverview['dashboard'] = {
  confirmedOpen: 19, unconfirmed: 6, closed: 2,
  cardViews: { total: 148, byDay: [{ day: '2026-11-23', count: 148 }] },
  freshness: [
    { stallId: 's05', status: 'unconfirmed', at: ago(3 * 24 * 60) },
    { stallId: 's04', status: 'unconfirmed', at: ago(26 * 60) },
    { stallId: 's03', status: 'open', at: ago(60) },
    { stallId: 's02', status: 'open', at: ago(30) },
    { stallId: 's01', status: 'sold_out', at: ago(75) },
  ],
};
const overview = (over: Partial<AdminOverview> = {}) => fixtureOverview({
  serverNow: NOW, demoNow: null, dashboard: DASHBOARD,
  corrections: [correction('c1', 's01', 'Giá phở 50k thành 55k', 'regular'), correction('c2', 's02', 'Bánh mì có pate', 'visitor')],
  bookings: [booking('b1')], ...over,
});

/** Makes the page believe the screen is at least 900 px wide (jsdom has no layout). */
function wideScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: /min-width:\s*900px/.test(query), media: query,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  }));
}

beforeEach(() => { localStorage.clear(); resetAllStores(); wideScreen(); });
afterEach(() => { vi.unstubAllGlobals(); });

async function open(over: Partial<AdminOverview> = {}) {
  mockApi('GET /api/admin/overview', 200, overview(over));
  renderApp('/admin');
  await screen.findByRole('heading', { level: 1, name: /^Sáng nay/ });
}

describe('the back-office overview (Figma: Admin)', () => {
  test('the sidebar has five pages, with the number of stalls and of what is waiting', async () => {
    await open();
    const nav = within(screen.getByRole('navigation', { name: 'Hội' }));
    expect(nav.getAllByRole('link').map((a) => a.getAttribute('aria-label') ?? a.textContent)).toEqual([
      'Tổng quan', 'Quán (8)', 'Góp ý (2)', 'Tour (1)', 'Cài đặt',
    ]);
    expect(nav.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute('aria-current', 'page');
  });
  test('the header gives the date and time of the service clock, how many stalls there are, and "+ Thêm quán"', async () => {
    await open();
    expect(screen.getByText('Thứ Hai, 23/11 · 07:40')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Sáng nay, 8 quán' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Thêm quán' })).toHaveAttribute('href', '/admin/stalls/new');
  });
  test('four cards: confirmed open, not confirmed, closed or sold out, and views of the order card', async () => {
    await open();
    const cards = [
      ['Đã xác nhận mở', '19', 'trong 3 giờ qua'],
      ['Chưa xác nhận', '6', 'khách thấy “thường mở”'],
      ['Nghỉ / hết hàng', '2', 'hôm nay'],
      ['Lượt xem thẻ gọi món', '148', 'tuần này'],
    ] as const;
    for (const [title, value, note] of cards) {
      const card = screen.getByText(title).closest('[data-tile]') as HTMLElement;
      expect(within(card).getByText(value)).toBeInTheDocument();
      expect(within(card).getByText(note)).toBeInTheDocument();
    }
  });
  test('"Độ mới thông tin" lists stalls oldest first with how long ago, and "Gọi hỏi" only where nothing is confirmed', async () => {
    await open();
    const table = screen.getByRole('region', { name: 'Độ mới thông tin' });
    expect(within(table).getByText('Cũ nhất lên đầu')).toBeInTheDocument();
    const rows = within(table).getAllByRole('row').slice(1);
    const names = FIXTURE_NAMES;
    expect(rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent?.replace(/\s+/g, ' ').trim()))).toEqual([
      [names.s05, '○ Thường mở · chưa xác nhận', '3 ngày', 'Gọi hỏi'],
      [names.s04, '○ Thường mở · chưa xác nhận', '26 giờ', 'Gọi hỏi'],
      [names.s03, '● Đang mở', '1 giờ', 'Xem'],
      [names.s02, '● Đang mở', '30 phút', 'Xem'],
      [names.s01, '● Hết hàng', '1 giờ 15', 'Xem'],
    ]);
    expect(within(rows[2]!).getByRole('link', { name: 'Xem' })).toHaveAttribute('href', '/admin/stalls/s03');
  });
  test('"Gọi hỏi" asks that stall and says it did', async () => {
    mockApi('POST /api/admin/stalls/s05/ask', 201, { id: 'm1' });
    await open();
    const table = screen.getByRole('region', { name: 'Độ mới thông tin' });
    await userEvent.click(within(within(table).getAllByRole('row')[1]!).getByRole('button', { name: 'Gọi hỏi' }));
    expect(lastBody('POST /api/admin/stalls/s05/ask')).toEqual({});
    expect(await within(table).findByText('Đã nhắn')).toBeInTheDocument();
  });
  test('pending corrections: the stall and the text, who sent it, "Duyệt" opens the editor and "Bỏ qua" rejects', async () => {
    mockApi('POST /api/admin/corrections/c2', 200, { ...correction('c2', 's02', 'Bánh mì có pate', 'visitor'), status: 'rejected' });
    await open();
    const card = screen.getByRole('region', { name: 'Góp ý chờ duyệt · 2' });
    expect(within(card).getByText(`${FIXTURE_NAMES.s01}: Giá phở 50k thành 55k`)).toBeInTheDocument();
    expect(within(card).getByText(/^Chủ quán gửi · 07:20$/)).toBeInTheDocument();
    expect(within(card).getByText(/^Du khách báo · 07:20$/)).toBeInTheDocument();
    expect(within(card).getAllByRole('link', { name: 'Duyệt' })[0]).toHaveAttribute('href', '/admin/stalls/s01?correction=c1');
    await userEvent.click(within(card).getAllByRole('button', { name: 'Bỏ qua' })[1]!);
    expect(lastBody('POST /api/admin/corrections/c2')).toEqual({ status: 'rejected' });
  });
  test('new tour requests: day, date, how many and the diet note', async () => {
    await open({ bookings: [booking('b1', { dietNote: 'Vegetarian. Allergic to: peanuts.' }), booking('b2', { date: '2026-11-29', groupSize: 5 })] });
    const card = screen.getByRole('region', { name: 'Yêu cầu tour · 2 mới' });
    expect(within(card).getByText('T7 28/11 · 2 khách · Vegetarian. Allergic to: peanuts.')).toBeInTheDocument();
    expect(within(card).getByText('CN 29/11 · 5 khách')).toBeInTheDocument();
  });
  test('with nothing waiting the cards say so and no table or list is empty', async () => {
    await open({ corrections: [], bookings: [], dashboard: { ...DASHBOARD, freshness: [] } });
    expect(screen.getByText('Không có góp ý nào chờ duyệt.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có yêu cầu tour mới.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
  test('the stall list is at /admin/stalls', async () => {
    mockApi('GET /api/admin/overview', 200, overview());
    renderApp('/admin/stalls');
    expect(await screen.findByRole('heading', { level: 1, name: 'Quán' })).toBeInTheDocument();
  });
  test('"Cài đặt" leads to the registrations and the Zalo stand-in', async () => {
    mockApi('GET /api/admin/overview', 200, overview());
    renderApp('/admin/tools');
    await screen.findByRole('heading', { level: 1, name: 'Công cụ trình diễn' });
    expect(screen.getByRole('link', { name: /^Đăng ký quán/ })).toHaveAttribute('href', '/admin/registrations');
    expect(screen.getByRole('link', { name: 'Zalo (giả lập)' })).toHaveAttribute('href', '/admin/zalo');
  });
});

/** The names of the fixture stalls, by id. */
const FIXTURE_NAMES = Object.fromEntries(overview().stalls.map((s) => [s.id, s.name])) as Record<string, string>;

describe('a long diet note on the overview', () => {
  test('keeps the allergy, which comes first, when it is cut to fit', async () => {
    const note = 'Allergic to: peanuts. Vegetarian. Avoids: meat, fish, shellfish, bone broth, fish sauce, egg, milk.';
    await open({ bookings: [booking('b1', { dietNote: note })] });
    const card = screen.getByRole('region', { name: 'Y\u00eau c\u1ea7u tour \u00b7 1 m\u1edbi' });
    expect(within(card).getByText(/Allergic to: peanuts\./)).toBeInTheDocument();
  });
});
