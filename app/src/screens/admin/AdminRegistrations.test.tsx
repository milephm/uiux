import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import type { Registration } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

const base: Registration = {
  id: 'r1', stallName: 'Bún Ốc Cô Lan', ownerName: 'Lan', phone: '0912345678', address: 'Ngõ 12 Hàng Bạc', foodKind: 'noodles',
  hours: '6h đến 11h', allowOwnerPhotos: true, status: 'pending', createdAt: '2026-11-23T00:00:00.000Z',
};
const done: Registration = {
  ...base, id: 'r0', stallName: 'Cháo Cũ', status: 'rejected', rejectReason: 'Ngoài phường', resolvedBy: 'lan',
  resolvedAt: '2026-11-22T01:00:00.000Z', createdAt: '2026-11-22T00:00:00.000Z',
};

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('pending requests come first, the count is in the menu, and the decided ones show who decided', async () => {
  mockApi('GET /api/admin/overview', 200, fixtureOverview({ registrations: [done, base], username: 'minh' }));
  renderApp('/admin/registrations');
  const items = await screen.findAllByRole('listitem');
  expect(within(items[0]).getByText('Bún Ốc Cô Lan')).toBeInTheDocument();
  expect(within(items[1]).getByText('Cháo Cũ')).toBeInTheDocument();
  expect(within(items[1]).getByText('Lý do: Ngoài phường')).toBeInTheDocument();
  expect(within(items[1]).getByText(/lan ·/)).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'Đăng ký quán (1)' }).length).toBeGreaterThan(0);
  expect(screen.getByText('minh')).toBeInTheDocument();
});

test('"Duyệt" approves and opens the editor of the new stall', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, fixtureOverview({ registrations: [base] }));
  mockApi('POST /api/admin/registrations/r1/approve', 200, { registration: { ...base, status: 'approved', stallId: 's05' }, stallId: 's05' });
  renderApp('/admin/registrations');
  await user.click(await screen.findByRole('button', { name: 'Duyệt' }));
  expect(await screen.findByRole('heading', { level: 1, name: /Quán 5/ })).toBeInTheDocument();
});

test('"Từ chối" asks for an optional reason and sends it', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, fixtureOverview({ registrations: [base] }));
  mockApi('POST /api/admin/registrations/r1/reject', 200, { registration: { ...base, status: 'rejected', rejectReason: 'Ngoài phường', resolvedBy: 'hoi', resolvedAt: '2026-11-23T01:00:00.000Z' } });
  renderApp('/admin/registrations');
  await user.click(await screen.findByRole('button', { name: 'Từ chối' }));
  await user.type(screen.getByLabelText('Lý do từ chối (có thể để trống)'), 'Ngoài phường');
  await user.click(screen.getByRole('button', { name: 'Từ chối đăng ký' }));
  expect(lastBody('POST /api/admin/registrations/r1/reject')).toEqual({ reason: 'Ngoài phường' });
  expect(await screen.findByText('Đã từ chối')).toBeInTheDocument();
  expect(screen.getByText('Lý do: Ngoài phường')).toBeInTheDocument();
});

test('with nothing waiting the page says so', async () => {
  mockApi('GET /api/admin/overview', 200, fixtureOverview());
  renderApp('/admin/registrations');
  expect(await screen.findByText('Không có đăng ký nào đang chờ.')).toBeInTheDocument();
});

test('the tools page lists the accounts with last sign-in and lock', async () => {
  mockApi('GET /api/admin/overview', 200, fixtureOverview({
    accounts: [
      { username: 'hoi', lastSignIn: null, locked: false },
      { username: 'lan', lastSignIn: '2026-11-23T01:00:00.000Z', locked: true },
    ],
  }));
  renderApp('/admin/tools');
  expect(await screen.findByRole('heading', { name: 'Tài khoản' })).toBeInTheDocument();
  expect(screen.getByText('Chưa đăng nhập lần nào')).toBeInTheDocument();
  expect(screen.getByText(/Đăng nhập lần cuối: 08:00 23\/11\/2026/)).toBeInTheDocument();
  expect(screen.getByText(/Đang bị khoá/)).toBeInTheDocument();
});
