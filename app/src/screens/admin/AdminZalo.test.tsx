import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import type { OutboxMessage, ThreadMessage } from '../../shared/api';
import { resetAllStores } from '../../state/reset';
import { fixtureOverview, lastBody, mockApi, renderApp } from '../../test-utils';

const NOW = '2026-11-23T01:00:00.000Z'; // 08:00 in Vietnam
const overview = (over: Parameters<typeof fixtureOverview>[0] = {}) => fixtureOverview({ serverNow: NOW, demoNow: NOW, ...over });
const msg = (id: string, stallId: string, channel: ThreadMessage['channel'], text: string, reply = `r-${id}`): ThreadMessage => ({ id, stallId, channel, text, reply, at: NOW });

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
});

test('choosing a stall and tapping 2 posts { stallId, text: "2" } and shows the reply', async () => {
  const user = userEvent.setup();
  const sent = msg('m1', 's02', 'zalo_sim', '2', 'Đã ghi: HẾT HÀNG lúc 08:00.');
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/zalo-sim/messages', 200, { reply: sent.reply, message: sent });
  renderApp('/admin/zalo');
  expect(await screen.findByRole('heading', { name: 'Zalo, SMS (giả lập)' })).toBeInTheDocument();
  await user.selectOptions(await screen.findByLabelText('Quán'), 's02');
  mockApi('GET /api/admin/overview', 200, overview({ threads: [sent] }));
  await user.click(screen.getByRole('button', { name: '2' }));
  expect(lastBody('POST /api/admin/zalo-sim/messages')).toEqual({ stallId: 's02', text: '2' });
  const thread = within(screen.getByRole('log', { name: 'Tin nhắn trao đổi' }));
  expect(await thread.findByText('Đã ghi: HẾT HÀNG lúc 08:00.')).toBeInTheDocument();
});

test('typing a message and sending it posts the text and clears the field', async () => {
  const user = userEvent.setup();
  const first = overview().stalls[0]!.id;
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/zalo-sim/messages', 200, { reply: 'Đã ghi.', message: msg('m1', first, 'zalo_sim', 'mở hàng', 'Đã ghi.') });
  renderApp('/admin/zalo');
  const field = await screen.findByLabelText('Tin nhắn');
  await user.type(field, 'mở hàng');
  await user.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(lastBody('POST /api/admin/zalo-sim/messages')).toEqual({ stallId: first, text: 'mở hàng' });
  expect(field).toHaveValue('');
});

test("the thread shows only the chosen stall's zalo_sim messages", async () => {
  mockApi('GET /api/admin/overview', 200, overview({ threads: [msg('a', 's01', 'zalo_sim', 'tin-a'), msg('b', 's01', 'web', 'tin-b'), msg('c', 's02', 'zalo_sim', 'tin-c')] }));
  renderApp('/admin/zalo');
  const thread = within(await screen.findByRole('log', { name: 'Tin nhắn trao đổi' }));
  expect(await thread.findByText('tin-a')).toBeInTheDocument();
  expect(thread.queryByText('tin-b')).not.toBeInTheDocument();
  expect(thread.queryByText('tin-c')).not.toBeInTheDocument();
});

test('"Zalo của Hội" lists association messages newest first and hides replies to vendors', async () => {
  const outbox: OutboxMessage[] = [
    { id: 'o1', channel: 'zalo', recipient: 'association', text: 'Yêu cầu tour cũ', createdAt: '2026-11-22T01:00:00.000Z' },
    { id: 'o2', channel: 'zalo', recipient: 'zalo-sim-s03', text: 'Đã ghi: MỞ HÀNG lúc 08:00.', createdAt: '2026-11-23T00:30:00.000Z' },
    { id: 'o3', channel: 'zalo', recipient: 'association', text: 'Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex', createdAt: '2026-11-23T00:45:00.000Z' },
  ];
  mockApi('GET /api/admin/overview', 200, overview({ outbox }));
  renderApp('/admin/zalo');
  const region = within(await screen.findByRole('region', { name: 'Zalo của Hội' }));
  const items = region.getAllByRole('listitem');
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent('Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex');
  expect(items[0]).toHaveTextContent('07:45');
  expect(items[1]).toHaveTextContent('Yêu cầu tour cũ');
  expect(region.queryByText(/MỞ HÀNG/)).not.toBeInTheDocument();
});

test('with no association messages it says so', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/zalo');
  expect(within(await screen.findByRole('region', { name: 'Zalo của Hội' })).getByText('Chưa có tin nào.')).toBeInTheDocument();
});

test('the quick keys 1, 2 and 3 are described by their captions', async () => {
  mockApi('GET /api/admin/overview', 200, overview());
  renderApp('/admin/zalo');
  await screen.findByRole('log', { name: 'Tin nhắn trao đổi' });
  for (const [key, caption] of [['1', 'Mở hàng'], ['2', 'Hết hàng'], ['3', 'Nghỉ']] as const) {
    expect(screen.getByRole('button', { name: key })).toHaveAccessibleDescription(caption);
  }
});

test.each([['an empty message', ''], ['a message of only spaces', '   ']])('%s is not sent', async (_name, text) => {
  const user = userEvent.setup();
  mockApi('GET /api/admin/overview', 200, overview());
  mockApi('POST /api/admin/zalo-sim/messages', 200, { reply: 'x', message: msg('m1', 's01', 'zalo_sim', 'x') });
  renderApp('/admin/zalo');
  const field = await screen.findByLabelText('Tin nhắn');
  if (text !== '') await user.type(field, text);
  await user.click(screen.getByRole('button', { name: 'Gửi' }));
  expect(lastBody('POST /api/admin/zalo-sim/messages')).toBeUndefined();
});

test('"Khách đang thấy" shows the status the visitors see for the chosen stall', async () => {
  mockApi('GET /api/admin/overview', 200, overview({ latestUpdates: [{ stallId: 's01', status: 'sold_out', at: NOW, source: 'vendor' }] }));
  renderApp('/admin/zalo');
  const seen = within((await screen.findByRole('heading', { name: 'Khách đang thấy:' })).closest('section')!);
  expect(seen.getByText('Hết hàng · cập nhật 08:00')).toBeInTheDocument();
});

test('SMS from a basic phone (FR-30): sent with channel "sms", its thread kept apart, the reply shown without marks', async () => {
  const user = userEvent.setup();
  const first = overview().stalls[0]!.id;
  const sms = msg('s1', first, 'sms_sim', '2', 'Đã ghi: HẾT HÀNG lúc 08:00.');
  mockApi('GET /api/admin/overview', 200, overview({ threads: [msg('z1', first, 'zalo_sim', 'tin-zalo')] }));
  mockApi('POST /api/admin/zalo-sim/messages', 200, { reply: 'Da ghi: HET HANG luc 08:00.', message: sms });
  renderApp('/admin/zalo');
  await user.click(await screen.findByRole('radio', { name: 'SMS (điện thoại cơ bản)' }));
  const thread = within(screen.getByRole('log', { name: 'Tin nhắn trao đổi' }));
  expect(thread.queryByText('tin-zalo')).not.toBeInTheDocument();
  mockApi('GET /api/admin/overview', 200, overview({ threads: [sms] }));
  await user.click(screen.getByRole('button', { name: '2' }));
  expect(lastBody('POST /api/admin/zalo-sim/messages')).toEqual({ stallId: first, text: '2', channel: 'sms' });
  expect(await thread.findByText('Da ghi: HET HANG luc 08:00.')).toBeInTheDocument();
});

test("the service's reply shows once in the thread, though it is also in the outbox; the association's own message shows too", async () => {
  const first = overview().stalls[0]!.id;
  const outbox: OutboxMessage[] = [
    { id: 'o1', channel: 'zalo', recipient: `zalo-sim-${first}`, text: 'r-m1', createdAt: NOW },
    { id: 'o2', channel: 'zalo', recipient: `zalo-sim-${first}`, text: 'Hội hỏi: đoàn 4 khách', createdAt: NOW },
  ];
  mockApi('GET /api/admin/overview', 200, overview({ threads: [msg('m1', first, 'zalo_sim', 'Sửa')], outbox }));
  renderApp('/admin/zalo');
  const thread = within(await screen.findByRole('log', { name: 'Tin nhắn trao đổi' }));
  expect(await thread.findAllByText('r-m1')).toHaveLength(1);
  expect(thread.getByText('Hội hỏi: đoàn 4 khách')).toBeInTheDocument();
});

test('"Tin thật qua Zalo OA và SMS" pairs each real reply with what the vendor wrote, apart from texts to visitors', async () => {
  const s01 = overview().stalls[0]!;
  const outbox: OutboxMessage[] = [
    { id: 'zalo:m1>x', channel: 'zalo', recipient: 'zalo:u-42', text: 'Đã ghi: HẾT HÀNG lúc 08:00.', createdAt: NOW },
    { id: 'sms:g1>y', channel: 'sms', recipient: 'sms:+84912345678', text: 'StreetBite: so nay chua gan voi quan nao.', createdAt: NOW },
    { id: 'v1', channel: 'sms', recipient: '+84900000000', text: 'Your tour is confirmed', createdAt: NOW },
  ];
  mockApi('GET /api/admin/overview', 200, overview({ outbox, threads: [msg('zalo:m1', s01.id, 'zalo', '2', 'Đã ghi: HẾT HÀNG lúc 08:00.')] }));
  renderApp('/admin/zalo');
  const real = within((await screen.findByRole('heading', { name: 'Tin thật qua Zalo OA và SMS' })).closest('section')!);
  expect(real.getByText(`Zalo u-42 · quán #${String(s01.number)} ${s01.name}`)).toBeInTheDocument();
  expect(real.getByText('Chủ quán: 2')).toBeInTheDocument();
  expect(real.getByText('SMS +84912345678')).toBeInTheDocument();
  expect(real.queryByText(/Your tour is confirmed/)).not.toBeInTheDocument();
  const people = within(screen.getByRole('heading', { name: /Tin gửi khách/ }).closest('section')!);
  expect(people.getByText('Your tour is confirmed')).toBeInTheDocument();
  expect(people.queryByText(/so nay chua gan/)).not.toBeInTheDocument();
});
