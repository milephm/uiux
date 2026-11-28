import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { BookingRequest } from '../../domain/types';
import type { AdminCorrection } from '../../shared/api';
import { FIXTURES } from '../../fixtures';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, mockApi, renderApp } from '../../test-utils';

const NOW = '2026-11-23T00:40:00.000Z'; // 07:40 in Vietnam: stalls 1, 2, 3, 4 and 11 are usually open
const correction = (id: string, status: AdminCorrection['status']): AdminCorrection => ({
  id, stallId: 's01', text: 'Giá phở 50 nghìn', source: 'visitor', status, createdAt: '2026-11-22T03:00:00.000Z',
});
const booking = (id: string, status: BookingRequest['status']): BookingRequest => ({
  id, date: '2026-11-28', slot: '08:30', groupSize: 2, contactName: 'Ann', contact: 'ann@example.com', dietNote: '', status,
  createdAt: '2026-11-22T03:00:00.000Z',
});
const overview = (over: Parameters<typeof fixtureOverview>[0] = {}) => fixtureOverview({ serverNow: NOW, demoNow: null, ...over });

/** Makes the page believe the screen is at least 900 px wide (jsdom has no layout). */
function wideScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: /min-width:\s*900px/.test(query), media: query,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  }));
}

beforeEach(() => { localStorage.clear(); resetAllStores(); });
afterEach(() => { vi.unstubAllGlobals(); });

async function open(over: Parameters<typeof fixtureOverview>[0] = {}) {
  mockApi('GET /api/admin/overview', 200, overview(over));
  renderApp('/admin');
  await screen.findByRole('heading', { level: 1, name: 'Quán' });
}
const tile = (label: string) => screen.getByText(label).closest('[data-tile]')!;

describe('the four summary tiles', () => {
  test('count what the page already knows', async () => {
    await open({
      corrections: [correction('c1', 'pending'), correction('c2', 'pending'), correction('c3', 'approved')],
      bookings: [booking('b1', 'pending'), booking('b2', 'confirmed')],
    });
    expect(tile('Quán đang hiển thị')).toHaveTextContent('8');
    expect(tile('Đang mở')).toHaveTextContent('5');
    expect(tile('Cần kiểm tra dữ liệu')).toHaveTextContent('1');
    expect(tile('Việc chờ xử lý')).toHaveTextContent('3');
  });

  test('a stall hidden from visitors is not counted as shown or open', async () => {
    const stalls = overview().stalls.map((s) => (s.id === 's01' ? { ...s, listed: false } : s));
    await open({ stalls });
    expect(tile('Quán đang hiển thị')).toHaveTextContent('7');
    expect(tile('Đang mở')).toHaveTextContent('4');
  });

  test('with nothing waiting the pending tile says 0', async () => {
    await open();
    expect(tile('Việc chờ xử lý')).toHaveTextContent('0');
  });
});

describe('the list of stalls', () => {
  test('on a phone each stall is one card that opens its editor, oldest confirmation first', async () => {
    await open();
    expect(screen.queryByRole('table')).toBeNull();
    const cards = within(screen.getByRole('list', { name: 'Danh sách các quán' })).getAllByRole('link');
    expect(cards).toHaveLength(FIXTURES.stalls.length);
    expect(cards[0]).toHaveAttribute('href', '/admin/stalls/s03'); // confirmed 1 Oct 2026
    expect(cards[0]).toHaveTextContent('Cần kiểm tra');
    expect(cards[0]).toHaveTextContent('53 ngày trước');
    expect(cards[1]).not.toHaveTextContent('Cần kiểm tra');
    for (const s of FIXTURES.stalls) {
      expect(screen.getAllByRole('link').filter((a) => a.getAttribute('href') === `/admin/stalls/${s.id}`)).toHaveLength(1);
    }
  });

  test('a card says what visitors see now and the last message of today', async () => {
    await open({ latestUpdates: [{ stallId: 's01', status: 'sold_out', at: '2026-11-23T00:10:00.000Z', source: 'vendor' }] });
    const card = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/admin/stalls/s01')!;
    expect(card).toHaveTextContent('Hết hàng · cập nhật 07:10');
    expect(card).toHaveTextContent('báo lúc 07:10');
  });

  test('on a wide screen the same stalls are a table with one edit link each', async () => {
    wideScreen();
    await open();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(
      ['Số', 'Quán', 'Khách đang thấy', 'Tin nhắn cuối', 'Xác nhận dữ liệu', 'Sửa']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(FIXTURES.stalls.length);
    expect(rows[0]).toHaveTextContent('Xôi Bà Lan');
    expect(rows[0]).toHaveTextContent('Cần kiểm tra');
    expect(within(rows[0]).getByRole('link', { name: 'Sửa quán Xôi Bà Lan' })).toHaveAttribute('href', '/admin/stalls/s03');
    expect(screen.queryByRole('list', { name: 'Danh sách các quán' })).toBeNull();
  });

  test('"Thêm quán" is in the page header', async () => {
    await open();
    expect(screen.getByRole('link', { name: 'Thêm quán' })).toHaveAttribute('href', '/admin/stalls/new');
  });
});

describe('the back-office navigation', () => {
  test('lists the six pages and marks the current one', async () => {
    await open();
    const nav = screen.getByRole('navigation', { name: 'Hội' });
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(
      ['/admin', '/admin/corrections', '/admin/bookings', '/admin/registrations', '/admin/zalo', '/admin/tools']);
    expect(within(nav).getByRole('link', { name: 'Quán' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Công cụ' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
  });

  test('shows how many items wait on Góp ý sửa and Đặt tour, as a badge and in the name', async () => {
    await open({ corrections: [correction('c1', 'pending'), correction('c2', 'pending')], bookings: [booking('b1', 'pending')] });
    const nav = screen.getByRole('navigation', { name: 'Hội' });
    expect(within(within(nav).getByRole('link', { name: 'Góp ý sửa (2)' })).getByText('2')).toHaveAttribute('aria-hidden', 'true');
    expect(within(within(nav).getByRole('link', { name: 'Đặt tour (1)' })).getByText('1')).toHaveAttribute('aria-hidden', 'true');
  });

  test('with nothing waiting there is no badge', async () => {
    await open();
    const link = within(screen.getByRole('navigation', { name: 'Hội' })).getByRole('link', { name: 'Góp ý sửa (0)' });
    expect(link).toHaveTextContent(/^Góp ý sửa$/);
  });

  test('on a wide screen the navigation is a sidebar that names the association', async () => {
    wideScreen();
    await open();
    const side = screen.getByTestId('admin-sidebar');
    expect(side).toHaveTextContent('StreetBite');
    expect(side).toHaveTextContent('Hội ẩm thực phường');
    expect(within(side).getByRole('navigation', { name: 'Hội' })).toBeInTheDocument();
    expect(within(side).getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
  });

  test('on a phone there is no sidebar', async () => {
    await open();
    expect(screen.queryByTestId('admin-sidebar')).toBeNull();
  });
});
