import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { fixtureOverview, lastBody, mockApi, renderApp, seedCatalog } from '../../test-utils';
import { resetAllStores } from '../../state/reset';
import { useSettings } from '../../state/stores';

const NOW = '2026-11-23T00:40:00.000Z'; // 07:40 in Vietnam
const CONFIRM = 'Xoá mọi trạng thái, tin nhắn, góp ý yêu cầu tour và đăng ký quán, và đưa dữ liệu quán về ban đầu. Tiếp tục?';
const overview = (over: Parameters<typeof fixtureOverview>[0] = {}) => fixtureOverview({ serverNow: NOW, demoNow: null, ...over });

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('the page explains the clock and shows that real time is in use', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/tools');
  expect(await screen.findByRole('heading', { name: 'Công cụ trình diễn' })).toBeInTheDocument();
  expect(screen.getByLabelText('Đồng hồ trình diễn (giờ Việt Nam)')).toHaveAttribute('type', 'datetime-local');
  expect(screen.getByText('Áp dụng cho mọi máy đang mở StreetBite.')).toBeInTheDocument();
  expect(screen.getByText('Đang dùng giờ thật.')).toBeInTheDocument();
});

test('the field starts at the current demo time in Vietnam time and the line shows it', async () => {
  mockApi('GET /api/admin/overview', 200, overview({ demoNow: '2026-11-23T01:00:00.000Z' }));
  renderApp('/admin/tools');
  expect(await screen.findByLabelText('Đồng hồ trình diễn (giờ Việt Nam)')).toHaveValue('2026-11-23T08:00');
  expect(screen.getByText('Đang đặt: 08:00 23/11/2026.')).toBeInTheDocument();
});

test('"Đặt giờ" sends the field as Vietnam time', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('PUT /api/admin/demo-clock', 200, { demoNow: '2026-11-23T01:00:00.000Z' });
  renderApp('/admin/tools');
  const field = await screen.findByLabelText('Đồng hồ trình diễn (giờ Việt Nam)');
  mockApi('GET /api/admin/overview', 200, overview({ demoNow: '2026-11-23T01:00:00.000Z' }));
  await user.type(field, '2026-11-23T08:00');
  await user.click(screen.getByRole('button', { name: 'Đặt giờ' }));
  expect(lastBody('PUT /api/admin/demo-clock')).toEqual({ demoNow: '2026-11-23T01:00:00.000Z' });
  expect(await screen.findByText('Đang đặt: 08:00 23/11/2026.')).toBeInTheDocument();
});

test('"Đặt giờ" with an empty field sends nothing and asks for a time', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('PUT /api/admin/demo-clock', 200, { demoNow: null });
  renderApp('/admin/tools');
  await user.click(await screen.findByRole('button', { name: 'Đặt giờ' }));
  expect(lastBody('PUT /api/admin/demo-clock')).toBeUndefined();
  expect(screen.getByRole('alert')).toHaveTextContent('Chọn ngày và giờ trước.');
});

test('"Dùng giờ thật" sends null', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview({ demoNow: '2026-11-23T01:00:00.000Z' }));
  mockApi('PUT /api/admin/demo-clock', 200, { demoNow: null });
  renderApp('/admin/tools');
  await screen.findByText('Đang đặt: 08:00 23/11/2026.');
  mockApi('GET /api/admin/overview', 200, overview());
  await user.click(screen.getByRole('button', { name: 'Dùng giờ thật' }));
  expect(lastBody('PUT /api/admin/demo-clock')).toEqual({ demoNow: null });
  expect(await screen.findByText('Đang dùng giờ thật.')).toBeInTheDocument();
  expect(screen.getByLabelText('Đồng hồ trình diễn (giờ Việt Nam)')).toHaveValue('');
});

test('a refused clock shows the server message', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('PUT /api/admin/demo-clock', 400, { error: { code: 'invalid', message: 'Giờ chưa đúng.' } });
  renderApp('/admin/tools');
  await user.type(await screen.findByLabelText('Đồng hồ trình diễn (giờ Việt Nam)'), '2026-11-23T08:00');
  await user.click(screen.getByRole('button', { name: 'Đặt giờ' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Giờ chưa đúng.');
});

test('"Đặt lại dữ liệu mẫu" asks first; cancelling sends nothing', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/reset', 200, { ok: true });
  renderApp('/admin/tools');
  await user.click(await screen.findByRole('button', { name: 'Đặt lại dữ liệu mẫu' }));
  expect(await screen.findByText(CONFIRM)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Không' }));
  expect(screen.queryByText(CONFIRM)).toBeNull();
  expect(lastBody('POST /api/admin/reset')).toBeUndefined();
});

test('confirming the reset posts the confirm word, reads the overview again and says it is done', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview({ demoNow: '2026-11-23T01:00:00.000Z' }));
  mockApi('POST /api/admin/reset', 200, { ok: true });
  renderApp('/admin/tools');
  await user.click(await screen.findByRole('button', { name: 'Đặt lại dữ liệu mẫu' }));
  mockApi('GET /api/admin/overview', 200, overview());
  await user.click(await screen.findByRole('button', { name: 'Đặt lại' }));
  expect(lastBody('POST /api/admin/reset')).toEqual({ confirm: 'RESET' });
  expect(await screen.findByText('Đã đặt lại dữ liệu mẫu.')).toBeInTheDocument();
  expect(await screen.findByText('Đang dùng giờ thật.')).toBeInTheDocument();
});

test('/sim/vendor is gone: it shows the Not-found page', () => {
  seedCatalog();
  useSettings.getState().setOnboarded(true);
  renderApp('/sim/vendor');
  expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
});
