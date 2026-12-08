import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import type { AdminCorrection } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

vi.mock('../../ui/StallMap');

const NOW = '2026-11-23T17:30:00.000Z'; // 00:30 on 2026-11-24 in Vietnam
const CONFLICT = 'Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp.';
const overview = (over: Parameters<typeof fixtureOverview>[0] = {}) => fixtureOverview({ serverNow: NOW, demoNow: NOW, ...over });
const correction: AdminCorrection = {
  id: 'c1', stallId: 's01', dishId: 'pho-bo', text: 'Giá nay 55k', category: 'price', source: 'regular', status: 'pending', createdAt: '2026-11-22T03:00:00.000Z',
};

type Body = { dish: Record<string, unknown> & { price: Record<string, unknown> }; stall: Record<string, unknown>; expectedUpdatedAt: string; resolvesCorrectionId?: string };
const bodyOf = (route: string) => lastBody(route) as Body;
type User = ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

/** Signs in (the overview answers) and mocks the save of dish `pho-bo`. */
function dishSetup(over: Parameters<typeof fixtureOverview>[0] = {}) {
  const o = overview(over);
  mockApi('GET /api/admin/overview', 200, o);
  mockApi('PUT /api/admin/dishes/pho-bo', 200, { dish: { ...o.dishes[0], updatedAt: '2026-11-24T00:00:00.000Z' } });
  return o;
}

async function setPrice(user: User, min: string, max: string) {
  const from = await screen.findByLabelText('Giá từ (nghìn đồng)');
  await user.clear(from);
  await user.type(from, min);
  await user.clear(screen.getByLabelText('Giá đến (nghìn đồng)'));
  await user.type(screen.getByLabelText('Giá đến (nghìn đồng)'), max);
}

test('the dish editor is filled from the overview; changing the price and saving sends the whole dish with expectedUpdatedAt', async () => {
  const user = userEvent.setup();
  const o = dishSetup();
  renderApp('/admin/dishes/pho-bo');
  expect(await screen.findByLabelText('Tên món (VI)')).toHaveValue('Phở bò');
  await setPrice(user, '55', '55');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  const body = bodyOf('PUT /api/admin/dishes/pho-bo');
  expect(body.dish.price).toMatchObject({ min: 55, max: 55 });
  expect(body.expectedUpdatedAt).toBe(o.dishes[0].updatedAt);
  expect(body.dish).not.toHaveProperty('updatedAt');
  expect(body.dish).toMatchObject({ id: 'pho-bo', stallId: 's01', nameVi: 'Phở bò' });
});

test('saving a dish keeps its price date precision unchanged', async () => {
  const user = userEvent.setup();
  const base = overview();
  const dishes = base.dishes.map((d) => (d.id === 'pho-bo' ? { ...d, price: { ...d.price, datePrecision: 'month' as const } } : d));
  dishSetup({ dishes });
  renderApp('/admin/dishes/pho-bo');
  await setPrice(user, '55', '55');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').dish.price).toMatchObject({ min: 55, max: 55, datePrecision: 'month' });
});

test('opened from a correction it shows the correction text and sends resolvesCorrectionId, then returns to the list', async () => {
  const user = userEvent.setup();
  dishSetup({ corrections: [correction] });
  renderApp('/admin/dishes/pho-bo?correction=c1');
  const box = await screen.findByRole('region', { name: 'Góp ý đang xử lý' });
  expect(box).toHaveTextContent('Giá nay 55k');
  expect(box).toHaveTextContent('Khách quen');
  expect(box).toHaveTextContent(/22/);
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByRole('heading', { name: 'Góp ý sửa thông tin' })).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').resolvesCorrectionId).toBe('c1');
});

test('a price "đến" below "từ" shows the error under the field and sends nothing', async () => {
  const user = userEvent.setup();
  const fetchMock = mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/dishes/pho-bo');
  await setPrice(user, '60', '50');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  const to = screen.getByLabelText('Giá đến (nghìn đồng)');
  const message = await screen.findByText('Giá cao nhất phải không nhỏ hơn giá thấp nhất.');
  expect(to).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
  expect(to).toHaveAttribute('aria-invalid', 'true');
  expect(lastBody('PUT /api/admin/dishes/pho-bo')).toBeUndefined();
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
});

test('a server "invalid" answer shows its message under the field', async () => {
  const user = userEvent.setup();
  dishSetup();
  mockApi('PUT /api/admin/dishes/pho-bo', 400, { error: { code: 'invalid', message: 'Tên món chưa đúng.', fields: { nameVi: 'Tên món chưa đúng.' } } });
  renderApp('/admin/dishes/pho-bo');
  await user.click(await screen.findByRole('button', { name: 'Lưu' }));
  const message = await screen.findByText('Tên món chưa đúng.');
  expect(screen.getByLabelText('Tên món (VI)')).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
});

test('a 409 shows "Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp." and a "Tải lại" button', async () => {
  const user = userEvent.setup();
  dishSetup();
  mockApi('PUT /api/admin/dishes/pho-bo', 409, { error: { code: 'conflict', message: CONFLICT } });
  renderApp('/admin/dishes/pho-bo');
  await setPrice(user, '58', '58');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(CONFLICT);
  // Reloading brings the server's current dish back into the form.
  const fresh = overview();
  mockApi('GET /api/admin/overview', 200, {
    ...fresh,
    dishes: fresh.dishes.map((d) => (d.id === 'pho-bo' ? { ...d, price: { ...d.price, min: 47, max: 52 }, updatedAt: '2026-11-24T01:00:00.000Z' } : d)),
  });
  await user.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(await screen.findByDisplayValue('47')).toBeInTheDocument();
  expect(screen.queryByText(CONFLICT)).toBeNull();
});

test('"Xác nhận hôm nay" sets the confirmation date to the Vietnam date of the service clock', async () => {
  const user = userEvent.setup();
  const o = overview();
  mockApi('GET /api/admin/overview', 200, o);
  mockApi('PUT /api/admin/stalls/s01', 200, { stall: { ...o.stalls[0], updatedAt: '2026-11-24T00:00:00.000Z' } });
  renderApp('/admin/stalls/s01');
  const date = await screen.findByLabelText('Ngày xác nhận');
  expect(date).not.toHaveValue('2026-11-24');
  await user.click(screen.getByRole('button', { name: 'Xác nhận hôm nay' }));
  expect(date).toHaveValue('2026-11-24');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  const stall = bodyOf('PUT /api/admin/stalls/s01').stall;
  expect(stall).toMatchObject({ id: 's01', dataConfirmedOn: '2026-11-24', geo: o.stalls[0].geo });
  expect(stall).not.toHaveProperty('pos');
  expect(stall).not.toHaveProperty('hasPin');
  expect(stall).not.toHaveProperty('updatedAt');
});

test('the stall editor has a map above the lat/lng fields; tapping it fills them, and typing moves the mark', async () => {
  const user = userEvent.setup();
  const o = overview();
  mockApi('GET /api/admin/overview', 200, o);
  mockApi('PUT /api/admin/stalls/s01', 200, { stall: { ...o.stalls[0], updatedAt: '2026-11-24T00:00:00.000Z' } });
  renderApp('/admin/stalls/s01');
  const lat = await screen.findByLabelText('Vĩ độ');
  const map = await screen.findByTestId('map');
  expect(map.compareDocumentPosition(lat) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(map).getByText(`picked: ${String(o.stalls[0].geo.lat)}, ${String(o.stalls[0].geo.lng)}`)).toBeInTheDocument();
  await user.click(within(map).getByRole('button', { name: 'Chạm vào bản đồ để đặt vị trí quán' }));
  expect(lat).toHaveValue('21.0333');
  expect(screen.getByLabelText('Kinh độ')).toHaveValue('105.8512');
  await user.clear(lat);
  await user.type(lat, '21.034');
  expect(within(map).getByText('picked: 21.034, 105.8512')).toBeInTheDocument();
  await user.clear(lat);
  expect(within(map).getByText('picked: none')).toBeInTheDocument();
  await user.type(lat, '21.0333');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/stalls/s01').stall).toMatchObject({ geo: { lat: 21.0333, lng: 105.8512 } });
});

test('the stall editor lists its dishes with "Sửa" and "Thêm món"', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/stalls/s01');
  expect(await screen.findByRole('link', { name: 'Sửa Phở bò' })).toHaveAttribute('href', '/admin/dishes/pho-bo');
  expect(screen.getByRole('link', { name: 'Thêm món' })).toHaveAttribute('href', '/admin/dishes/new?stall=s01');
});

test('"Tạo mã PIN mới" asks first, then shows the PIN and the vendor link once', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/stalls/s05/pin', 200, { pin: '482913' });
  renderApp('/admin/stalls/s05');
  await user.click(await screen.findByRole('button', { name: 'Tạo mã PIN mới' }));
  const dialog = screen.getByRole('dialog', { name: 'Mã cũ sẽ hết hiệu lực. Tạo mã mới?' });
  expect(lastBody('POST /api/admin/stalls/s05/pin')).toBeUndefined();
  await user.click(within(dialog).getByRole('button', { name: 'Tạo mã mới' }));
  expect(await screen.findByText('482913')).toBeInTheDocument();
  expect(screen.getByText('http://localhost:3000/vendor?stall=5')).toBeInTheDocument();
  expect(screen.getByText('Hãy ghi lại ngay. Mã này sẽ không hiện lại.')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('"Thêm quán" creates a stall with the defaults: listed off, photos off', async () => {
  // No delay between keystrokes (as in Tour.test.tsx): the default timer per keystroke made this slow enough to time out in a loaded full run.
  const user = userEvent.setup({ delay: null });
  const o = overview();
  mockApi('GET /api/admin/overview', 200, o);
  const created = { ...o.stalls[0], id: 's20', number: 20, name: 'Bún ốc Cô Ba', updatedAt: NOW, hasPin: false };
  mockApi('POST /api/admin/stalls', 201, { stall: created });
  renderApp('/admin/stalls');
  await user.click(await screen.findByRole('link', { name: 'Thêm quán' }));
  await user.type(await screen.findByLabelText('Số quán'), '20');
  await user.type(screen.getByLabelText('Tên quán'), 'Bún ốc Cô Ba');
  await user.type(screen.getByLabelText('Loại món (EN)'), 'Snail noodles');
  await user.type(screen.getByLabelText('Loại món (VI)'), 'Bún ốc');
  await user.type(screen.getByLabelText('Mốc tìm quán (EN)'), 'By the gate');
  await user.type(screen.getByLabelText('Mốc tìm quán (VI)'), 'Cạnh cổng');
  await user.type(screen.getByLabelText('Vĩ độ'), '21.0335');
  await user.type(screen.getByLabelText('Kinh độ'), '105.8497');
  await user.type(screen.getByLabelText('Giờ mở'), '06:00');
  await user.type(screen.getByLabelText('Thường hết lúc'), '11:00');
  mockApi('GET /api/admin/overview', 200, { ...o, stalls: [...o.stalls, created] }); // what the server answers once the stall exists
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  // The new stall's own editor opens.
  expect(await screen.findByRole('heading', { name: 'Quán 20 – Bún ốc Cô Ba' })).toBeInTheDocument();
  expect(screen.getByText('Đã lưu.')).toBeInTheDocument();
  const stall = bodyOf('POST /api/admin/stalls').stall;
  expect(stall).toMatchObject({ number: 20, name: 'Bún ốc Cô Ba', listed: false, allowOwnerPhotos: false, cashOnly: false, geo: { lat: 21.0335, lng: 105.8497 } });
  expect(stall).not.toHaveProperty('pos');
  expect(stall.pattern).toMatchObject({ opens: '06:00', usuallyEndsBy: '11:00' });
});

test('an empty new stall shows the errors under the fields and sends nothing', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/stalls/new');
  await user.click(await screen.findByRole('button', { name: 'Lưu' }));
  expect(screen.getByLabelText('Tên quán')).toHaveAccessibleDescription('Không được để trống.');
  expect(lastBody('POST /api/admin/stalls')).toBeUndefined();
});

test('"Thêm món" opens an empty dish form that posts the stall id', async () => {
  // No delay between keystrokes (as in Tour.test.tsx): the default timer per keystroke made this slow enough to time out in a loaded full run.
  const user = userEvent.setup({ delay: null });
  const o = overview();
  mockApi('GET /api/admin/overview', 200, o);
  mockApi('POST /api/admin/dishes', 201, { dish: { ...o.dishes[0], id: 'mi-quang', updatedAt: NOW } });
  renderApp('/admin/dishes/new?stall=s01');
  await user.type(await screen.findByLabelText('Tên món (VI)'), 'Mì quảng');
  await user.type(screen.getByLabelText('Mô tả (EN)'), 'Turmeric noodles');
  await user.type(screen.getByLabelText('Mô tả (VI)'), 'Mì nghệ');
  await setPrice(user, '40', '50');
  await user.click(screen.getByRole('button', { name: 'Thêm Nguyên liệu' }));
  await user.type(screen.getByLabelText('Nguyên liệu 1 (VI)'), 'mì');
  await user.type(screen.getByLabelText('Nguyên liệu 1 (EN)'), 'noodles');
  await user.click(screen.getByRole('button', { name: 'Thêm Tuỳ chọn khi gọi' }));
  await user.type(screen.getByLabelText('Tuỳ chọn khi gọi 1 (VI)'), 'ít cay');
  await user.type(screen.getByLabelText('Tuỳ chọn khi gọi 1 (EN)'), 'less chili');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  // Back on the stall's editor.
  expect(await screen.findByRole('heading', { name: 'Quán 1 – Phở Cô Hồng' })).toBeInTheDocument();
  expect(screen.getByText('Đã lưu.')).toBeInTheDocument();
  const dish = bodyOf('POST /api/admin/dishes').dish;
  expect(dish).toMatchObject({ stallId: 's01', nameVi: 'Mì quảng', listed: false, availability: 'daily', ingredients: [{ vi: 'mì', en: 'noodles' }] });
  expect(dish.options).toMatchObject([{ vi: 'ít cay', en: 'less chili' }]);
  expect(dish).not.toHaveProperty('vendorConfirmedOn');
});

test('ticking "Có chứa: lạc (đậu phộng)" adds peanut to contains', async () => {
  // No delay between keystrokes (as in Tour.test.tsx): the default timer per keystroke made this slow enough to time out in a loaded full run.
  const user = userEvent.setup({ delay: null });
  dishSetup();
  renderApp('/admin/dishes/pho-bo');
  const group = await screen.findByRole('group', { name: 'Có chứa' });
  expect(within(group).getAllByRole('checkbox')).toHaveLength(13);
  await user.click(within(group).getByRole('checkbox', { name: 'lạc (đậu phộng)' }));
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  await screen.findByText('Đã lưu.');
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').dish.contains).toEqual(['meat', 'bone_broth', 'fish_sauce', 'peanut']);
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').dish.mayContain).toEqual([]);
});

test('the stalls list opens each editor, says which stall is hidden from visitors, and has "Thêm quán"', async () => {
  const base = overview();
  mockApi('GET /api/admin/overview', 200, { ...base, stalls: base.stalls.map((s) => (s.id === 's02' ? { ...s, listed: false } : s)) });
  renderApp('/admin/stalls');
  const hidden = await screen.findByRole('link', { name: /Bánh mì Anh Phúc/ });
  expect(hidden).toHaveAttribute('href', '/admin/stalls/s02');
  expect(hidden).toHaveTextContent('đang ẩn với khách');
  expect(screen.getByRole('link', { name: /Phở Cô Hồng/ })).not.toHaveTextContent('đang ẩn với khách');
  expect(screen.getByRole('link', { name: 'Thêm quán' })).toHaveAttribute('href', '/admin/stalls/new');
});

// --- photos in the editors ---

/** Signs in and mocks the save of stall `s01` (which has a fixture photo) or `s03` (which has none). */
function stallPhotoSetup(id: 's01' | 's03') {
  const o = overview();
  const stall = o.stalls.find((s) => s.id === id)!;
  mockApi('GET /api/admin/overview', 200, o);
  mockApi(`PUT /api/admin/stalls/${id}`, 200, { stall: { ...stall, updatedAt: '2026-11-24T00:00:00.000Z' } });
  return stall;
}
const savedStall = (id: string) => bodyOf(`PUT /api/admin/stalls/${id}`).stall as { photo?: Record<string, unknown> };

test('saving a stall without touching the photo group keeps its photo', async () => {
  const user = userEvent.setup();
  const stall = stallPhotoSetup('s01');
  renderApp('/admin/stalls/s01');
  expect(await screen.findByLabelText('Địa chỉ ảnh')).toHaveValue('/photos/s01-large.webp');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(savedStall('s01').photo).toEqual(stall.photo);
});

test('typing a photo address and a source saves them with today\'s date', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s03');
  renderApp('/admin/stalls/s03');
  const group = within(await screen.findByRole('group', { name: 'Ảnh' }));
  expect(group.getByLabelText('Địa chỉ ảnh')).toHaveValue('');
  await user.type(group.getByLabelText('Địa chỉ ảnh'), 'https://example.com/xoi.jpg');
  await user.type(group.getByLabelText('Nguồn'), 'trang của quán');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(savedStall('s03').photo).toEqual({ src: 'https://example.com/xoi.jpg', source: 'trang của quán', fetchedOn: '2026-11-24' });
});

test('emptying the address removes the photo', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s01');
  renderApp('/admin/stalls/s01');
  await user.clear(await screen.findByLabelText('Địa chỉ ảnh'));
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect('photo' in savedStall('s01')).toBe(false);
});

test('changing the address drops the old thumbnail and width, which belonged to the old picture', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s01');
  renderApp('/admin/stalls/s01');
  const address = await screen.findByLabelText('Địa chỉ ảnh');
  await user.clear(address);
  await user.type(address, 'https://example.com/new.jpg');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(savedStall('s01').photo).toEqual({ src: 'https://example.com/new.jpg', source: 'test image', fetchedOn: '2026-11-24' });
});

test('an address that is not a picture address is refused next to its field and nothing is sent', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s03');
  renderApp('/admin/stalls/s03');
  const address = await screen.findByLabelText('Địa chỉ ảnh');
  await user.type(address, 'http://example.com/a.jpg');
  await user.type(screen.getByLabelText('Nguồn'), 'x');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(address).toHaveAttribute('aria-invalid', 'true');
  expect(address).toHaveAccessibleDescription(/https:\/\/ hoặc \/photos\//);
  expect(lastBody('PUT /api/admin/stalls/s03')).toBeUndefined();
});

test('a photo with no source is refused next to "Nguồn"', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s03');
  renderApp('/admin/stalls/s03');
  await user.type(await screen.findByLabelText('Địa chỉ ảnh'), 'https://example.com/a.jpg');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(screen.getByLabelText('Nguồn')).toHaveAttribute('aria-invalid', 'true');
  expect(lastBody('PUT /api/admin/stalls/s03')).toBeUndefined();
});

test('a stall can be marked as showing a logo; the dish editor has no such box', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s01');
  const stallPage = renderApp('/admin/stalls/s01');
  await user.click(await screen.findByRole('checkbox', { name: 'Đây là logo' }));
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(savedStall('s01').photo).toMatchObject({ kind: 'logo', src: '/photos/s01-large.webp', thumb: '/photos/s01-thumb.webp' });
  stallPage.unmount();
  dishSetup();
  renderApp('/admin/dishes/pho-bo');
  expect(await screen.findByLabelText('Địa chỉ ảnh')).toHaveValue('/photos/pho-bo-large.webp');
  expect(screen.queryByRole('checkbox', { name: 'Đây là logo' })).toBeNull();
});

test('saving a dish keeps its photo, and the group shows a preview of it', async () => {
  const user = userEvent.setup();
  const o = dishSetup();
  renderApp('/admin/dishes/pho-bo');
  const group = within(await screen.findByRole('group', { name: 'Ảnh' }));
  expect(group.getByRole('img', { name: 'Xem trước ảnh' })).toHaveAttribute('src', '/photos/pho-bo-thumb.webp');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').dish.photo).toEqual(o.dishes[0].photo);
});

test('a server refusal of the photo address shows under the address', async () => {
  const user = userEvent.setup();
  const o = overview();
  mockApi('GET /api/admin/overview', 200, o);
  mockApi('PUT /api/admin/stalls/s01', 400, { error: { code: 'invalid', message: 'x', fields: { 'photo.src': 'Địa chỉ ảnh không dùng được.' } } });
  renderApp('/admin/stalls/s01');
  await user.click(await screen.findByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Địa chỉ ảnh không dùng được.')).toBeInTheDocument();
  expect(screen.getByLabelText('Địa chỉ ảnh')).toHaveAttribute('aria-invalid', 'true');
});

test('the stall editor sets the kind of food the filter uses', async () => {
  const user = userEvent.setup();
  stallPhotoSetup('s03');
  renderApp('/admin/stalls/s03');
  const kind = await screen.findByLabelText('Nhóm món (để khách lọc)');
  expect(kind).toHaveValue('rice');
  await user.selectOptions(kind, 'snacks');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect((bodyOf('PUT /api/admin/stalls/s03').stall as { foodKind?: string }).foodKind).toBe('snacks');
});

test('saving a stall keeps the fields the form has no box for', async () => {
  const user = userEvent.setup();
  const o = overview();
  const extra = { busyProfile: { 11: 2, 12: 3 }, area: 'old_quarter' as const, foundedYear: 1965, ownerName: 'Kim' };
  const stalls = o.stalls.map((s) => (s.id === 's01' ? { ...s, ...extra } : s));
  mockApi('GET /api/admin/overview', 200, { ...o, stalls });
  mockApi('PUT /api/admin/stalls/s01', 200, { stall: { ...stalls[0], updatedAt: '2026-11-24T00:00:00.000Z' } });
  renderApp('/admin/stalls/s01');
  expect(await screen.findByLabelText('Địa chỉ ảnh')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/stalls/s01').stall).toMatchObject(extra);
});

test('saving a dish keeps its facts', async () => {
  const user = userEvent.setup();
  const facts = { fishSauce: { en: 'None · soy dip', vi: 'Không · nước chấm đậu' }, broth: { en: 'Vegetable', vi: 'Rau củ' } };
  const dishes = overview().dishes.map((d) => (d.id === 'pho-bo' ? { ...d, facts } : d));
  dishSetup({ dishes });
  renderApp('/admin/dishes/pho-bo');
  await setPrice(user, '55', '55');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  expect(bodyOf('PUT /api/admin/dishes/pho-bo').dish.facts).toEqual(facts);
});

test('the stall editor offers rolls and porridge and shows the stall\'s own kind', async () => {
  const o = overview();
  const stalls = o.stalls.map((s) => (s.id === 's01' ? { ...s, foodKind: 'porridge' as const } : s));
  mockApi('GET /api/admin/overview', 200, { ...o, stalls });
  renderApp('/admin/stalls/s01');
  const select = await screen.findByLabelText('Nhóm món (để khách lọc)');
  expect(select).toHaveValue('porridge');
  expect(within(select).getAllByRole('option').map((opt) => (opt as HTMLOptionElement).value)).toEqual(
    ['noodles', 'banh_mi', 'rice', 'snacks', 'drinks_sweets', 'rolls', 'porridge']);
});
