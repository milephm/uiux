import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { useService, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T00:40:00Z' });
});

test('S5: one key sets the status and shows the reply', async () => {
  renderApp('/sim/vendor');
  await userEvent.selectOptions(screen.getByLabelText('Quán'), 's02');
  await userEvent.click(screen.getByRole('button', { name: '2' }));
  expect(screen.getByText('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.')).toBeInTheDocument();
  expect(screen.getByText('Hết hàng · cập nhật 07:40')).toBeInTheDocument();
});

test('S7: a wrong message is fixed by the next one; free text works', async () => {
  renderApp('/sim/vendor');
  await userEvent.click(screen.getByRole('button', { name: '3' }));
  await userEvent.type(screen.getByLabelText('Tin nhắn'), 'mở hàng{Enter}');
  expect(screen.getByText('Đang mở · cập nhật 07:40')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Tin nhắn'), 'alo{Enter}');
  expect(screen.getByText('Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ.')).toBeInTheDocument();
});

test('S10: overview flags stale data; corrections and bookings are decided', async () => {
  const s = useService.getState();
  s.receiveMessage('s01', 'Sửa: phở bò 50k', new Date('2026-11-23T00:00:00Z'));
  const b = s.submitBooking({ date: '2026-11-28', slot: '08:30', groupSize: 6, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' }, new Date('2026-11-23T00:00:00Z'));
  renderApp('/admin');
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows[0]).toHaveTextContent('Xôi Bà Lan');
  expect(rows[0]).toHaveTextContent('Cần kiểm tra');
  expect(rows[1]).not.toHaveTextContent('Cần kiểm tra');
  expect(screen.getByRole('link', { name: 'Góp ý sửa (1)' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Góp ý sửa (1)' }));
  await userEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
  expect(useService.getState().corrections[0].status).toBe('approved');
  await userEvent.click(screen.getByRole('link', { name: 'Đặt tour (1)' }));
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
  expect(useService.getState().bookings.find((x) => x.id === b.id)!.status).toBe('confirmed');
});

test('decided items show the outcome without buttons; empty list text', async () => {
  const s = useService.getState();
  s.receiveMessage('s01', 'Sửa: phở bò 50k', new Date('2026-11-23T00:00:00Z'));
  s.resolveCorrection(useService.getState().corrections[0].id, 'rejected');
  renderApp('/admin/corrections');
  expect(screen.getByText('Không có mục nào đang chờ.')).toBeInTheDocument();
  expect(screen.getByText('Đã từ chối')).toHaveClass('adm-outcome--no');
  expect(screen.getByText('Khách quen')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Duyệt' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Góp ý sửa (0)' })).toHaveAttribute('aria-current', 'page');
});

test('free text input ignores blank messages and clears after sending', async () => {
  renderApp('/sim/vendor');
  await userEvent.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(useService.getState().updates).toEqual([]);
  await userEvent.type(screen.getByLabelText('Tin nhắn'), '1');
  await userEvent.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(screen.getByLabelText('Tin nhắn')).toHaveValue('');
  expect(useService.getState().updates).toHaveLength(1);
});

test('F13: A1 shows the data-confirmation column third, and Vietnamese-only screens announce a Vietnamese back control', () => {
  renderApp('/admin');
  const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
  expect(headers).toEqual(['Số', 'Quán', 'Xác nhận lần cuối', 'Trạng thái hiện tại', 'Báo trạng thái hôm nay']);
  expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
});

test('C10: quick-key captions are announced and the thread is a labelled log', async () => {
  renderApp('/sim/vendor');
  for (const [key, caption] of [['1', 'Mở hàng'], ['2', 'Hết hàng'], ['3', 'Nghỉ']] as const) {
    const button = screen.getByRole('button', { name: key });
    expect(button).toHaveAccessibleDescription(caption);
  }
  const log = screen.getByRole('log', { name: 'Tin nhắn trao đổi' });
  expect(log).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '1' }));
  expect(log).toHaveTextContent('Đã ghi: MỞ HÀNG');
});

test('C10: the admin sub-navigation is labelled', () => {
  renderApp('/admin/corrections');
  expect(screen.getByRole('navigation', { name: 'Hội' })).toBeInTheDocument();
});

test('C10: the corrections list shows the date as well as the time', () => {
  useService.getState().receiveMessage('s01', 'Sửa: phở bò 50k', new Date('2026-11-22T00:00:00Z'));
  renderApp('/admin/corrections');
  expect(screen.getByText(/22\/11\/2026 07:00/)).toBeInTheDocument();
});
