import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { onboard, pinFor, resetServer, setClock, signInAdmin, standInForOutsideServices, vendorSends } from './helpers';

const SHOTS = fileURLToPath(new URL('./screenshots/', import.meta.url));
const CLOCK = '2026-11-23T08:00';

// One shared database: every test starts from the fixture stalls, on real time, with no map or routing server reached.
test.beforeEach(async ({ context, request }) => {
  await standInForOutsideServices(context);
  await resetServer(request);
});

/** Edit the profile through the profile step: tick the named "I avoid" items and allergies, then save. */
async function setProfile(page: Page, opts: { avoid?: string[]; allergies?: string[] }) {
  await page.goto('/welcome/profile');
  for (const name of opts.avoid ?? []) {
    await page.getByRole('group', { name: 'I avoid' }).getByRole('checkbox', { name }).check();
  }
  for (const name of opts.allergies ?? []) {
    await page.getByRole('group', { name: 'Allergies' }).getByRole('checkbox', { name }).check();
  }
  await page.getByRole('button', { name: 'Save and find food' }).click();
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
}

/** Sets the server's shared demo clock (Vietnam time), then opens Home once the phone has read it. */
async function setDemoClock(page: Page, local: string) {
  await setClock(page.request, local);
  const synced = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/snapshot' && r.status() === 200);
  await page.goto('/');
  await synced;
}

async function addToOrder(page: Page, dishId: string) {
  await page.goto(`/dish/${dishId}`);
  await page.getByRole('button', { name: 'Add to order' }).click();
  // A dish that does not fit the profile asks first; these setups only need it in the order.
  const anyway = page.getByRole('button', { name: 'Add anyway' });
  await expect(anyway.or(page.getByRole('link', { name: 'View order' }))).toBeVisible(); // wait for whichever comes
  if (await anyway.isVisible()) await anyway.click();
  await expect(page.getByRole('link', { name: 'View order' })).toBeVisible();
}

async function sunModeOn(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Sun mode' }).click();
  await expect(page.getByRole('switch', { name: 'Sun mode' })).toBeChecked();
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    nodes: v.nodes.map((n) => `${n.html.slice(0, 140)} :: ${n.any[0]?.message ?? n.all[0]?.message ?? ''}`),
  }));
  expect(summary).toEqual([]);
}

test('S1→S3: vegetarian finds an open dish and shows the card', async ({ page }) => {
  await onboard(page, { preset: 'Vegetarian' });
  await setDemoClock(page, CLOCK);
  // Home may already have turned on "Fits my diet" and "Open now" (it does when a stall is open at the real hour
  // the page loads); either way both end up on from the filter sheet, and the bar counts them with a chip for each.
  await expect(page.getByRole('region', { name: /^Open now|^Not open now/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Filters, / }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheet.getByRole('checkbox', { name: 'Fits my diet' }).check();
  await sheet.getByRole('checkbox', { name: 'Open now' }).check();
  await sheet.getByRole('button', { name: /^Show \d+ stalls?$/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Filters, 2 on' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove filter: Fits my diet' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove filter: Open now' })).toBeVisible();
  await page.getByRole('link', { name: /Bánh mì chay/ }).click();
  await expect(page.getByRole('heading', { name: 'Bánh mì chay' })).toBeVisible();
  await expect(page.getByText('Ask first').first()).toBeVisible();
  await page.getByRole('button', { name: 'Add to order' }).click();
  await page.getByRole('link', { name: 'View order' }).click();
  await page.getByRole('link', { name: 'Show card to the vendor' }).click();
  await expect(page.getByText('Anh ơi, cho em:')).toBeVisible();
  await expect(page.getByText('Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.')).toBeVisible();
});

test('S5: a vendor message changes what the visitor sees', async ({ page, request }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await vendorSends(request, { id: 's01', number: 1 }, '2');
  await page.goto('/stall/s01');
  await expect(page.getByText('Sold out · 08:00').first()).toBeVisible();
});

test.describe('in another time zone', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('S5: the vendor message is stamped in Vietnam time, whatever the device clock says', async ({ page, request }) => {
    await onboard(page);
    await setDemoClock(page, CLOCK);
    const pin = await pinFor(request, 's01');
    await page.goto('/vendor?stall=1');
    await page.getByLabel('Mã PIN').fill(pin);
    await page.getByRole('button', { name: 'Vào' }).click();
    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByText('Đã ghi: HẾT HÀNG lúc 08:00. Nhắn nhầm? Nhắn 1 để mở lại.')).toBeVisible();
    await page.goto('/stall/s01');
    await expect(page.getByText('Sold out · 08:00').first()).toBeVisible();
  });
});

test('the guide opens over Home and closing it leaves the visitor where they were', async ({ page }) => {
  await onboard(page);
  const guide = page.getByRole('button', { name: 'How to eat at a stall' });
  await guide.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(100);
  await guide.click();
  const dialog = page.getByRole('dialog', { name: 'How to eat at a stall' });
  await expect(dialog).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await expect(page).toHaveURL(/\/$/);
});

test('search finds a dish from words that are not one phrase in the data', async ({ page }) => {
  await onboard(page);
  await page.goto('/explore');
  await page.getByRole('searchbox').fill('vegetarian sandwich');
  await expect(page.getByRole('link', { name: /Bánh mì chay/ })).toBeVisible();
  await expect(page.getByText('No dishes found')).toHaveCount(0);
});

test('S7: a dish that is not for the visitor links to the Safety Profile', async ({ page }) => {
  await onboard(page);
  await setProfile(page, { avoid: ['egg'] });
  await page.goto('/dish/ca-phe-trung');
  await page.getByRole('link', { name: 'Change what I avoid' }).click();
  await expect(page).toHaveURL(/\/welcome\/profile$/);
  await page.getByRole('group', { name: 'I avoid' }).getByRole('checkbox', { name: 'egg' }).uncheck();
  await page.getByRole('button', { name: 'Save and find food' }).click();
  await expect(page).toHaveURL(/\/dish\/ca-phe-trung$/); // back on the dish, three taps after the link
  await expect(page.getByRole('link', { name: 'Change what I avoid' })).toHaveCount(0);
  await page.goto('/dish/pho-chay');
  await expect(page.getByRole('link', { name: 'Change what I avoid' })).toHaveCount(0);
});

test('after adding, the dish page offers the order and one more; /stall/5 opens the stall', async ({ page }) => {
  await onboard(page);
  await page.goto('/dish/banh-mi-chay');
  await page.getByRole('button', { name: 'Add to order' }).click();
  await expect(page.getByText('In your order: 1 ×')).toBeVisible();
  await page.getByRole('button', { name: 'Add to order' }).click();
  await expect(page.getByText('In your order: 2 ×')).toBeVisible();
  await page.getByRole('link', { name: 'View order' }).click();
  await expect(page).toHaveURL(/\/order$/);
  await page.goto('/stall/5');
  await expect(page.getByRole('heading', { level: 1, name: 'Cơm chay Chị Mai' })).toBeVisible();
});

test('the tour form keeps what was typed when the visitor leaves and comes back', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Tour', exact: true }).click();
  await page.getByLabel('Contact name').fill('Sam Tran');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.getByRole('link', { name: 'Tour', exact: true }).click();
  await expect(page.getByLabel('Contact name')).toHaveValue('Sam Tran');
});

test('back office: a decision can be undone; a bare "Sửa" gets its own reply', async ({ page }) => {
  await signInAdmin(page);
  await page.goto('/admin/zalo');
  await page.getByLabel('Quán', { exact: true }).selectOption('s01');
  await page.getByRole('textbox', { name: 'Tin nhắn' }).fill('Sửa');
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(page.getByText(/Chưa có điều cần sửa/)).toBeVisible();
  await page.getByRole('textbox', { name: 'Tin nhắn' }).fill('Sửa: giá phở bò 50 nghìn');
  await page.getByRole('button', { name: 'Gửi' }).click();
  await page.goto('/admin/corrections');
  await expect(page.getByText(/Khách đang thấy: Phở bò/)).toBeVisible();
  await page.getByRole('button', { name: 'Từ chối' }).click();
  await expect(page.getByText('Đã từ chối')).toBeVisible();
  await expect(page.getByText(/Khách đang thấy/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(page.getByRole('link', { name: 'Sửa và duyệt' })).toBeVisible();
});

test('S8: tour request reaches the back office and comes back confirmed', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await page.getByRole('link', { name: 'Tour', exact: true }).click();
  await expect(page.getByRole('radiogroup', { name: 'Request a date' }).getByRole('radio').first()).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Increase group size' }).click();
  await page.getByLabel('Contact name').fill('Anna Becker');
  await page.getByLabel('Phone or email').fill('anna@example.com');
  await page.getByRole('button', { name: /^Send request/ }).click();
  await expect(page.getByText('Pending').first()).toBeVisible();
  const requestUrl = page.url();
  expect(requestUrl).toContain('/tour/requests/');

  await signInAdmin(page);
  await page.goto('/admin/bookings');
  await expect(page.getByRole('link', { name: 'Tour (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByRole('link', { name: 'Tour (0)' })).toBeVisible();

  await page.goto(requestUrl);
  await expect(page.getByText('Confirmed').first()).toBeVisible();
});

test('S6: after one visit the app works offline', async ({ page, context }) => {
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
  await expect(page.getByText('8 stalls · saved offline')).toBeVisible();
  await page.goto('/dish/pho-bo');
  await expect(page.getByRole('heading', { name: 'Phở bò' })).toBeVisible();
});

const AXE_PATHS = [
  '/', '/explore', '/stall/s01', '/dish/pho-bo', '/order/card', '/tour', '/settings', '/admin', '/admin/stalls',
  '/order', '/saved', '/admin/corrections', '/admin/bookings', '/admin/registrations', '/vendor/register',
];

for (const path of AXE_PATHS) {
  test(`no accessibility violations on ${path}`, async ({ page }) => {
    await onboard(page);
    await setDemoClock(page, CLOCK);
    await addToOrder(page, 'bun-cha');
    if (path.startsWith('/admin')) await signInAdmin(page);
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expectNoViolations(page);
  });
}

test('no accessibility violations on the guide sheet over Home', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await page.getByRole('button', { name: 'How to eat at a stall' }).click();
  await expect(page.getByRole('dialog', { name: 'How to eat at a stall' })).toBeVisible();
  await expectNoViolations(page);
});

test('no accessibility violations on /welcome', async ({ page }) => {
  await page.goto('/welcome');
  await expect(page.getByRole('heading', { name: 'Eat street food like you live here.' })).toBeVisible();
  await expectNoViolations(page);
});
test('no accessibility violations on /welcome/profile', async ({ page }) => {
  await page.goto('/welcome/profile');
  await expect(page.getByRole('heading', { name: 'What do you not eat?' })).toBeVisible();
  await expectNoViolations(page);
});

test('no accessibility violations on /diet-card/banh-mi-chay with a vegetarian profile', async ({ page }) => {
  await onboard(page, { preset: 'Vegetarian' });
  await setDemoClock(page, CLOCK);
  await page.goto('/diet-card/banh-mi-chay');
  await expect(page.locator('main')).toBeVisible();
  await expectNoViolations(page);
});

test('no accessibility violations on /diet-card/banh-cuon avoiding fish sauce only', async ({ page }) => {
  await onboard(page);
  await setProfile(page, { avoid: ['fish sauce'] });
  await setDemoClock(page, CLOCK);
  await page.goto('/diet-card/banh-cuon');
  await expect(page.getByText('made without fish sauce?')).toBeVisible();
  await expectNoViolations(page);
  await page.getByRole('button', { name: 'Được', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Được', exact: true })).toBeDisabled();
  await expectNoViolations(page);
});

test('no accessibility violations on /diet-card/banh-cuon when the dish contains something avoided', async ({ page }) => {
  await onboard(page, { preset: 'Vegetarian' });
  await setDemoClock(page, CLOCK);
  await page.goto('/diet-card/banh-cuon');
  await expect(page.getByText('which you avoid.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find another dish' })).toBeVisible();
  await expectNoViolations(page);
});

test('no accessibility violations on /diet-card/banh-cuon, both questions', async ({ page }) => {
  await onboard(page);
  await setProfile(page, { avoid: ['fish sauce'], allergies: ['shellfish'] });
  await setDemoClock(page, CLOCK);
  await page.goto('/diet-card/banh-cuon');
  await expect(page.getByText('Question 1 of 2')).toBeVisible();
  await expectNoViolations(page);
  await page.getByRole('button', { name: 'Không', exact: true }).click();
  await expect(page.getByText('Question 2 of 2')).toBeVisible();
  await expectNoViolations(page);
});

test('no accessibility violations on a tour request page', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await page.getByRole('link', { name: 'Tour', exact: true }).click();
  await page.getByLabel('Contact name').fill('Anna Becker');
  await page.getByLabel('Phone or email').fill('anna@example.com');
  await page.getByRole('button', { name: /^Send request/ }).click();
  await expect(page).toHaveURL(/\/tour\/requests\//);
  await expectNoViolations(page);
});

for (const path of ['/', '/explore', '/stall/s02', '/dish/pho-bo', '/dish/banh-mi-chay', '/dish/com-chay', '/order/card']) {
  test(`no accessibility violations on ${path} with a vegetarian profile`, async ({ page }) => {
    await onboard(page, { preset: 'Vegetarian' });
    await setDemoClock(page, CLOCK);
    await addToOrder(page, 'banh-mi-chay');
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expectNoViolations(page);
  });
}

test('sun mode keeps contrast', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await sunModeOn(page);
  await addToOrder(page, 'bun-cha');
  for (const path of ['/', '/dish/pho-bo', '/order/card']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-sun', 'true');
    await expectNoViolations(page);
  }
});

type UiLang = 'en' | 'vi';

/** Words of the controls these layout checks look for, per interface language. */
const WORDS = {
  en: { add: 'Add to order', show: 'Show card to the vendor', nav: 'Main' },
  vi: { add: 'Thêm vào đơn', show: 'Đưa chủ quán xem', nav: 'Điều hướng chính' },
} as const;

/** Settings → Language. Everything after this is read in the chosen language. */
async function setLanguage(page: Page, lang: UiLang) {
  if (lang === 'en') return;
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Tiếng Việt' }).check();
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
}

/** The usual setup for a layout check: onboarded, demo clock, a Bún chả in the order, then the interface language. */
async function layoutSetup(page: Page, lang: UiLang, opts: { larger?: boolean; preset?: 'Vegetarian' } = {}) {
  await onboard(page, opts.preset ? { preset: opts.preset } : {});
  await setDemoClock(page, CLOCK);
  await addToOrder(page, 'bun-cha');
  if (opts.larger) {
    await page.goto('/settings');
    await page.getByText('Larger', { exact: true }).click();
  }
  await setLanguage(page, lang);
}

for (const lang of ['en', 'vi'] as const) {
  const words = WORDS[lang];
  const suffix = lang === 'vi' ? ' in Vietnamese' : '';

  test.describe(`layout at 390 × 844${suffix}`, () => {
    for (const path of ['/', '/explore', '/stall/s01', '/dish/pho-bo', '/order', '/order/card', '/tour', '/admin', '/admin/stalls']) {
      test(`no horizontal overflow on ${path}`, async ({ page }) => {
        await layoutSetup(page, lang);
        if (path.startsWith('/admin')) await signInAdmin(page);
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        const width = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
        expect(width.scroll).toBeLessThanOrEqual(width.inner);
      });
    }

    for (const [path, role, name] of [
      ['/dish/pho-bo', 'button', words.add],
      ['/order', 'link', words.show],
    ] as const) {
      test(`bottom bar does not cover "${name}" on ${path}`, async ({ page }) => {
        await layoutSetup(page, lang);
        await page.goto(path);
        const action = page.getByRole(role, { name }).first();
        await action.scrollIntoViewIfNeeded();
        const box = await action.boundingBox();
        expect(box).not.toBeNull();
        // The bottom navigation when the page has one (the Dish page has none); otherwise the edge of the screen.
        const limit = await page.evaluate(() => document.querySelector('nav[data-pinned-bottom]')?.getBoundingClientRect().top ?? window.innerHeight);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(limit);
        // Nothing sits on top of the control's centre.
        const covered = await action.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return !(top === el || el.contains(top));
        });
        expect(covered).toBe(false);
      });
    }

    for (const path of ['/order', '/dish/pho-bo']) {
      test(`at text size Larger the last control does not touch the bottom bar on ${path}`, async ({ page }) => {
        await layoutSetup(page, lang, { larger: true });
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        // Make the screen taller than the viewport, so that "full scroll" is real on every screen.
        await page.locator('main').evaluate((el) => { el.style.minHeight = '2400px'; });
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const edges = await page.evaluate(() => {
          // The bottom bar and its disc are on both screens; the viewport edge is only a fallback.
          const discTop = Math.min(window.innerHeight, ...[...document.querySelectorAll('[data-pinned-bottom]')].map((e) => e.getBoundingClientRect().top));
          return { discTop };
        });
        expect(edges.discTop).toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight));
        // And the last interactive element itself, measured against the disc's box at full scroll.
        const last = await page.evaluate(() => {
          const controls = [...document.querySelectorAll('main button, main a, main input, main select')]
            .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
            .filter((el) => el.closest('[data-pinned-bottom]') === null);
          const el = controls[controls.length - 1]!;
          const box = el.getBoundingClientRect();
          const discTop = Math.min(window.innerHeight, ...[...document.querySelectorAll('[data-pinned-bottom]')].map((e) => e.getBoundingClientRect().top));
          return {
            label: `${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 30)}`,
            bottom: box.bottom, discTop,
          };
        });
        expect(last.bottom, `${last.label} must end above the bottom bar`).toBeLessThanOrEqual(last.discTop);
      });
    }

    for (const path of ['/order', '/dish/pho-bo']) {
      test(`in a short viewport the last thing on ${path} is reachable and clear of the bottom bar, without any stretching`, async ({ page }) => {
        await layoutSetup(page, lang, { larger: true });
        await page.setViewportSize({ width: 390, height: 520 }); // short enough that the real page must scroll
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await page.waitForLoadState('networkidle');
        // Scroll to the end until the page stops growing (photos and late content can add height after the first scroll).
        await page.evaluate(async () => {
          let last = -1;
          for (let i = 0; i < 20 && document.documentElement.scrollHeight !== last; i++) {
            last = document.documentElement.scrollHeight;
            window.scrollTo(0, last);
            await new Promise((r) => setTimeout(r, 50));
          }
        });
        const m = await page.evaluate(() => {
          // The last control or the last line of text: a page may end with a note, not a button.
          const controls = [...document.querySelectorAll('main button, main a, main input, main select, main p, main li, main span, main h2')]
            .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
            .filter((el) => el.closest('[data-pinned-bottom]') === null)
            .filter((el) => el.matches('button, a, input, select') || [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== ''));
          const el = controls[controls.length - 1]!;
          const b = el.getBoundingClientRect();
          const hitsDisc = [...document.querySelectorAll('[data-pinned-bottom]')].some((p) => {
            const d = p.getBoundingClientRect();
            return !(b.bottom <= d.top || b.top >= d.bottom || b.right <= d.left || b.left >= d.right);
          });
          return {
            label: `${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 30)}`,
            top: b.top, bottom: b.bottom, inner: window.innerHeight, scrolls: document.documentElement.scrollHeight > window.innerHeight, hitsDisc,
          };
        });
        expect(m.scrolls, 'the page must really scroll in this viewport').toBe(true);
        expect(m.top, `${m.label} must be inside the viewport`).toBeGreaterThanOrEqual(0);
        expect(m.bottom, `${m.label} must be inside the viewport`).toBeLessThanOrEqual(m.inner);
        expect(m.hitsDisc, `${m.label} must not touch the bottom bar`).toBe(false);
      });
    }

    test('vendor card text is not clipped on /order/card', async ({ page }) => {
      await layoutSetup(page, lang, { preset: 'Vegetarian' });
      await page.goto('/order/card');
      const area = page.getByTestId('vendor-area');
      await expect(area).toBeVisible();
      const sizes = await area.evaluate((el) => {
        const clipped = [...el.querySelectorAll<HTMLElement>('*')]
          .filter((c) => c.scrollWidth > c.clientWidth + 1)
          .map((c) => c.className || c.tagName);
        return { scroll: el.scrollWidth, client: el.clientWidth, clipped };
      });
      expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
      expect(sizes.clipped).toEqual([]);
    });
  });

  test.describe(`touch targets${suffix}`, () => {
    for (const path of ['/', '/explore', '/dish/pho-bo', '/order', '/tour', '/settings']) {
      test(`every visible control on ${path} is at least 44 px high`, async ({ page }) => {
        await layoutSetup(page, lang);
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        const small = await page.evaluate(() => {
          // Exclusions: only an inline text link inside a sentence (a link whose parent is a <p> or <li> with other text).
          const inlineLink = (el: Element) => el.tagName === 'A'
            && ['P', 'LI'].includes(el.parentElement?.tagName ?? '')
            && (el.parentElement?.textContent ?? '').trim() !== (el.textContent ?? '').trim()
            && getComputedStyle(el).display === 'inline';
          return [...document.querySelectorAll('button, a, input, select')]
            .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
            .filter((el) => !inlineLink(el))
            .map((el) => ({ el: `${el.tagName.toLowerCase()}.${el.className} ${(el.textContent ?? '').trim().slice(0, 30)}`, h: el.getBoundingClientRect().height }))
            .filter((x) => x.h < 43.5);
        });
        expect(small).toEqual([]);
      });
    }
  });
}

type TextSize = 'Normal' | 'Large' | 'Larger';

/** Onboarded, one dish in the order (so the Order disc carries its badge), text size and language chosen. */
async function textSizeSetup(page: Page, lang: UiLang, size: TextSize, opts: { preset?: 'Vegetarian' } = {}) {
  await onboard(page, opts.preset ? { preset: opts.preset } : {});
  await setDemoClock(page, CLOCK);
  await addToOrder(page, 'bun-cha');
  await page.goto('/settings');
  await page.getByText(size, { exact: true }).click();
  await setLanguage(page, lang);
}

const BAR_CASES: { lang: UiLang; size: TextSize; width: number }[] = [
  ...(['en', 'vi'] as const).flatMap((lang) =>
    (['Normal', 'Large', 'Larger'] as const).map((size) => ({ lang, size, width: 390 }))),
  { lang: 'vi', size: 'Larger', width: 360 },
];

test.describe('bottom bar labels', () => {
  for (const { lang, size, width } of BAR_CASES) {
    test(`every tab label is one line, fully visible and clear of its neighbours (${lang}, ${size}, ${width} px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await textSizeSetup(page, lang, size);
      await page.goto('/');
      await expect(page.locator('main')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll<HTMLElement>('nav[data-pinned-bottom] a')];
        const rect = (r: DOMRect) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom });
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          tabs: tabs.map((tab) => {
            const label = tab.querySelector<HTMLElement>(':scope > span:last-child')!;
            const cs = getComputedStyle(label);
            const range = document.createRange();
            range.selectNodeContents(label);
            return {
              text: label.textContent ?? '',
              fontSize: parseFloat(cs.fontSize),
              lineHeight: parseFloat(cs.lineHeight),
              height: label.getBoundingClientRect().height,
              scrollWidth: label.scrollWidth, clientWidth: label.clientWidth,
              tab: rect(tab.getBoundingClientRect()),
              box: rect(label.getBoundingClientRect()),
              text_box: rect(range.getBoundingClientRect()),
            };
          }),
        };
      });
      console.log(`LABELS ${lang} ${size} ${width}: ${m.tabs.map((t) => `${t.text}=${t.fontSize.toFixed(1)}px/${(t.text_box.r - t.text_box.l).toFixed(1)}w/${(t.tab.r - t.tab.l).toFixed(1)}tab`).join(' ')}`);
      expect(m.overflow, 'the page must not scroll sideways').toBeLessThanOrEqual(0);
      expect(m.tabs).toHaveLength(5);
      m.tabs.forEach((t, i) => {
        const what = `label "${t.text}"`;
        expect(t.height, `${what} is on one line`).toBeLessThanOrEqual(t.lineHeight * 1.5);
        expect(t.scrollWidth, `${what} is not clipped`).toBeLessThanOrEqual(t.clientWidth);
        // The text itself, not just the label box, lies inside the tab.
        expect(t.text_box.l, `${what} inside its tab (left)`).toBeGreaterThanOrEqual(t.tab.l - 0.5);
        expect(t.text_box.r, `${what} inside its tab (right)`).toBeLessThanOrEqual(t.tab.r + 0.5);
        expect(t.box.l, `${what} box inside its tab (left)`).toBeGreaterThanOrEqual(t.tab.l - 0.5);
        expect(t.box.r, `${what} box inside its tab (right)`).toBeLessThanOrEqual(t.tab.r + 0.5);
        expect(t.box.t).toBeGreaterThanOrEqual(t.tab.t - 0.5);
        expect(t.box.b).toBeLessThanOrEqual(t.tab.b + 0.5);
        expect(t.fontSize, `${what} is at least 11 px`).toBeGreaterThanOrEqual(11);
        const next = m.tabs[i + 1];
        if (next) expect(t.text_box.r, `"${t.text}" must not touch "${next.text}"`).toBeLessThanOrEqual(next.text_box.l);
      });
    });
  }
});

/** The sheets that can open on a page with the bottom bar, each with how to open it. */
const SHEETS: { name: string; open: (page: Page) => Promise<void>; dialog: string }[] = [
  {
    name: 'Report wrong information (stall)', dialog: 'Report wrong information',
    open: async (page) => { await page.goto('/stall/s01'); await page.getByRole('button', { name: 'Report wrong information' }).click(); },
  },
  {
    name: 'Add this dish anyway? (dish)', dialog: 'Add this dish anyway?',
    open: async (page) => { await page.goto('/dish/pho-bo'); await page.getByRole('button', { name: 'Add to order' }).click(); },
  },
  {
    name: 'Start a new order (dish)', dialog: 'Start a new order at',
    open: async (page) => { await page.goto('/dish/banh-mi-chay'); await page.getByRole('button', { name: 'Add to order' }).click(); },
  },
  {
    name: 'Clear order (order)', dialog: 'Clear your order?',
    open: async (page) => { await page.goto('/order'); await page.getByRole('button', { name: 'Clear order' }).click(); },
  },
  {
    name: "Clear this phone's data (settings)", dialog: "Clear this phone's data?",
    open: async (page) => { await page.goto('/settings'); await page.getByRole('button', { name: "Clear this phone's data" }).click(); },
  },
];

/** With a sheet open: every sheet button is topmost at its centre, and no bar link is. */
async function expectSheetAboveBar(page: Page, dialogName: string | RegExp) {
  const dialog = page.getByRole('dialog', { name: dialogName });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(400); // let the sheet finish sliding in
  const m = await page.evaluate(() => {
    const sheet = document.querySelector('[role="dialog"]')!;
    const hit = (el: Element) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    };
    const buttons = [...sheet.querySelectorAll('button')].map((b) => ({
      label: (b.textContent ?? '').trim() || b.getAttribute('aria-label') || 'button',
      topmost: (() => { const t = hit(b); return t === b || b.contains(t); })(),
    }));
    // Whatever is pinned at the bottom of the page: the navigation, or the page's own action bar.
    const links = [...document.querySelectorAll('[data-pinned-bottom] a, [data-pinned-bottom] button, a[data-pinned-bottom]')].map((a) => ({
      label: (a.textContent ?? '').trim() || 'tab',
      hittable: (() => { const t = hit(a); return t === a || a.contains(t); })(),
    }));
    return { buttons, links, bar: document.querySelector('[data-pinned-bottom]') !== null };
  });
  expect(m.bar, 'the bottom bar is present').toBe(true);
  expect(m.buttons.length).toBeGreaterThan(0);
  expect(m.buttons.filter((b) => !b.topmost).map((b) => b.label), 'sheet buttons covered by something').toEqual([]);
  expect(m.links.filter((l) => l.hittable).map((l) => l.label), 'bottom bar links reachable through the sheet').toEqual([]);
}

test.describe('a sheet sits above the bottom bar', () => {
  for (const sheet of SHEETS) {
    test(`${sheet.name}`, async ({ page }) => {
      await textSizeSetup(page, 'en', 'Normal', { preset: 'Vegetarian' });
      await sheet.open(page);
      await expectSheetAboveBar(page, new RegExp(sheet.dialog));
    });
  }

  test('Add this dish anyway? in Vietnamese at text size Larger', async ({ page }) => {
    await textSizeSetup(page, 'vi', 'Larger', { preset: 'Vegetarian' });
    await page.goto('/dish/pho-bo');
    await page.getByRole('button', { name: 'Thêm vào đơn' }).click();
    await expectSheetAboveBar(page, 'Vẫn thêm món này vào đơn?');
  });
});

test('screenshots of the main screens', async ({ page }) => {
  test.skip(!process.env['SHOTS'], 'set SHOTS=1 to regenerate the screenshots');
  test.setTimeout(120_000);
  await onboard(page, { preset: 'Vegetarian' });
  await setDemoClock(page, CLOCK);
  /** The guide is a sheet over Home: open it from its row, let it slide in, shoot the viewport, close it. */
  const shotGuide = async (name: string, file: string) => {
    await page.goto('/');
    await page.getByRole('button', { name }).click();
    await expect(page.getByRole('dialog', { name })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400); // let the sheet finish sliding in
    await page.screenshot({ path: `${SHOTS}${file}.png` });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name })).toBeHidden();
  };
  const shot = async (path: string, name: string, fullPage = true) => {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    // A back-office page first shows "Đang mở…" while it reads the overview.
    if (path.startsWith('/admin')) await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // Photos below the fold load lazily: fetch them all before a full-page picture.
    await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll('img')];
      for (const img of imgs) img.loading = 'eager';
      await Promise.all(imgs.map((img) => (img.complete ? null : new Promise((done) => { img.addEventListener('load', done); img.addEventListener('error', done); }))));
    });
    await page.screenshot({ path: `${SHOTS}${name}.png`, fullPage });
  };
  await shot('/', '01-home');
  await shot('/explore', '02-explore-list');
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.screenshot({ path: `${SHOTS}03-explore-map.png`, fullPage: true });
  await shot('/stall/s01', '04-stall');
  await shot('/dish/banh-mi-chay', '05-dish');
  await addToOrder(page, 'banh-mi-chay');
  await shot('/order', '06-order');
  await shot('/order/card', '07-vendor-card', false);
  await shot('/diet-card/banh-mi-chay', '08-diet-card');
  await shot('/diet-card/banh-cuon', '08d-diet-card-not-for-you');
  // A profile that leaves banh-cuon askable: fish sauce (can be left out) and a shellfish allergy (may contain).
  await page.evaluate(() => localStorage.setItem('streetbite.v1.profile',
    JSON.stringify({ avoid: ['fish_sauce'], allergies: ['shellfish'] })));
  await shot('/diet-card/banh-cuon', '08b-diet-card-contains');
  await page.getByRole('button', { name: 'Không', exact: true }).click();
  await expect(page.getByText('Question 2 of 2')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}08c-diet-card-can-omit.png`, fullPage: true });
  await page.getByRole('button', { name: 'Được', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add to order' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}08e-diet-card-safe.png`, fullPage: true });
  await page.goto('/dish/pho-bo');
  await page.getByRole('button', { name: 'Add to order' }).click();
  await expect(page.getByRole('dialog', { name: 'Add this dish anyway?' })).toBeVisible();
  await page.waitForTimeout(400); // let the sheet finish sliding in
  await page.screenshot({ path: `${SHOTS}05b-add-warning-sheet.png` });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await shot('/tour', '09-tour');
  const sendRequest = async (words: { name: string; contact: string; diet: string; send: string }) => {
    await page.getByLabel(words.name).fill('Anna Becker');
    await page.getByLabel(words.contact).fill('anna@example.com');
    await page.getByLabel(words.diet).fill('One vegetarian, one allergic to peanuts');
    await page.getByRole('button', { name: new RegExp('^' + words.send) }).click();
    await expect(page).toHaveURL(/\/tour\/requests\//);
    await page.evaluate(() => document.fonts.ready);
  };
  await sendRequest({ name: 'Contact name', contact: 'Phone or email', diet: 'Anything about food we should know? (optional)', send: 'Send request' });
  await page.screenshot({ path: `${SHOTS}09b-tour-request.png`, fullPage: true });
  await shotGuide('How to eat at a stall', '10-guide');
  await shot('/settings', '11-settings');
  await shot('/vendor', '12-vendor-page');
  await signInAdmin(page);
  await shot('/admin', '13-back-office');
  await shot('/admin/bookings', '14-back-office-bookings');

  // The same screens with the interface in Vietnamese.
  await setLanguage(page, 'vi');
  await shot('/', 'vi-01-home');
  await shot('/explore', 'vi-02-explore-list');
  await shot('/stall/s01', 'vi-03-stall');
  await shot('/dish/banh-mi-chay', 'vi-04-dish');
  await shot('/order', 'vi-05-order');
  await shot('/order/card', 'vi-06-vendor-card', false);
  await shot('/diet-card/banh-cuon', 'vi-07-diet-card');
  await page.getByRole('button', { name: 'Không', exact: true }).click();
  await expect(page.getByText('Câu hỏi 2/2')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}vi-07b-diet-card-can-omit.png`, fullPage: true });
  await page.getByRole('button', { name: 'Được', exact: true }).click();
  await page.screenshot({ path: `${SHOTS}vi-07c-diet-card-safe.png`, fullPage: true });
  await page.goto('/dish/pho-bo');
  await page.getByRole('button', { name: 'Thêm vào đơn' }).click();
  await expect(page.getByRole('dialog', { name: 'Vẫn thêm món này vào đơn?' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}vi-08-add-warning-sheet.png` });
  await page.getByRole('button', { name: 'Hủy' }).click();
  await shot('/tour', 'vi-09-tour');
  await sendRequest({ name: 'Tên người liên hệ', contact: 'Điện thoại hoặc email', diet: 'Có điều gì về ăn uống cần lưu ý không? (không bắt buộc)', send: 'Gửi yêu cầu' });
  await page.screenshot({ path: `${SHOTS}vi-09b-tour-request.png`, fullPage: true });
  await shotGuide('Cách ăn ở quán vỉa hè', 'vi-10-guide');
  await shot('/settings', 'vi-11-settings');
  await shot('/admin', 'vi-12-back-office');

  // Text size Larger in Vietnamese: the bottom-bar labels must still sit on one line each.
  await page.goto('/settings');
  await page.getByText('Rất lớn', { exact: true }).click();
  await shot('/', 'vi-01b-home-larger', false);
  await page.goto('/settings');
  await page.getByText('Bình thường', { exact: true }).click();

  // Back to English for the sun-mode shots.
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'English' }).check();
  await sunModeOn(page);
  await shot('/', '15-home-sun', false);
  await shot('/dish/banh-mi-chay', '16-dish-sun');
  await shot('/order/card', '17-vendor-card-sun', false);

  // Dark mode (the phone's setting; Appearance is on System), with sun mode off again.
  await page.goto('/settings');
  await page.getByRole('switch', { name: 'Sun mode' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await shot('/', '18-home-dark', false);
  await shot('/stall/s01', '19-stall-dark');
  await shot('/dish/banh-mi-chay', '20-dish-dark');
  await shot('/order/card', '21-vendor-card-dark', false);
  await page.emulateMedia({ colorScheme: 'light' });

  // The back office on a wide screen.
  await page.setViewportSize({ width: 1280, height: 800 });
  await shot('/admin', '22-back-office-wide', false);
  await shot('/admin/corrections', '23-back-office-corrections-wide', false);
  await shot('/admin/stalls/s01', '24-stall-editor-wide');
});
