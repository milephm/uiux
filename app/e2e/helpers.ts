// Shared by the end-to-end specs: the server's API as a test drives it, sign-in, and stand-ins for the
// outside services (map tiles and the routing server), which the tests never reach for real.
import { expect, request as playwrightRequest } from '@playwright/test';
import type { APIRequestContext, Browser, BrowserContext, Page } from '@playwright/test';

export const ORIGIN = 'http://localhost:4173';
/** The account `e2e/setup.ts` creates in the test database. Never a real password. */
export const ADMIN = { username: 'hoi', password: 'e2e-password-1' } as const;
/** Every non-GET call needs the server's own Origin and a JSON body type. */
const WRITE_HEADERS = { Origin: ORIGIN, 'Content-Type': 'application/json' };

function cookieOf(setCookie: string | undefined, name: string): string {
  const found = new RegExp(`${name}=[^;]+`).exec(setCookie ?? '')?.[0];
  if (!found) throw new Error(`no ${name} cookie in the answer`);
  return found;
}

let admin: Promise<APIRequestContext> | null = null;

/** A request context signed in to the back office (one sign-in per test run: a session lasts 12 hours). */
export function adminApi(request: APIRequestContext): Promise<APIRequestContext> {
  admin ??= (async () => {
    const res = await request.post('/api/admin/login', { headers: WRITE_HEADERS, data: ADMIN });
    expect(res.status(), await res.text()).toBe(200);
    const cookie = cookieOf(res.headers()['set-cookie'], '__Host-sb_admin');
    return playwrightRequest.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { ...WRITE_HEADERS, Cookie: cookie } });
  })();
  return admin;
}

async function ok(res: Awaited<ReturnType<APIRequestContext['post']>>): Promise<unknown> {
  expect(res.ok(), `${res.url()} answered ${String(res.status())}: ${await res.text()}`).toBe(true);
  return res.json();
}

/** The back office's "Đặt lại dữ liệu mẫu": the fixture stalls again, no statuses, messages, reports or bookings, real time. */
export async function resetServer(request: APIRequestContext): Promise<void> {
  const api = await adminApi(request);
  await ok(await api.post('/api/admin/reset', { data: { confirm: 'RESET' } }));
}

/** Sets the shared demo clock to `local`, a Vietnam time such as '2026-11-23T08:00'; null goes back to real time. */
export async function setClock(request: APIRequestContext, local: string | null): Promise<void> {
  const api = await adminApi(request);
  await ok(await api.put('/api/admin/demo-clock', { data: { demoNow: local === null ? null : `${local}:00+07:00` } }));
}

/** A new vendor PIN for the stall (the old one stops working). */
export async function pinFor(request: APIRequestContext, stallId: string): Promise<string> {
  const api = await adminApi(request);
  const { pin } = await ok(await api.post(`/api/admin/stalls/${stallId}/pin`, { data: {} })) as { pin: string };
  return pin;
}

/** The vendor of stall `stallId` (number `stallNumber`) signs in with a new PIN and sends `text`, as from the vendor page. */
export async function vendorSends(request: APIRequestContext, stall: { id: string; number: number }, text: string): Promise<void> {
  const pin = await pinFor(request, stall.id);
  const login = await request.post('/api/vendor/login', { headers: WRITE_HEADERS, data: { stallNumber: stall.number, pin } });
  await ok(login);
  const cookie = cookieOf(login.headers()['set-cookie'], '__Host-sb_vendor');
  await ok(await request.post('/api/vendor/messages', { headers: { ...WRITE_HEADERS, Cookie: cookie }, data: { text } }));
}

/** Signs in to the back office through /admin/login; ends on the overview. */
export async function signInAdmin(page: Page): Promise<void> {
  await page.goto('/admin/login');
  await page.getByLabel('Tên đăng nhập').fill(ADMIN.username);
  await page.getByLabel('Mật khẩu').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  // Signed in lands on the overview, whose menu item is the current page.
  await expect(page.getByRole('navigation', { name: 'Hội' }).first().getByRole('link', { name: 'Tổng quan' })).toHaveAttribute('aria-current', 'page');
}

/** First launch: either go on to the profile step, pick a diet preset and save, or skip on the intro. Ends on Home. */
export async function onboard(page: Page, opts: { preset?: 'Vegetarian' | 'Vegan' } = {}): Promise<void> {
  await page.goto('/');
  if (opts.preset) {
    await page.getByRole('button', { name: 'Let’s eat' }).click();
    await page.getByRole('button', { name: opts.preset }).click();
    await page.getByRole('button', { name: 'Save and find food' }).click();
  } else {
    await page.getByRole('button', { name: 'Skip for now' }).click();
  }
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
}

/** Routes and "near me" start from the phone's own position: turns off the demo location, which is on by default. */
export async function realLocation(page: Page): Promise<void> {
  await page.goto('/settings');
  const demo = page.getByRole('switch', { name: 'Demo location: Hoàn Kiếm Lake' });
  if ((await demo.getAttribute('aria-checked')) === 'true') await demo.click();
  await expect(demo).toHaveAttribute('aria-checked', 'false');
}

// --- outside services ---

/** A 1 × 1 PNG, served for every map tile. */
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/58BAAT/Af9jgNErAAAAAElFTkSuQmCC', 'base64');

/** The walking route the routing stand-in answers with: 420 m, 6 minutes, three points. */
export const ROUTE = { distanceM: 420, minutes: 6 };

/**
 * Serves map tiles and walking routes from here instead of OpenStreetMap. On the context, so the
 * service worker's tile requests are answered too.
 */
export async function standInForOutsideServices(context: BrowserContext): Promise<void> {
  await context.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({
    status: 200, contentType: 'image/png', body: TILE, headers: { 'Access-Control-Allow-Origin': '*' },
  }));
  await context.route('https://routing.openstreetmap.de/**', (route) => {
    // The request is …/route/v1/foot/{fromLng},{fromLat};{toLng},{toLat}: draw a line between the two.
    const [from = '', to = ''] = new URL(route.request().url()).pathname.split('/').at(-1)!.split(';');
    const [aLng = 0, aLat = 0] = from.split(',').map(Number);
    const [bLng = 0, bLat = 0] = to.split(',').map(Number);
    return route.fulfill({
      status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        code: 'Ok',
        routes: [{
          distance: ROUTE.distanceM, duration: ROUTE.minutes * 60,
          geometry: { type: 'LineString', coordinates: [[aLng, aLat], [(aLng + bLng) / 2, aLat], [bLng, bLat]] },
        }],
      }),
    });
  });
}

/** Another phone or laptop: its own context (storage, cookies), with the outside services stood in for. */
export async function newDevice(browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<Page> {
  const context = await browser.newContext({ baseURL: ORIGIN, viewport: { width: 390, height: 844 }, ...options });
  await standInForOutsideServices(context);
  return context.newPage();
}
