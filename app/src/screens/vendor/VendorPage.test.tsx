import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { fixtureStall } from '../../fixtures/lookup';
import type { ThreadMessage, VendorMe } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { useCatalog } from '../../state/catalog';
import { lastBody, mockApi, renderApp, setOnline } from '../../test-utils';

const NOW = '2026-11-23T00:40:00.000Z'; // 07:40 in Ho Chi Minh City
const unauthorized = (message = 'Cần đăng nhập.') => ({ error: { code: 'unauthorized', message } });

function me(thread: ThreadMessage[] = []): VendorMe {
  const stall = fixtureStall('s05');
  if (!stall) throw new Error('fixture s05 missing');
  return { stall, thread, latest: null, serverNow: NOW, demoNow: NOW };
}
const REPLY = 'Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.';
const soldOut = {
  reply: REPLY,
  message: { id: 'm1', stallId: 's05', channel: 'web', text: '2', reply: REPLY, at: NOW } satisfies ThreadMessage,
  latest: { stallId: 's05', status: 'sold_out', at: NOW, source: 'vendor' },
};

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

type User = ReturnType<typeof userEvent.setup>;
/** The messages are behind the "Sửa giá, giờ bán, món" card: open them. */
const openMessages = async (user: User) => { await user.click(await screen.findByRole('button', { name: /^Sửa giá, giờ bán, món/ })); };

test('?stall=5 fills the stall number; a wrong PIN shows the server message', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 401, unauthorized());
  mockApi('POST /api/vendor/login', 401, unauthorized('Số quán hoặc mã PIN chưa đúng.'));
  renderApp('/vendor?stall=5');
  expect(await screen.findByLabelText('Số quán')).toHaveValue('5');
  expect(screen.getByRole('heading', { name: 'Dành cho chủ quán' })).toBeInTheDocument();
  expect(screen.getByText('Chưa có mã? Hỏi Hội.')).toBeInTheDocument();
  await user.type(screen.getByLabelText('Mã PIN'), '000000');
  await user.click(screen.getByRole('button', { name: 'Vào' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Số quán hoặc mã PIN chưa đúng.');
  expect(lastBody('POST /api/vendor/login')).toEqual({ stallNumber: 5, pin: '000000' });
});

test('signing in shows the stall, its status line and the three keys', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 401, unauthorized());
  mockApi('POST /api/vendor/login', 200, { stall: me().stall });
  renderApp('/vendor?stall=5');
  await user.type(await screen.findByLabelText('Mã PIN'), '123456');
  mockApi('GET /api/vendor/me', 200, me());
  await user.click(screen.getByRole('button', { name: 'Vào' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Hôm nay quán thế nào?' })).toBeInTheDocument();
  expect(screen.getByText('#5 Cơm chay Chị Mai')).toBeInTheDocument();
  expect(screen.getByText('Khách đang thấy:')).toBeInTheDocument();
  expect(screen.getByText('Thường nghỉ giờ này')).toBeInTheDocument();
  for (const [key, caption] of [['1', 'Mở bán'], ['2', 'Hết hàng'], ['3', 'Nghỉ hôm nay'], ['4', 'Còn ít']]) {
    expect(screen.getByRole('button', { name: key })).toHaveAccessibleDescription(caption);
  }
});

test('signed in: tapping 2 sends "2", shows the reply and the new status line', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/messages', 200, soldOut);
  renderApp('/vendor');
  await user.click(await screen.findByRole('button', { name: '2' }));
  expect(await screen.findByText(/Đã ghi: HẾT HÀNG lúc/)).toBeInTheDocument();
  expect(screen.getByText(/^Hết hàng · cập nhật/)).toBeInTheDocument();
  expect(lastBody('POST /api/vendor/messages')).toEqual({ text: '2' });
});

test('free text is sent from the field and the field is cleared', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/messages', 200, { ...soldOut, message: { ...soldOut.message, text: 'hết rồi ạ' } });
  renderApp('/vendor');
  await openMessages(user);
  await user.type(await screen.findByLabelText('Soạn tin nhắn'), 'hết rồi ạ');
  await user.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(await screen.findByText(/Đã ghi: HẾT HÀNG lúc/)).toBeInTheDocument();
  expect(lastBody('POST /api/vendor/messages')).toEqual({ text: 'hết rồi ạ' });
  expect(screen.getByLabelText('Soạn tin nhắn')).toHaveValue('');
});

test('a message the vendor texted from Zalo or a basic phone is marked as such in the thread', async () => {
  const user = userEvent.setup();
  const at = NOW;
  mockApi('GET /api/vendor/me', 200, me([
    { id: 'zalo:m1', stallId: 's05', channel: 'zalo', text: 'tin-zalo', reply: 'r1', at },
    { id: 'sms:g1', stallId: 's05', channel: 'sms', text: 'tin-sms', reply: 'r2', at },
    { id: 'w1', stallId: 's05', channel: 'web', text: 'tin-web', reply: 'r3', at },
  ]));
  renderApp('/vendor');
  await openMessages(user);
  const log = within(await screen.findByRole('log', { name: 'Tin nhắn trao đổi' }));
  expect(log.getByText('tin-zalo').nextSibling).toHaveTextContent(/^07:40 · qua Zalo$/);
  expect(log.getByText('tin-sms').nextSibling).toHaveTextContent(/^07:40 · qua SMS$/);
  expect(log.getByText('tin-web').nextSibling).toHaveTextContent(/^07:40$/);
});

test('once the association connects Zalo or SMS, the page says how to link them; not before', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, { ...me(), channels: ['zalo', 'sms'] });
  renderApp('/vendor');
  await openMessages(user);
  expect(await screen.findByText(/^Nhắn từ Zalo của Hội hoặc tổng đài SMS của Hội cũng được/)).toBeInTheDocument();
  expect(screen.getByText('MA 5 <mã PIN>')).toBeInTheDocument();
});

test('the demo, with no real channel, has no linking line', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, { ...me(), channels: [] });
  renderApp('/vendor');
  await openMessages(user);
  await screen.findByRole('log', { name: 'Tin nhắn trao đổi' });
  expect(screen.queryByText(/mã PIN>/)).not.toBeInTheDocument();
});

test('a 401 while sending returns to the sign-in form and keeps the typed text', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/messages', 401, unauthorized('Hết phiên, vui lòng vào lại.'));
  renderApp('/vendor');
  await openMessages(user);
  await user.type(await screen.findByLabelText('Soạn tin nhắn'), 'hết rồi');
  await user.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(await screen.findByRole('button', { name: 'Vào' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Hết phiên, vui lòng vào lại.');
  expect(screen.getByLabelText('Số quán')).toHaveValue('5');
  mockApi('POST /api/vendor/login', 200, { stall: me().stall });
  await user.type(screen.getByLabelText('Mã PIN'), '123456');
  await user.click(screen.getByRole('button', { name: 'Vào' }));
  expect(await screen.findByLabelText('Soạn tin nhắn')).toHaveValue('hết rồi'); // the box stayed open
});

test('offline: the send controls are disabled and the line says so', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  renderApp('/vendor');
  await screen.findByRole('button', { name: '1' });
  await openMessages(user);
  setOnline(false);
  expect(await screen.findByText('Không có mạng. Tin nhắn chưa gửi được.')).toBeInTheDocument();
  for (const name of ['1', '2', '3', 'Gửi']) expect(screen.getByRole('button', { name })).toBeDisabled();
  expect(screen.getByLabelText('Soạn tin nhắn')).toBeDisabled();
});

test('Thoát signs out and shows the form', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/logout', 200, { ok: true });
  renderApp('/vendor');
  await user.click(await screen.findByRole('button', { name: 'Thoát' }));
  expect(await screen.findByRole('button', { name: 'Vào' })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith('/api/vendor/logout', expect.objectContaining({ method: 'POST' }));
});

test('a failed logout (500) keeps the vendor signed in and shows the error', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/logout', 500, { error: { code: 'invalid', message: 'Máy chủ gặp lỗi.' } });
  renderApp('/vendor');
  await user.click(await screen.findByRole('button', { name: 'Thoát' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Máy chủ gặp lỗi.');
  expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Vào' })).not.toBeInTheDocument();
});

test('a logout that does not reach the server keeps the vendor signed in and shows an error', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  renderApp('/vendor'); // no answer is set for the logout route: the request fails like a dead network
  await user.click(await screen.findByRole('button', { name: 'Thoát' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa làm được. Thử lại sau.');
  expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
});

test('a 401 on logout still returns to the sign-in form', async () => {
  const user = userEvent.setup();
  mockApi('GET /api/vendor/me', 200, me());
  mockApi('POST /api/vendor/logout', 401, unauthorized());
  renderApp('/vendor');
  await user.click(await screen.findByRole('button', { name: 'Thoát' }));
  expect(await screen.findByRole('button', { name: 'Vào' })).toBeInTheDocument();
});

test('the page has no bottom bar and does not need a catalog snapshot', async () => {
  mockApi('GET /api/vendor/me', 200, me());
  renderApp('/vendor');
  await screen.findByRole('button', { name: '1' });
  expect(useCatalog.getState().snapshot).toBeNull();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
});

describe('the vendor page (Figma: Vendor)', () => {
  const stall = fixtureStall('s05')!;
  const withOwner = (name?: string): VendorMe => ({ ...me(), stall: { ...stall, ...(name === undefined ? {} : { ownerName: name }) } });

  test('the greeting uses the address term, and the owner\u2019s name when it is set', async () => {
    mockApi('GET /api/vendor/me', 200, withOwner());
    const first = renderApp('/vendor');
    expect(await screen.findByText(`Ch\u00e0o ${stall.ownerTerm}`)).toBeInTheDocument();
    first.unmount();
    mockApi('GET /api/vendor/me', 200, withOwner('Mai'));
    renderApp('/vendor');
    expect(await screen.findByText(`Ch\u00e0o ${stall.ownerTerm} Mai`)).toBeInTheDocument();
  });
  test('each key has its caption and a line saying what it does', async () => {
    mockApi('GET /api/vendor/me', 200, me());
    renderApp('/vendor');
    for (const text of ['Qu\u00e1n \u0111ang b\u00e1n b\u00ecnh th\u01b0\u1eddng', '\u0110\u00f3ng s\u1edbm h\u00f4m nay', 'Kh\u00f4ng m\u1edf c\u1ea3 ng\u00e0y']) {
      expect(await screen.findByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText('B\u1ea5m m\u1ed9t n\u00fat. Xong.')).toBeInTheDocument();
  });
  test('"Sửa giá, giờ bán, món" opens the edits and the messages, which are hidden until then, and closes them again', async () => {
    const user = userEvent.setup();
    mockApi('GET /api/vendor/me', 200, me());
    renderApp('/vendor');
    const card = await screen.findByRole('button', { name: /^Sửa giá, giờ bán, món/ });
    expect(card).toHaveTextContent('Giá và giờ: khách thấy ngay. Thành phần: Hội duyệt trước.');
    expect(card).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Soạn tin nhắn')).toBeNull();
    await user.click(card);
    expect(card).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Soạn tin nhắn')).toBeInTheDocument();
    expect(screen.getByRole('log')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu giờ bán' })).toBeDisabled();
    await user.click(card);
    expect(screen.queryByLabelText('Soạn tin nhắn')).toBeNull();
  });

  test('a new price is saved for the dish and goes live; a price that is not a number is not sent (note B5)', async () => {
    const user = userEvent.setup();
    const dishes = [{ id: 'pho-chay', nameVi: 'Phở chay', price: { min: 40, max: 40 } }];
    mockApi('GET /api/vendor/me', 200, { ...me(), dishes, pending: [] });
    const put = mockApi('PUT /api/vendor/dishes/pho-chay/price', 200, { dish: { ...dishes[0], price: { min: 45, max: 50 } } });
    renderApp('/vendor');
    await openMessages(user);
    const box = screen.getByLabelText('Phở chay');
    await user.clear(box);
    await user.type(box, 'bốn lăm');
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ghi giá bằng số nghìn đồng, ví dụ 50 hoặc 50-65.');
    await user.clear(box);
    await user.type(box, '45-50');
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Đã lưu: Phở chay 45-50 nghìn. Khách thấy ngay.')).toBeInTheDocument();
    expect(lastBody('PUT /api/vendor/dishes/pho-chay/price')).toEqual({ min: 45, max: 50 });
    expect(put.mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(1);
  });

  test('the vendor sees what visitors are told is in each dish, confirms it, or reports it wrong with the dish picked', async () => {
    const user = userEvent.setup();
    const facts = { ingredients: ['bánh phở', 'đậu phụ'], contains: ['soy' as const], mayContain: [], removable: [] };
    const dishes = [{ id: 'pho-chay', nameVi: 'Phở chay', price: { min: 40, max: 40 }, facts }];
    mockApi('GET /api/vendor/me', 200, { ...me(), dishes, pending: [] });
    renderApp('/vendor');
    expect(await screen.findByText('1 món chưa xác nhận thành phần')).toBeInTheDocument();
    await openMessages(user);
    const row = screen.getByRole('listitem', { name: 'Phở chay' });
    expect(row).toHaveTextContent('Nguyên liệubánh phở, đậu phụ');
    expect(row).toHaveTextContent('Có thể cókhông có');
    expect(row).toHaveTextContent('Quán chưa xác nhận');
    await user.click(screen.getByRole('button', { name: 'Sai, báo Hội' }));
    expect(screen.getByLabelText('Món')).toHaveValue('pho-chay');
    expect(screen.getByLabelText('Cần sửa gì')).toHaveFocus();
    const confirmed = { ...dishes[0], facts: { ...facts, stallConfirmedOn: '2026-11-23' } };
    mockApi('POST /api/vendor/dishes/pho-chay/confirm', 200, { dish: confirmed });
    mockApi('GET /api/vendor/me', 200, { ...me(), dishes: [confirmed], pending: [] });
    await user.click(screen.getByRole('button', { name: 'Đúng' }));
    expect(await screen.findByText('Đã xác nhận: Phở chay. Khách thấy “quán đã xác nhận”.')).toBeInTheDocument();
    expect(await screen.findByText('Quán đã xác nhận ngày 23/11/2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vẫn đúng' })).toBeInTheDocument();
    expect(screen.queryByText(/món chưa xác nhận thành phần/)).toBeNull();
  });

  test('an ingredient change goes to the association with the dish picked, and is listed as waiting', async () => {
    const user = userEvent.setup();
    const dishes = [{ id: 'pho-chay', nameVi: 'Phở chay', price: { min: 40, max: 40 } }];
    mockApi('GET /api/vendor/me', 200, { ...me(), dishes, pending: [] });
    renderApp('/vendor');
    await openMessages(user);
    await user.selectOptions(screen.getByLabelText('Món'), 'pho-chay');
    await user.type(screen.getByLabelText('Cần sửa gì'), 'nước dùng có thêm nấm');
    mockApi('POST /api/vendor/changes', 201, { pending: [] });
    mockApi('GET /api/vendor/me', 200, { ...me(), dishes, pending: [{ id: 'c1', dishId: 'pho-chay', text: 'nước dùng có thêm nấm', createdAt: NOW }] });
    await user.click(screen.getByRole('button', { name: 'Gửi Hội duyệt' }));
    expect(await screen.findByText('Đã gửi Hội. Hội kiểm tra rồi mới sửa cho khách thấy.')).toBeInTheDocument();
    expect(lastBody('POST /api/vendor/changes')).toEqual({ text: 'nước dùng có thêm nấm', dishId: 'pho-chay' });
    expect(await screen.findByText('Phở chay: nước dùng có thêm nấm')).toBeInTheDocument();
    expect(screen.getByLabelText('Cần sửa gì')).toHaveValue('');
  });
});

describe('the status pill', () => {
  const pill = () => screen.getByText('Khách đang thấy:').parentElement as HTMLElement;
  test('is green only while the stall is open', async () => {
    mockApi('GET /api/vendor/me', 200, { ...me(), latest: { stallId: 's05', status: 'open', at: NOW, source: 'vendor' } });
    renderApp('/vendor');
    await screen.findByText('Khách đang thấy:');
    expect(pill().className).toContain('text-ok');
  });
  test('is not green when the stall is sold out or closed', async () => {
    mockApi('GET /api/vendor/me', 200, { ...me(), latest: { stallId: 's05', status: 'sold_out', at: NOW, source: 'vendor' } });
    renderApp('/vendor');
    await screen.findByText('Khách đang thấy:');
    expect(pill().className).not.toContain('text-ok');
  });
});
