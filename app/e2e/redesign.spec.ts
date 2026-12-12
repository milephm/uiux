// Whole-app checks for the redesign: every mode, the largest text size, photos offline,
// the weight of a session, and the fair order with no ranking of stalls.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { rotateStalls, splitByOpen } from '../src/domain/catalog';
import { FIXTURES } from '../src/fixtures';
import { ORIGIN, newDevice, onboard, pinFor, realLocation, resetServer, setClock, signInAdmin, standInForOutsideServices } from './helpers';

const CLOCK = '2026-11-23T08:00';

test.beforeEach(async ({ context, request }) => {
  await standInForOutsideServices(context);
  await resetServer(request);
});

async function expectNoViolations(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.leaflet-tile-pane').analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    nodes: v.nodes.map((n) => `${n.html.slice(0, 140)} :: ${n.any[0]?.message ?? n.all[0]?.message ?? ''}`),
  }));
  expect(summary, where).toEqual([]);
}

/** Sets the shared demo clock and waits until this phone has read it. */
async function atDemoClock(page: Page, local: string) {
  await setClock(page.request, local);
  const synced = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/snapshot' && r.status() === 200);
  await page.goto('/');
  await synced;
}

async function addToOrder(page: Page, dishId: string) {
  await page.goto(`/dish/${dishId}`);
  await page.getByRole('button', { name: /^Add to order/ }).click();
  await expect(page.getByRole('link', { name: 'View order' })).toBeVisible();
}

/** A vegetarian visitor at 08:00 with one "ask first" dish in the order: every visitor screen has something to show. */
async function visitorSetup(page: Page) {
  await onboard(page, { preset: 'Vegetarian' });
  await atDemoClock(page, CLOCK);
  await addToOrder(page, 'banh-mi-chay');
}

const VISITOR_PATHS = [
  '/', '/explore', '/stall/s01', '/stall/s03', '/dish/pho-bo', '/dish/banh-mi-chay', '/dish/com-chay', '/order', '/order/card',
  '/diet-card/banh-mi-chay', '/tour', '/saved', '/settings', '/welcome', '/welcome/profile',
];

/** The guide is a sheet over Home: open it there and check the page with the dialog on top. */
async function openGuideSheet(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'How to eat at a stall' }).click();
  await expect(page.getByRole('dialog', { name: 'How to eat at a stall' })).toBeVisible();
  await page.waitForTimeout(400); // let the sheet finish sliding in
}

test.describe('accessibility in every mode', () => {
  test('dark mode: no violations on any visitor screen', async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: 'dark' });
    await visitorSetup(page);
    for (const path of VISITOR_PATHS) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await expectNoViolations(page, `dark ${path}`);
    }
    await openGuideSheet(page);
    await expectNoViolations(page, 'dark guide sheet');
    // Explore's map view too.
    await page.goto('/explore');
    await page.getByRole('tab', { name: 'Map' }).click();
    await expect(page.locator('.leaflet-container')).toBeVisible();
    await expectNoViolations(page, 'dark /explore map');
  });

  test('sun mode: no violations on any visitor screen, and it stays light on a dark phone', async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: 'dark' });
    await visitorSetup(page);
    await page.goto('/settings');
    await page.getByRole('switch', { name: 'Sun mode' }).click();
    for (const path of VISITOR_PATHS) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-sun', 'true');
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
      await expectNoViolations(page, `sun ${path}`);
    }
    await openGuideSheet(page);
    await expectNoViolations(page, 'sun guide sheet');
  });

  test('Vietnamese: no violations on Home, a stall and a dish, in light and in dark', async ({ page }) => {
    await visitorSetup(page);
    await page.goto('/settings');
    await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
    await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of ['/', '/stall/s01', '/dish/pho-bo']) {
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await expectNoViolations(page, `vi ${scheme} ${path}`);
      }
    }
  });

  test('dark mode: no violations on the vendor page or in the back office', async ({ page, request }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: 'dark' });
    const pin = await pinFor(request, 's01');
    await page.goto('/vendor?stall=1');
    await expect(page.getByLabel('Mã PIN')).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expectNoViolations(page, 'dark /vendor signed out');
    await page.getByLabel('Mã PIN').fill(pin);
    await page.getByRole('button', { name: 'Vào' }).click();
    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByText('Khách đang thấy:')).toBeVisible();
    await expectNoViolations(page, 'dark /vendor signed in');

    await page.goto('/admin/login');
    await expect(page.getByLabel('Mật khẩu')).toBeVisible();
    await expectNoViolations(page, 'dark /admin/login');
    await signInAdmin(page);
    for (const [path, heading] of [
      ['/admin', /^(Sáng|Trưa|Chiều|Tối) nay, \d+ quán$/], ['/admin/stalls', 'Quán'], ['/admin/corrections', 'Góp ý sửa thông tin'], ['/admin/bookings', 'Yêu cầu đặt tour'], ['/admin/registrations', 'Đăng ký quán'],
      ['/admin/stalls/s01', 'Quán 1 – Phở Cô Hồng'], ['/admin/dishes/pho-bo', 'Phở bò – Phở Cô Hồng'],
      ['/admin/zalo', 'Zalo, SMS (giả lập)'], ['/admin/tools', 'Cài đặt'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expectNoViolations(page, `dark ${path}`);
    }
  });
});

test.describe('the back office at two widths', () => {
  test('at 1280 × 800 it has the sidebar and the stalls are a table', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signInAdmin(page);
    await expect(page.getByTestId('admin-sidebar')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Độ mới thông tin' })).toBeVisible();
    await expectNoViolations(page, 'wide /admin overview');
    await page.goto('/admin/stalls');
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Khách đang thấy' })).toBeVisible();
    await expectNoViolations(page, 'wide /admin/stalls');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('at 390 × 844 no back-office page scrolls sideways', async ({ page }) => {
    await signInAdmin(page);
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
    for (const path of ['/admin', '/admin/stalls', '/admin/corrections', '/admin/bookings', '/admin/stalls/s01', '/admin/dishes/pho-bo', '/admin/zalo', '/admin/tools']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('the largest text size', () => {
  // The fixture stall with the longest name.
  const longest = [...FIXTURES.stalls].sort((a, b) => b.name.length - a.name.length)[0]!;

  for (const lang of ['en', 'vi'] as const) {
    test(`at "Larger" nothing is clipped, nothing overlaps and nothing scrolls sideways (${lang})`, async ({ page }) => {
      await onboard(page, { preset: 'Vegetarian' });
      await atDemoClock(page, CLOCK);
      await page.goto('/settings');
      await page.getByText('Larger', { exact: true }).click();
      if (lang === 'vi') {
        await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
        await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
      }
      for (const path of ['/', `/stall/${longest.id}`, '/dish/pho-bo']) {
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(() => {
          const clipped: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>('main *')) {
            const ownText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
            if (!ownText || el.clientWidth === 0) continue;
            // A horizontally scrolling strip (the dish tiles) is meant to run past the edge.
            if (el.closest('.overflow-x-auto') !== null && el.closest('a') === null) continue;
            // Text kept for screen readers only (a one-pixel box) is clipped by design.
            if (el.closest('.sr-only') !== null) continue;
            if (el.scrollWidth > el.clientWidth + 1) clipped.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 40)}"`);
          }
          return { clipped, overflow: document.documentElement.scrollWidth - window.innerWidth };
        });
        expect(m.clipped, `${path}: clipped text`).toEqual([]);
        expect(m.overflow, `${path}: sideways scroll`).toBeLessThanOrEqual(0);
      }
      // On the stall page the round buttons on the cover stay clear of the summary card.
      await page.goto(`/stall/${longest.id}`);
      const boxes = await page.evaluate(() => {
        const rect = (el: Element) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
        const summary = rect(document.querySelector('[data-testid="stall-summary"]')!);
        const buttons = [...document.querySelectorAll('[data-testid="stall-cover"] button')].map(rect);
        return { summary, buttons };
      });
      expect(boxes.buttons).toHaveLength(3);
      for (const b of boxes.buttons) {
        const apart = b.b <= boxes.summary.t || b.t >= boxes.summary.b || b.r <= boxes.summary.l || b.l >= boxes.summary.r;
        expect(apart, 'a cover button overlaps the summary card').toBe(true);
      }
    });
  }
});

test.describe('photos', () => {
  test('offline after one visit: Home shows its photos, and a stall never opened shows its cover', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Skip for now' }).click();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
      }
    });
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText(/saved offline/)).toBeVisible();
    const loaded = (selector: string) => page.evaluate(async (sel) => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>(sel)].filter((i) => i.getAttribute('alt') !== '');
      await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); }))));
      return imgs.map((i) => ({ src: i.getAttribute('src'), ok: i.naturalWidth > 0 }));
    }, selector);
    const home = await loaded('main img');
    expect(home.length).toBeGreaterThan(3);
    expect(home.filter((i) => !i.ok)).toEqual([]);
    // s05 was never opened: its large photo is not on the phone, its thumbnail is.
    await page.goto('/stall/s05');
    await expect(page.getByRole('heading', { level: 1, name: 'Cơm chay Chị Mai' })).toBeVisible();
    const cover = await loaded('[data-testid="stall-cover"] img');
    expect(cover.length).toBeGreaterThan(0);
    expect(cover.every((i) => i.ok)).toBe(true);
  });

  test('a photo that cannot be loaded leaves the drawing, not a broken picture', async ({ browser }) => {
    const page = await newDevice(browser, { serviceWorkers: 'block' });
    await page.context().route('**/photos/pho-bo-*.webp', (route) => route.fulfill({ status: 404, body: 'gone' }));
    await onboard(page);
    await page.goto('/dish/pho-bo');
    const photo = page.getByTestId('dish-photo');
    await expect(photo.locator('[data-art]')).toBeVisible();
    await expect(photo.locator('img')).toHaveCount(0);
    await expect(photo.getByText(/^Photo:/)).toHaveCount(0);
    await page.context().close();
  });
});

test.describe('the weight of a session (NFR-05: at most 2 MB)', () => {
  const LIMIT = 2_000_000;

  test('a first visit that opens Home, Explore, a stall, two dishes and the order stays under 2 MB', async ({ browser }) => {
    // Without the service worker, so every byte this session needs is fetched by the page and counted here,
    // as the browser's network layer sees it: a file the HTTP cache already holds (the hashed assets are
    // `immutable`, see public/_headers) is not downloaded again on the next page, so it costs nothing twice.
    // Playwright turns the HTTP cache off on a context with `route()`, so this phone stands in for the outside
    // services by blocking them instead (map tiles are not part of the 2 MB the app itself ships).
    const context = await browser.newContext({ baseURL: ORIGIN, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', { urls: ['*tile.openstreetmap.org*', '*routing.openstreetmap.de*'] });
    let bytes = 0;
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    await onboard(page);
    for (const path of ['/explore', '/stall/s01', '/dish/pho-bo', '/dish/pho-ga', '/order']) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await page.waitForLoadState('networkidle');
    }
    console.log(`SESSION ${String(bytes)} bytes`);
    expect(bytes).toBeGreaterThan(50_000);
    expect(bytes).toBeLessThanOrEqual(LIMIT);
    await context.close();
  });

  test('what the phone keeps for offline use (the precache) is under 2 MB as well', () => {
    const dist = join(process.cwd(), 'dist');
    const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
    const urls = [...new Set([...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]!))];
    expect(urls.length).toBeGreaterThan(10);
    const total = urls.reduce((n, u) => n + statSync(join(dist, u)).size, 0);
    console.log(`PRECACHE ${String(urls.length)} files, ${String(total)} bytes`);
    expect(urls.some((u) => /photos\/.+-thumb\.webp$/.test(u))).toBe(true);
    expect(urls.some((u) => /-large\.webp$/.test(u))).toBe(false);
    expect(total).toBeLessThanOrEqual(LIMIT);
  });
});

test.describe('the fair order', () => {
  const listed = FIXTURES.stalls.filter((s) => s.listed);
  const hrefs = (stalls: { id: string }[]) => stalls.map((s) => `/stall/${s.id}`);

  for (const local of ['2026-11-23T08:00', '2026-11-24T09:00']) {
    test(`at ${local} each group on Home is in the rotating order of that day`, async ({ page }) => {
      await onboard(page);
      await atDemoClock(page, local);
      const now = new Date(`${local}:00+07:00`);
      const expected = splitByOpen(rotateStalls(listed, now), [], now);
      const rows = (name: RegExp) => page.getByRole('region', { name }).getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      // The phone reads the shared clock within its next sync (every 10 s).
      await expect.poll(() => rows(/^Open now/), { timeout: 15_000 }).toEqual(hrefs(expected.open));
      // Home turns "Open now" on by itself when a stall is open at the real hour the test runs; that filter hides
      // the second group, so take it off to see both.
      const openNow = page.getByRole('button', { name: 'Remove filter: Open now' });
      if (await openNow.count() > 0) await openNow.click();
      await expect.poll(() => rows(/^Not open now/)).toEqual(hrefs(expected.rest));
      expect(await rows(/^Open now/)).toEqual(hrefs(expected.open));
    });
  }

  test('no stall is starred, ranked or promoted on Home, Explore or a stall page', async ({ page }) => {
    await onboard(page);
    await atDemoClock(page, CLOCK);
    for (const path of ['/', '/explore', '/stall/s01']) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      const text = await page.locator('main').innerText();
      expect(text, path).not.toMatch(/★|☆|popular|best ?seller|top rated|trending|promo|% off|\b\d\.\d\s*\(\d+\)/i);
    }
  });
});

test('raster tiles (used outside our own map of Hà Nội) are kept in their own cache, not in the one for photos from other sites', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    }
  });
  await page.goto('/explore');
  await page.getByRole('tab', { name: 'Map' }).click();
  await expect(page.locator('.leaflet-container')).toBeVisible();
  // The map of Hà Nội is our own vector file, so a raster tile is only asked for outside it (a tile far to the east here).
  await page.evaluate(() => fetch('https://tile.openstreetmap.org/12/2600/1800.png', { mode: 'no-cors' }).then(() => undefined));
  const hosts = (name: string) => page.evaluate(async (cacheName) => {
    if (!(await caches.has(cacheName))) return [];
    return (await (await caches.open(cacheName)).keys()).map((r) => new URL(r.url).hostname);
  }, name);
  await expect.poll(() => hosts('osm-tiles')).toContain('tile.openstreetmap.org');
  expect(await hosts('photos-remote')).not.toContain('tile.openstreetmap.org');
});

test('a walking route names where it starts and is drawn to the stall', async ({ browser }) => {
  const page = await newDevice(browser, { permissions: ['geolocation'], geolocation: { latitude: 21.0332, longitude: 105.8492 } });
  await onboard(page);
  await realLocation(page);
  await page.goto('/stall/s05');
  await page.getByRole('button', { name: /^(Show walking route|Update the route)$/ }).click();
  // The route starts where the visitor is, and the map says so beside the dot.
  await expect(page.locator('.stall-map__start')).toBeVisible();
  // The route may be drawn twice (on opening and on the tap); the old label fades out first.
  await expect(page.locator('.stall-map__start-label')).toHaveCount(1);
  await expect(page.locator('.stall-map__start-label')).toHaveText('You are here');
  await expect(page.locator('path.stall-map__route')).toHaveCount(2); // the street route and the dashed steps to the door
});
