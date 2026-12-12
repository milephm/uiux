import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { DEFAULT_TOUR } from '../../domain/tour';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('the form starts from the tour the server holds', async () => {
  mockApi('GET /api/admin/overview', 200, fixtureOverview());
  renderApp('/admin/tour');
  expect(await screen.findByRole('heading', { name: 'Sửa tour đi bộ' })).toBeInTheDocument();
  expect(screen.getByLabelText('Giờ bắt đầu')).toHaveValue('08:30');
  expect(screen.getByLabelText('Ít nhất (người)')).toHaveValue('1');
  expect(screen.getByLabelText('Số chỗ mỗi ngày (mọi nhóm cộng lại)')).toHaveValue('8');
  expect(screen.getByLabelText('Tính giá')).toHaveValue('person');
});

test('a saved change goes to the server as one tour, with a stop added', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, fixtureOverview());
  mockApi('PUT /api/admin/tour', 200, DEFAULT_TOUR);
  renderApp('/admin/tour');
  const start = await screen.findByLabelText('Giờ bắt đầu');
  await user.clear(start);
  await user.type(start, '09:00');
  await user.clear(screen.getByLabelText('Số chỗ mỗi ngày (mọi nhóm cộng lại)'));
  await user.type(screen.getByLabelText('Số chỗ mỗi ngày (mọi nhóm cộng lại)'), '16');
  await user.selectOptions(screen.getByLabelText('Tính giá'), 'group');
  await user.click(screen.getByRole('button', { name: 'Thêm quán' }));
  await user.type(screen.getByLabelText('Ghi chú (tiếng Việt)'), 'Phở bò');
  await user.click(screen.getByRole('button', { name: 'Lưu tour' }));
  expect(await screen.findByText('Đã lưu. Khách sẽ thấy tour mới.')).toBeInTheDocument();
  const sent = (lastBody('PUT /api/admin/tour') as { tour: typeof DEFAULT_TOUR }).tour;
  expect(sent).toMatchObject({ startTime: '09:00', seatsPerDay: 16, pricePer: 'group', minGroup: 1, maxGroup: 8 });
  expect(sent.stops).toEqual([{ stallId: 's01', note: { vi: 'Phở bò', en: '' } }]);
});

test('a form that cannot be saved says why and sends nothing', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, fixtureOverview());
  renderApp('/admin/tour');
  const min = await screen.findByLabelText('Ít nhất (người)');
  await user.clear(min);
  await user.type(min, '9');
  await user.click(screen.getByRole('button', { name: 'Lưu tour' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Số người: tối thiểu từ 1 và không lớn hơn tối đa.');
  expect(lastBody('PUT /api/admin/tour')).toBeUndefined();
});
