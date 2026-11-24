import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { BookingRequest } from '../../domain/types';
import type { AdminCorrection } from '../../shared/api';
import { useAdmin } from '../../state/admin';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

const NOW = '2026-11-23T00:40:00.000Z'; // 07:40 in Vietnam
const SIGN_IN_AGAIN = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';
const unauthorized = (message = SIGN_IN_AGAIN) => ({ error: { code: 'unauthorized', message } });

function correction(over: Partial<AdminCorrection> = {}): AdminCorrection {
  return { id: 'c1', stallId: 's01', dishId: 'pho-bo', text: 'Giá nay 55k', category: 'price', source: 'visitor', status: 'pending', createdAt: NOW, ...over };
}
function booking(over: Partial<BookingRequest> = {}): BookingRequest {
  return { id: 'b1', date: '2026-11-26', slot: '08:30', groupSize: 4, contactName: 'Alex', contact: 'alex@example.com', dietNote: '', status: 'pending', createdAt: NOW, ...over };
}
const overview = (over: Parameters<typeof fixtureOverview>[0] = {}) => fixtureOverview({ serverNow: NOW, demoNow: NOW, ...over });

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'visibilityState');
});

test('/admin while signed out goes to the sign-in page; a wrong password shows the message', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 401, unauthorized());
  mockApi('POST /api/admin/login', 401, unauthorized('Tên đăng nhập hoặc mật khẩu chưa đúng.'));
  renderApp('/admin');
  expect(await screen.findByRole('heading', { name: 'Hội – Đăng nhập' })).toBeInTheDocument();
  expect(screen.queryByRole('table')).toBeNull();
  // Arriving signed out is not an expired session.
  expect(screen.queryByText(SIGN_IN_AGAIN)).toBeNull();
  expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('type', 'password');
  await user.type(screen.getByLabelText('Tên đăng nhập'), 'hoi');
  await user.type(screen.getByLabelText('Mật khẩu'), 'wrong-password');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Tên đăng nhập hoặc mật khẩu chưa đúng.');
  expect(lastBody('POST /api/admin/login')).toEqual({ username: 'hoi', password: 'wrong-password' });
  expect(screen.getByLabelText('Mật khẩu')).toHaveValue('');
});

test('a locked account shows the lock message', async () => {
  const user = userEvent.setup();
  mockApi('POST /api/admin/login', 423, { error: { code: 'locked', message: 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.' } });
  renderApp('/admin/login');
  await user.type(screen.getByLabelText('Tên đăng nhập'), 'hoi');
  await user.type(screen.getByLabelText('Mật khẩu'), 'test-password');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Nhập sai quá nhiều lần. Thử lại sau 15 phút.');
});

test('after sign-in the stalls table comes from the overview', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 401, unauthorized());
  mockApi('POST /api/admin/login', 200, { username: 'hoi' });
  renderApp('/admin');
  await user.type(await screen.findByLabelText('Tên đăng nhập'), 'hoi');
  await user.type(screen.getByLabelText('Mật khẩu'), 'test-password');
  const base = overview();
  mockApi('GET /api/admin/overview', 200, {
    ...base,
    stalls: base.stalls.map((s) => (s.id === 's02' ? { ...s, name: 'Bánh mì Đổi Tên', listed: false } : s)),
  });
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByRole('heading', { name: 'Hội – Tổng quan các quán' })).toBeInTheDocument();
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows).toHaveLength(8);
  expect(screen.getByRole('row', { name: /Bánh mì Đổi Tên/ })).toBeInTheDocument();
  expect(lastBody('POST /api/admin/login')).toEqual({ username: 'hoi', password: 'test-password' });
});

test('signed in, /admin/login goes to the overview', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  await act(async () => { await useAdmin.getState().refresh(); });
  renderApp('/admin/login');
  expect(await screen.findByRole('heading', { name: 'Hội – Tổng quan các quán' })).toBeInTheDocument();
});

test('a pending correction offers "Sửa và duyệt" linking to the dish editor with ?correction=', async () => {
  mockApi('GET /api/admin/overview', 200, overview({
    corrections: [correction(), correction({ id: 'c2', stallId: 's03', dishId: undefined, category: 'hours', text: 'Nghỉ thứ hai', source: 'regular' })],
  }));
  renderApp('/admin/corrections');
  const items = await screen.findAllByRole('listitem');
  expect(items).toHaveLength(2);
  const dishItem = items.find((li) => within(li).queryByText('Giá nay 55k'))!;
  expect(within(dishItem).getByText('Phở Cô Hồng · Phở bò')).toBeInTheDocument();
  expect(within(dishItem).getByRole('link', { name: 'Sửa và duyệt' })).toHaveAttribute('href', '/admin/dishes/pho-bo?correction=c1');
  const stallItem = items.find((li) => within(li).queryByText('Nghỉ thứ hai'))!;
  expect(within(stallItem).getByRole('link', { name: 'Sửa và duyệt' })).toHaveAttribute('href', '/admin/stalls/s03?correction=c2');
  expect(screen.queryByRole('button', { name: 'Duyệt' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Góp ý sửa (2)' })).toHaveAttribute('aria-current', 'page');
});

test('"Từ chối" posts rejected and shows "Đã từ chối" with "Hoàn tác"; an approved item has no "Hoàn tác"', async () => {
  const user = userEvent.setup();
  const approved = correction({ id: 'c3', status: 'approved', text: 'Giá 50k', resolvedBy: 'hoi', resolvedAt: NOW });
  mockApi('GET /api/admin/overview', 200, overview({ corrections: [correction(), approved] }));
  const rejected = correction({ status: 'rejected', resolvedBy: 'hoi', resolvedAt: NOW });
  mockApi('POST /api/admin/corrections/c1', 200, rejected);
  renderApp('/admin/corrections');
  await user.click(await screen.findByRole('button', { name: 'Từ chối' }));
  expect(lastBody('POST /api/admin/corrections/c1')).toEqual({ status: 'rejected' });
  expect(await screen.findByText('Đã từ chối')).toHaveClass('adm-outcome--no');
  expect(screen.getAllByRole('button', { name: 'Hoàn tác' })).toHaveLength(1);
  const approvedItem = screen.getByText('Giá 50k').closest('li')!;
  expect(within(approvedItem).getByText('Đã duyệt')).toBeInTheDocument();
  expect(within(approvedItem).queryByRole('button')).toBeNull();
  expect(within(approvedItem).queryByRole('link')).toBeNull();
  expect(screen.getByText('Không có mục nào đang chờ.')).toBeInTheDocument();

  mockApi('POST /api/admin/corrections/c1', 200, correction());
  await user.click(screen.getByRole('button', { name: 'Hoàn tác' }));
  expect(lastBody('POST /api/admin/corrections/c1')).toEqual({ status: 'pending' });
  expect(await screen.findByRole('link', { name: 'Sửa và duyệt' })).toBeInTheDocument();
});

test('a failed decision shows the server message and keeps the item as it was', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview({ corrections: [correction()] }));
  mockApi('POST /api/admin/corrections/c1', 409, { error: { code: 'conflict', message: 'Mục này đã được duyệt.' } });
  renderApp('/admin/corrections');
  await user.click(await screen.findByRole('button', { name: 'Từ chối' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Mục này đã được duyệt.');
  expect(screen.getByRole('button', { name: 'Từ chối' })).toBeInTheDocument();
});

test('"Xác nhận" on a tour request posts confirmed', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview({ bookings: [booking({ dietNote: 'Hai người ăn chay' })] }));
  mockApi('POST /api/admin/bookings/b1', 200, booking({ status: 'confirmed', dietNote: 'Hai người ăn chay' }));
  renderApp('/admin/bookings');
  expect(await screen.findByText('Alex · alex@example.com')).toBeInTheDocument();
  expect(screen.getByText('Ghi chú về ăn uống: Hai người ăn chay')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Đặt tour (1)' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Xác nhận' }));
  expect(lastBody('POST /api/admin/bookings/b1')).toEqual({ status: 'confirmed' });
  expect(await screen.findByText('Đã xác nhận')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Đặt tour (0)' })).toBeInTheDocument();
});

test('a session that ends while working sends the user to sign in again, with the reason', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview({ bookings: [booking()] }));
  mockApi('POST /api/admin/bookings/b1', 401, unauthorized());
  renderApp('/admin/bookings');
  await user.click(await screen.findByRole('button', { name: 'Từ chối' }));
  expect(await screen.findByRole('heading', { name: 'Hội – Đăng nhập' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(SIGN_IN_AGAIN);
});

test('the navigation has Zalo (giả lập), Công cụ and "Đăng xuất", which signs out', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/logout', 200, { ok: true });
  renderApp('/admin');
  const nav = await screen.findByRole('navigation', { name: 'Hội' });
  expect(within(nav).getByRole('link', { name: 'Zalo (giả lập)' })).toHaveAttribute('href', '/admin/zalo');
  expect(within(nav).getByRole('link', { name: 'Công cụ' })).toHaveAttribute('href', '/admin/tools');
  await user.click(within(nav).getByRole('button', { name: 'Đăng xuất' }));
  expect(await screen.findByRole('heading', { name: 'Hội – Đăng nhập' })).toBeInTheDocument();
  expect(useAdmin.getState()).toMatchObject({ status: 'out', overview: null });
  // A POST must carry a JSON body, or the server refuses it.
  expect(lastBody('POST /api/admin/logout')).toEqual({});
  expect(screen.queryByRole('alert')).toBeNull();
});

test('a sign-out the server did not take keeps the user signed in', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/logout', 500, { error: { code: 'internal', message: 'Internal error' } });
  renderApp('/admin');
  await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa làm được. Thử lại sau.');
  expect(screen.getByRole('heading', { name: 'Hội – Tổng quan các quán' })).toBeInTheDocument();
  expect(useAdmin.getState().status).toBe('in');
});

test('the overview is read again every 10 seconds while the page is visible, and not while hidden', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const fetchMock = mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/corrections');
  expect(await screen.findByText('Không có mục nào đang chờ.')).toBeInTheDocument();
  mockApi('GET /api/admin/overview', 200, overview({ corrections: [correction({ text: 'Mới gửi' })] }));
  await act(async () => { await vi.advanceTimersByTimeAsync(10_500); });
  expect(await screen.findByText('Mới gửi')).toBeInTheDocument();

  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  const reads = () => fetchMock.mock.calls.filter(([input]) => String(input) === '/api/admin/overview').length;
  const before = reads();
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  expect(reads()).toBe(before);
});

test('an overview that cannot be loaded offers to try again', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 500, { error: { code: 'internal', message: 'Internal error' } });
  renderApp('/admin');
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải được dữ liệu. Thử lại sau.');
  mockApi('GET /api/admin/overview', 200, overview());
  await user.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByRole('heading', { name: 'Hội – Tổng quan các quán' })).toBeInTheDocument();
  await waitFor(() => { expect(screen.getAllByRole('row')).toHaveLength(9); });
});

// Moved from the retired Service.test.tsx: back-office cases no other admin test covered.
test('the stalls table puts the oldest confirmation first and flags data older than 30 days', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin');
  await screen.findByRole('table');
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows[0]).toHaveTextContent('Xôi Bà Lan');
  expect(rows[0]).toHaveTextContent('Cần kiểm tra');
  expect(rows[1]).not.toHaveTextContent('Cần kiểm tra');
});

test('the stalls table has its columns in order, and the Vietnamese-only screen announces a Vietnamese back control', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin');
  const headers = (await screen.findAllByRole('columnheader')).map((h) => h.textContent);
  expect(headers).toEqual(['Số', 'Quán', 'Xác nhận lần cuối', 'Trạng thái hiện tại', 'Báo trạng thái hôm nay', 'Hiển thị', 'Sửa']);
  expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
});

test('the corrections list shows the date as well as the time, and names a regular vendor as the source', async () => {
  mockApi('GET /api/admin/overview', 200, overview({ corrections: [correction({ source: 'regular', createdAt: '2026-11-22T00:00:00.000Z' })] }));
  renderApp('/admin/corrections');
  expect(await screen.findByText(/22\/11\/2026 07:00/)).toBeInTheDocument();
  expect(screen.getByText('Khách quen')).toBeInTheDocument();
});
