// The MVP's own scenarios: two devices on one server (a visitor phone and a vendor phone or the
// association's laptop), the shared demo clock, offline use, the vendor lock-out, the real map, and
// accessibility of the vendor page and the back office.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';
import {
  ROUTE, newDevice, onboard, pinFor, realLocation, resetServer, setClock, signInAdmin, standInForOutsideServices,
} from './helpers';

const CLOCK = '2026-11-23T08:00';
/** A visitor's phone a few hundred metres from the fixture stalls, inside the Old Quarter. */
const NEARBY = { latitude: 21.0330, longitude: 105.8510 };

test.beforeEach(async ({ context, request }, testInfo) => {
  testInfo.setTimeout(60_000); // two devices and a sign-in or two
  await standInForOutsideServices(context);
  await resetServer(request);
  await setClock(request, CLOCK);
});

async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    }
  });
}

/** The listed stalls the server is serving now. */
async function listedStallCount(request: APIRequestContext): Promise<number> {
  const snap = await (await request.get('/api/snapshot')).json() as { stalls: { listed: boolean }[] };
  return snap.stalls.filter((s) => s.listed).length;
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.leaflet-tile-pane').analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    nodes: v.nodes.map((n) => `${n.html.slice(0, 140)} :: ${n.any[0]?.message ?? n.all[0]?.message ?? ''}`),
  }));
  expect(summary).toEqual([]);
}

test('a vendor sends 2 and a visitor\'s open stall page turns to "Sold out" without a reload', async ({ browser, request }) => {
  const pin = await pinFor(request, 's05');
  const visitor = await newDevice(browser); await onboard(visitor); await visitor.goto('/stall/s05');
  await expect(visitor.getByText(/Usually opens about/).first()).toBeVisible();
  const vendor = await newDevice(browser); await vendor.goto('/vendor?stall=5');
  await vendor.getByLabel('Mã PIN').fill(pin); await vendor.getByRole('button', { name: 'Vào' }).click();
  await vendor.getByRole('button', { name: '2', exact: true }).click();
  await expect(vendor.getByText('Khách đang thấy:')).toBeVisible();
  await expect(visitor.getByText('Sold out · 08:00').first()).toBeVisible({ timeout: 15_000 });
});

test('a visitor report is approved by editing the price, and the visitor sees the new price', async ({ browser }) => {
  const visitor = await newDevice(browser); await onboard(visitor); await visitor.goto('/dish/pho-bo');
  await expect(visitor.getByText(/^45,000–55,000₫/).first()).toBeVisible();
  await visitor.getByRole('button', { name: 'Report wrong information' }).click();
  await visitor.getByLabel('Tell us what you saw (up to 280 characters)').fill('The board says 55k for every bowl.');
  await visitor.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(visitor.getByText('Thank you. The association checks reports before changing anything.')).toBeVisible();
  await visitor.keyboard.press('Escape');

  const office = await newDevice(browser); await signInAdmin(office);
  await office.getByRole('link', { name: 'Góp ý (1)' }).click();
  await expect(office.getByText('The board says 55k for every bowl.')).toBeVisible();
  await office.getByRole('link', { name: 'Sửa và duyệt' }).click();
  await expect(office.getByRole('region', { name: 'Góp ý đang xử lý' })).toContainText('The board says 55k for every bowl.');
  await office.getByLabel('Giá từ (nghìn đồng)').fill('55');
  await office.getByLabel('Giá đến (nghìn đồng)').fill('55');
  await office.getByRole('button', { name: 'Lưu' }).click();
  await expect(office).toHaveURL(/\/admin\/corrections$/);
  await expect(office.getByText('Đã duyệt')).toBeVisible();
  await expect(office.getByRole('link', { name: 'Góp ý (0)' })).toBeVisible();

  await expect(visitor.getByText(/^55,000₫/).first()).toBeVisible({ timeout: 15_000 });
});

test('a tour request reaches "Zalo của Hội", is confirmed, and the visitor sees Confirmed', async ({ browser }) => {
  const visitor = await newDevice(browser); await onboard(visitor);
  await visitor.getByRole('link', { name: 'Tour', exact: true }).click();
  await visitor.getByLabel('Contact name').fill('Anna Becker');
  await visitor.getByLabel('Phone or email').fill('anna@example.com');
  await visitor.getByRole('button', { name: /^Send request/ }).click();
  await expect(visitor).toHaveURL(/\/tour\/requests\//);
  await expect(visitor.getByText('Pending').first()).toBeVisible();

  const office = await newDevice(browser); await signInAdmin(office);
  await office.getByRole('link', { name: 'Cài đặt' }).click();
  await office.getByRole('link', { name: 'Zalo, SMS (giả lập)' }).click();
  const zalo = office.getByRole('region', { name: 'Zalo của Hội' });
  await expect(zalo.getByText(/Yêu cầu tour mới: \d\d\/\d\d, 08:30, 2 người — Anna Becker/)).toBeVisible();
  await office.getByRole('link', { name: 'Tour (1)' }).click();
  await office.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(office.getByText('Đã xác nhận')).toBeVisible();

  // The visitor's request page asks the server again every 10 s.
  await expect(visitor.getByText('Confirmed').first()).toBeVisible({ timeout: 15_000 });
  await expect(visitor.getByText('See you at 08:30 on')).toBeVisible();
});

test('the demo clock set in the back office changes "Open now" on a visitor phone', async ({ browser }) => {
  const visitor = await newDevice(browser); await onboard(visitor); await visitor.goto('/stall/s01');
  await expect(visitor.getByText('Usually open · until sold out').first()).toBeVisible();

  const office = await newDevice(browser); await signInAdmin(office);
  await office.getByRole('link', { name: 'Cài đặt' }).click();
  await expect(office.getByText('Đang đặt: 08:00 23/11/2026.')).toBeVisible();
  await office.getByLabel('Đồng hồ trình diễn (giờ Việt Nam)').fill('2026-11-23T23:00');
  await office.getByRole('button', { name: 'Đặt giờ' }).click();
  await expect(office.getByText('Đang đặt: 23:00 23/11/2026.')).toBeVisible();

  await expect(visitor.getByText('Usually closed now').first()).toBeVisible({ timeout: 15_000 });
  await visitor.goto('/explore');
  // "Open now" is chosen in the filter sheet; once on, it is a chip in the bar that turns it off.
  await visitor.getByRole('button', { name: 'Filters, none on' }).click();
  const filters = visitor.getByRole('dialog', { name: 'Filters' });
  await filters.getByRole('checkbox', { name: 'Open now' }).check();
  await filters.getByRole('button', { name: /^Show / }).click();
  await expect(visitor.getByRole('button', { name: 'Filters, 1 on' })).toBeVisible();
  await expect(visitor.getByRole('button', { name: 'Remove filter: Open now' })).toBeVisible();
  await expect(visitor.getByText('No stalls match right now')).toBeVisible();
});

test('offline: the app opens with its last data and shows the staleness line', async ({ browser }) => {
  const visitor = await newDevice(browser); await onboard(visitor);
  await waitForServiceWorker(visitor);
  await visitor.goto('/explore');
  await expect(visitor.getByRole('link', { name: /Phở Cô Hồng/ })).toBeVisible();
  await visitor.context().setOffline(true);
  await visitor.reload();
  await expect(visitor.getByText('Offline · showing what we knew at')).toBeVisible();
  await expect(visitor.getByRole('link', { name: /Phở Cô Hồng/ })).toBeVisible();
});

test('a second vendor cannot use the first stall: wrong PIN five times locks sign-in', async ({ page, request }) => {
  const pin = await pinFor(request, 's01');
  const wrong = pin === '000000' ? '111111' : '000000';
  await page.goto('/vendor?stall=1');
  for (let i = 0; i < 5; i++) {
    await page.getByLabel('Mã PIN').fill(wrong);
    await page.getByRole('button', { name: 'Vào' }).click();
    await expect(page.getByRole('alert')).toHaveText('Số quán hoặc mã PIN chưa đúng.');
    await expect(page.getByRole('button', { name: 'Vào' })).toBeEnabled();
  }
  // Even the right PIN is refused now.
  await page.getByLabel('Mã PIN').fill(pin);
  await page.getByRole('button', { name: 'Vào' }).click();
  await expect(page.getByRole('alert')).toHaveText('Nhập sai quá nhiều lần. Thử lại sau 15 phút.');
  await expect(page.getByRole('button', { name: 'Thoát' })).toHaveCount(0);
});

test('accessibility: /vendor (both states), /admin/login, /admin, a stall editor, a dish editor, /admin/zalo, /admin/tools and Explore → Map have no axe violations', async ({ page, request }) => {
  const pin = await pinFor(request, 's01');
  await page.goto('/vendor?stall=1');
  await expect(page.getByLabel('Mã PIN')).toBeVisible();
  await expectNoViolations(page);
  await page.getByLabel('Mã PIN').fill(pin);
  await page.getByRole('button', { name: 'Vào' }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await expect(page.getByText('Hết hàng · cập nhật 08:00')).toBeVisible();
  await expectNoViolations(page);

  await page.goto('/admin/login');
  await expect(page.getByLabel('Mật khẩu')).toBeVisible();
  await expectNoViolations(page);
  await signInAdmin(page);
  await expectNoViolations(page);
  for (const [path, ready] of [
    ['/admin/stalls/s01', 'Quán 1 – Phở Cô Hồng'],
    ['/admin/dishes/pho-bo', 'Phở bò – Phở Cô Hồng'],
    ['/admin/zalo', 'Zalo, SMS (giả lập)'],
    ['/admin/tools', 'Cài đặt'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: ready })).toBeVisible();
    if (path === '/admin/stalls/s01') await expect(page.locator('.leaflet-container')).toBeVisible();
    await expectNoViolations(page);
  }

  await onboard(page);
  await page.goto('/explore');
  await page.getByRole('tab', { name: 'Map' }).click();
  await expect(page.locator('.stall-map__pin').first()).toBeVisible();
  await expectNoViolations(page);
});

test.describe('the real map', () => {
  test('Explore → Map shows a pin per listed stall, a pin works from the keyboard, and the map credits OpenStreetMap', async ({ page, request }) => {
    const count = await listedStallCount(request);
    await onboard(page);
    await page.goto('/explore');
    await page.getByRole('tab', { name: 'Map' }).click();
    const map = page.getByRole('region', { name: 'Map of the stalls' });
    await expect(map).toBeVisible();
    const pins = map.locator('.leaflet-marker-pane button.stall-map__pin');
    await expect(pins).toHaveCount(count);
    await expect(map.getByText('© OpenStreetMap contributors', { exact: false })).toBeVisible();
    await expect(map.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible();

    // From the map itself, Tab reaches the first pin; Enter shows that stall's row below the map.
    await map.focus();
    await page.keyboard.press('Tab');
    const focused = page.locator('button.stall-map__pin:focus');
    await expect(focused).toHaveCount(1);
    const label = await focused.getAttribute('aria-label');
    const name = /^Stall \d+: (.+), [^,]+$/.exec(label ?? '')?.[1];
    expect(name, `pin label "${label}"`).toBeTruthy();
    await page.keyboard.press('Enter');
    await expect(focused).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('tabpanel').getByRole('link', { name: new RegExp(name!) })).toBeVisible();
  });

  test('a stall page draws a walking route from the visitor, with distance and minutes', async ({ browser }) => {
    const visitor = await newDevice(browser, { permissions: ['geolocation'], geolocation: NEARBY });
    await onboard(visitor);
    await realLocation(visitor);
    await visitor.goto('/stall/s01');
    await visitor.getByRole('button', { name: /^(Show walking route|Update the route)$/ }).click();
    await expect(visitor.getByText(`about 400 m · about ${String(ROUTE.minutes)} min on foot`)).toBeVisible();
    await expect(visitor.locator('path.stall-map__route:not(.stall-map__route--door)')).toHaveCount(1);
    await expect(visitor.locator('.stall-map__start')).toBeVisible();
    // The route may be drawn twice (on opening and on the tap); the old label fades out first.
    await expect(visitor.locator('.stall-map__start-label')).toHaveCount(1);
    await expect(visitor.locator('.stall-map__start-label')).toHaveText('You are here');
  });

  test('with the demo location (the default), the route starts at Hoàn Kiếm Lake by itself, without asking for location', async ({ browser }) => {
    const visitor = await newDevice(browser, { permissions: [] });
    await onboard(visitor);
    await visitor.goto('/stall/s01');
    await expect(visitor.locator('.stall-map__start-label')).toHaveText('Demo start: Hoàn Kiếm Lake');
    await expect(visitor.locator('path.stall-map__route:not(.stall-map__route--door)')).toHaveCount(1);
    await expect(visitor.getByText('Demo location: routes start at Hoàn Kiếm Lake. Change it in Settings.')).toBeVisible();
  });

  test('with location denied, no walking route is drawn and the page says to turn location on', async ({ browser }) => {
    const visitor = await newDevice(browser, { permissions: [] });
    await onboard(visitor);
    await realLocation(visitor);
    await visitor.goto('/stall/s01');
    await visitor.getByRole('button', { name: /^(Show walking route|Update the route)$/ }).click();
    await expect(visitor.getByText('Turn on location to see the walking route from where you are.')).toBeVisible({ timeout: 15_000 });
    await expect(visitor.getByText('min on foot', { exact: false })).toHaveCount(0);
    await expect(visitor.locator('path.stall-map__route')).toHaveCount(0);
    await expect(visitor.locator('.stall-map__start')).toHaveCount(0);
  });

  test('in the stall editor, a tap on the map sets the latitude and longitude', async ({ page }) => {
    await signInAdmin(page);
    await page.goto('/admin/stalls/s01');
    const lat = page.getByLabel('Vĩ độ');
    const lng = page.getByLabel('Kinh độ');
    await expect(lat).toHaveValue('21.0345');
    await expect(lng).toHaveValue('105.8495');
    const picker = page.getByRole('region', { name: 'Chạm vào bản đồ để đặt vị trí quán' });
    await expect(picker).toBeVisible();
    await picker.scrollIntoViewIfNeeded();
    const box = (await picker.boundingBox())!;
    await picker.click({ position: { x: box.width * 0.25, y: box.height * 0.25 } });
    await expect(lat).not.toHaveValue('21.0345');
    await expect(lng).not.toHaveValue('105.8495');
    // Up and to the left of the centre: further north and further west.
    expect(Number(await lat.inputValue())).toBeGreaterThan(21.0345);
    expect(Number(await lng.inputValue())).toBeLessThan(105.8495);
    await expect(picker.locator('.stall-map__picked')).toHaveCount(1);
  });

  test('after one online visit, the map and its pins still show offline', async ({ page, context, request }) => {
    const count = await listedStallCount(request);
    await onboard(page);
    await waitForServiceWorker(page);
    await page.goto('/explore');
    await page.getByRole('tab', { name: 'Map' }).click();
    await expect(page.locator('button.stall-map__pin')).toHaveCount(count);
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('tab', { name: 'Map' }).click();
    await expect(page.getByText('The street map needs a connection. Pins and distances still work.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Map of the stalls' })).toBeVisible();
    await expect(page.locator('button.stall-map__pin')).toHaveCount(count);
  });
});
