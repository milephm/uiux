import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import type { AdminAccount } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

const NOW = '2026-11-23T00:40:00.000Z';
const ACCOUNTS: AdminAccount[] = [
  { username: 'hoi', lastSignIn: NOW, locked: false, role: 'manager' },
  { username: 'lan', lastSignIn: null, locked: true, role: 'staff' },
];
const asManager = () => fixtureOverview({ serverNow: NOW, accounts: ACCOUNTS });
const asStaff = () => fixtureOverview({ serverNow: NOW, username: 'lan', role: 'staff', accounts: ACCOUNTS });
const rowOf = (name: RegExp) => screen.getAllByRole('listitem').find((li) => name.test(li.textContent ?? ''))!;

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('every account shows its role; a manager can act on the others, never on their own account', async () => {
  mockApi('GET /api/admin/overview', 200, asManager());
  renderApp('/admin/tools');
  await screen.findByRole('heading', { name: 'Tài khoản' });
  const hoi = rowOf(/^hoi \(bạn\)/);
  expect(within(hoi).getByText('Quản lý')).toBeInTheDocument();
  expect(within(hoi).queryByRole('button', { name: /Đặt mật khẩu mới/ })).toBeNull();
  const lan = rowOf(/^lan/);
  expect(within(lan).getByText('Nhân viên')).toBeInTheDocument();
  expect(within(lan).getByText(/Đang bị khoá 15 phút/)).toBeInTheDocument();
  for (const name of [/Đặt mật khẩu mới/, /Mở khoá/, /Đổi thành quản lý/, /Xoá/]) expect(within(lan).getByRole('button', { name })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Đặt lại dữ liệu mẫu' })).toBeEnabled();
  expect(screen.getByRole('form', { name: 'Thêm tài khoản' })).toBeInTheDocument();
});

test('staff see the accounts but cannot manage them or reset the demo data', async () => {
  mockApi('GET /api/admin/overview', 200, asStaff());
  renderApp('/admin/tools');
  await screen.findByRole('heading', { name: 'Tài khoản' });
  expect(within(rowOf(/^hoi/)).queryAllByRole('button')).toEqual([]);
  expect(screen.queryByRole('form', { name: 'Thêm tài khoản' })).toBeNull();
  expect(screen.getByText('Quên mật khẩu? Nhờ một tài khoản quản lý đặt mật khẩu mới.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Đặt lại dữ liệu mẫu' })).toBeDisabled();
  expect(screen.getByText('Chỉ tài khoản quản lý đặt lại được.')).toBeInTheDocument();
});

test('a new password for someone else is shown once, with what to do with it', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, asManager());
  mockApi('POST /api/admin/accounts/lan/password', 200, { username: 'lan', password: 'abcd-efghj-kmnpq' });
  renderApp('/admin/tools');
  await screen.findByRole('heading', { name: 'Tài khoản' });
  await user.click(within(rowOf(/^lan/)).getByRole('button', { name: /Đặt mật khẩu mới/ }));
  expect(await screen.findByText('abcd-efghj-kmnpq')).toBeInTheDocument();
  expect(screen.getByText(/Trang sẽ không hiện lại mật khẩu này/)).toBeInTheDocument();
});

test('adding an account checks the name first and sends the role', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, asManager());
  mockApi('POST /api/admin/accounts', 201, { username: 'mai', role: 'staff', password: 'abcd-efghj-kmnpq' });
  renderApp('/admin/tools');
  const form = await screen.findByRole('form', { name: 'Thêm tài khoản' });
  await user.type(within(form).getByLabelText('Tên đăng nhập'), '2mai');
  expect(within(form).getByText(/^Tên đăng nhập 2–32 ký tự/)).toBeInTheDocument();
  expect(within(form).getByRole('button', { name: /Thêm và tạo mật khẩu/ })).toBeDisabled();
  await user.clear(within(form).getByLabelText('Tên đăng nhập'));
  await user.type(within(form).getByLabelText('Tên đăng nhập'), 'mai');
  await user.click(within(form).getByRole('button', { name: /Thêm và tạo mật khẩu/ }));
  expect(await screen.findByText('Đã thêm mai (nhân viên).')).toBeInTheDocument();
  expect(lastBody('POST /api/admin/accounts')).toEqual({ username: 'mai', role: 'staff' });
});

test('changing my own password: checked here first, then sent with the current one', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, asStaff());
  mockApi('POST /api/admin/account/password', 200, { ok: true });
  renderApp('/admin/tools');
  const form = await screen.findByRole('form', { name: 'Mật khẩu của tôi' });
  await user.type(within(form).getByLabelText('Mật khẩu hiện tại'), 'old-password-1');
  await user.type(within(form).getByLabelText('Mật khẩu mới'), 'short');
  expect(within(form).getByText('Mật khẩu cần ít nhất 10 ký tự.')).toBeInTheDocument();
  await user.clear(within(form).getByLabelText('Mật khẩu mới'));
  await user.type(within(form).getByLabelText('Mật khẩu mới'), 'rau-muong-xao-toi');
  await user.type(within(form).getByLabelText('Nhập lại mật khẩu mới'), 'rau-muong-xao');
  await user.click(within(form).getByRole('button', { name: 'Đổi mật khẩu' }));
  expect(within(form).getByRole('alert')).toHaveTextContent('Hai lần nhập mật khẩu mới chưa giống nhau.');
  await user.type(within(form).getByLabelText('Nhập lại mật khẩu mới'), '-toi');
  await user.click(within(form).getByRole('button', { name: 'Đổi mật khẩu' }));
  expect(await within(form).findByRole('status')).toHaveTextContent(/^Đã đổi mật khẩu\./);
  expect(lastBody('POST /api/admin/account/password')).toEqual({ current: 'old-password-1', next: 'rau-muong-xao-toi' });
});

test('the log lists changes by day, newest first, and can show one person only', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, asManager());
  mockApi('GET /api/admin/audit', 200, { entries: [
    { id: 'a2', at: '2026-11-23T01:00:00.000Z', username: 'lan', action: 'dish.save', target: 'pho-bo', detail: null },
    { id: 'a1', at: '2026-11-22T01:00:00.000Z', username: 'hoi', action: 'account.create', target: 'lan', detail: 'staff' },
  ] });
  renderApp('/admin/log');
  expect(await screen.findByText(/· lan · Sửa món · pho-bo/)).toBeInTheDocument();
  expect(screen.getByText(/· hoi · Thêm tài khoản · lan/)).toBeInTheDocument();
  const [first, second] = screen.getAllByRole('heading', { level: 2 });
  expect(first?.textContent).toMatch(/23/);
  expect(second?.textContent).toMatch(/22/);
  await user.selectOptions(screen.getByLabelText('Người làm'), 'hoi');
  expect(screen.queryByText(/· lan · Sửa món/)).toBeNull();
  expect(screen.getByText(/· hoi · Thêm tài khoản/)).toBeInTheDocument();
});

test('a staff account sees the tour but cannot save it', async () => {
  mockApi('GET /api/admin/overview', 200, asStaff());
  renderApp('/admin/tour');
  expect(await screen.findByText(/Chỉ tài khoản quản lý lưu được thay đổi của tour/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lưu tour' })).toBeDisabled();
});
