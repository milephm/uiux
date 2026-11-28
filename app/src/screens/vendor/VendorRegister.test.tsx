import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { resetAllStores } from '../../state/reset';
import { lastBody, mockApi, renderApp } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Tên quán'), 'Bún Ốc Cô Lan');
  await user.type(screen.getByLabelText('Tên chủ quán'), 'Lan');
  await user.type(screen.getByLabelText('Số điện thoại'), '0912345678');
  await user.type(screen.getByLabelText('Địa chỉ hoặc chỗ dễ tìm'), 'Ngõ 12 Hàng Bạc');
  await user.type(screen.getByLabelText('Giờ bán thường ngày'), '6h đến 11h');
}

test('the sign-in page links to the registration page', async () => {
  mockApi('GET /api/vendor/me', 401, { error: { code: 'unauthorized', message: 'x' } });
  renderApp('/vendor');
  expect(await screen.findByRole('link', { name: 'Đăng ký' })).toHaveAttribute('href', '/vendor/register');
});

test('a filled form is sent, and the next step is shown', async () => {
  const user = userEvent.setup();
  mockApi('POST /api/registrations', 201, { id: 'r1' });
  renderApp('/vendor/register');
  await fill(user);
  await user.selectOptions(screen.getByLabelText('Quán bán món gì?'), 'banh_mi');
  await user.click(screen.getByLabelText('Đồng ý cho StreetBite hiển thị quán'));
  await user.click(screen.getByLabelText('Cho phép chụp ảnh chủ quán'));
  await user.click(screen.getByRole('button', { name: 'Gửi đăng ký' }));
  expect(lastBody('POST /api/registrations')).toEqual({
    stallName: 'Bún Ốc Cô Lan', ownerName: 'Lan', phone: '0912345678', address: 'Ngõ 12 Hàng Bạc', foodKind: 'banh_mi',
    hours: '6h đến 11h', consentListing: true, allowOwnerPhotos: true,
  });
  expect(await screen.findByRole('status')).toHaveTextContent('Hội sẽ gọi lại trong vài ngày để xác nhận');
  expect(screen.getByRole('link', { name: 'Về trang chủ quán' })).toHaveAttribute('href', '/vendor');
});

test('field errors from the server are linked to their fields', async () => {
  const user = userEvent.setup();
  mockApi('POST /api/registrations', 400, {
    error: { code: 'invalid', message: 'Nhập tên quán.', fields: { stallName: 'Nhập tên quán.', consentListing: 'Cần đồng ý cho StreetBite hiển thị quán thì mới đăng ký được.' } },
  });
  renderApp('/vendor/register');
  await user.click(screen.getByRole('button', { name: 'Gửi đăng ký' }));
  const name = await screen.findByLabelText('Tên quán');
  expect(name).toHaveAttribute('aria-invalid', 'true');
  expect(name).toHaveAccessibleDescription('Nhập tên quán.');
  expect(screen.getByLabelText('Đồng ý cho StreetBite hiển thị quán')).toHaveAccessibleDescription(/Cần đồng ý/);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('a failure that is not about a field shows an alert and keeps the form', async () => {
  const user = userEvent.setup();
  mockApi('POST /api/registrations', 429, { error: { code: 'rate_limited', message: 'Đã gửi nhiều lần quá. Thử lại sau một giờ.' } });
  renderApp('/vendor/register');
  await fill(user);
  await user.click(screen.getByRole('button', { name: 'Gửi đăng ký' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Đã gửi nhiều lần quá');
  expect(screen.getByLabelText('Tên quán')).toHaveValue('Bún Ốc Cô Lan');
});
