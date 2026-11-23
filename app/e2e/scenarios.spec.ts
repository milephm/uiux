import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const SHOTS = fileURLToPath(new URL('./screenshots/', import.meta.url));
const CLOCK = '2026-11-23T08:00';

/** First launch: either pick a diet preset and save, or skip. Ends on Home. */
async function onboard(page: Page, opts: { preset?: 'Vegetarian' | 'Vegan' | 'No pork' } = {}) {
  await page.goto('/');
  if (opts.preset) {
    await page.getByRole('button', { name: opts.preset }).click();
    await page.getByRole('button', { name: 'Save my profile' }).click();
  } else {
    await page.getByRole('button', { name: 'Skip for now' }).click();
  }
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
}

/** Edit the profile through the Welcome screen: tick the named "I avoid" items and allergies, then save. */
async function setProfile(page: Page, opts: { avoid?: string[]; allergies?: string[] }) {
  await page.goto('/welcome');
  for (const name of opts.avoid ?? []) {
    await page.getByRole('group', { name: 'I avoid' }).getByRole('checkbox', { name }).check();
  }
  for (const name of opts.allergies ?? []) {
    await page.getByRole('group', { name: 'Allergies' }).getByRole('checkbox', { name }).check();
  }
  await page.getByRole('button', { name: 'Save my profile' }).click();
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
}

/** Settings → Prototype tools → demo clock (Vietnam time), then back to Home. */
async function setDemoClock(page: Page, local: string) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Demo clock (Vietnam time)').fill(local);
  await expect(page.getByLabel('Demo clock (Vietnam time)')).toHaveValue(local);
  await page.goto('/');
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
  await page.getByRole('button', { name: 'Fits my diet' }).click();
  await page.getByRole('button', { name: 'Open now' }).click();
  await page.getByRole('link', { name: /Bánh mì chay/ }).click();
  await expect(page.getByRole('heading', { name: 'Bánh mì chay' })).toBeVisible();
  await expect(page.getByText('Ask first').first()).toBeVisible();
  await page.getByRole('button', { name: 'Add to order' }).click();
  await page.getByRole('link', { name: 'View order' }).click();
  await page.getByRole('link', { name: 'Show to vendor' }).click();
  await expect(page.getByText('Anh ơi, cho em:')).toBeVisible();
  await expect(page.getByText('Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.')).toBeVisible();
});

test('S5: a vendor message changes what the visitor sees', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await page.goto('/sim/vendor');
  await page.getByLabel('Quán').selectOption('s01');
  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.goto('/stall/s01');
  await expect(page.getByText('Sold out · updated 08:00').first()).toBeVisible();
});

test.describe('in another time zone', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('S5: the vendor message is stamped in Vietnam time, whatever the device clock says', async ({ page }) => {
    await onboard(page);
    await setDemoClock(page, CLOCK);
    await page.goto('/sim/vendor');
    await page.getByLabel('Quán').selectOption('s01');
    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByText('Đã ghi: HẾT HÀNG lúc 08:00. Nhắn nhầm? Nhắn 1 để mở lại.')).toBeVisible();
    await page.goto('/stall/s01');
    await expect(page.getByText('Sold out · updated 08:00').first()).toBeVisible();
  });
});

test('S8: tour request reaches the back office and comes back confirmed', async ({ page }) => {
  await onboard(page);
  await setDemoClock(page, CLOCK);
  await page.getByRole('link', { name: 'Tour', exact: true }).click();
  await page.getByLabel('Date').fill('2026-11-25');
  await page.getByText('08:30', { exact: true }).click();
  await expect(page.getByRole('radio', { name: '08:30' })).toBeChecked();
  await page.getByRole('button', { name: 'Increase group size' }).click();
  await page.getByLabel('Contact name').fill('Anna Becker');
  await page.getByLabel('Phone or email').fill('anna@example.com');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText('Pending').first()).toBeVisible();
  const requestUrl = page.url();
  expect(requestUrl).toContain('/tour/requests/');

  await page.goto('/admin/bookings');
  await expect(page.getByRole('link', { name: 'Đặt tour (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByRole('link', { name: 'Đặt tour (0)' })).toBeVisible();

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
  await expect(page.getByText('Saved offline · 8 stalls ready without data')).toBeVisible();
  await page.goto('/dish/pho-bo');
  await expect(page.getByRole('heading', { name: 'Phở bò' })).toBeVisible();
});

const AXE_PATHS = [
  '/', '/explore', '/stall/s01', '/dish/pho-bo', '/order/card', '/tour', '/guide', '/settings', '/admin',
  '/order', '/saved', '/sim/vendor', '/admin/corrections', '/admin/bookings',
];

for (const path of AXE_PATHS) {
  test(`no accessibility violations on ${path}`, async ({ page }) => {
    await onboard(page);
    await setDemoClock(page, CLOCK);
    await addToOrder(page, 'bun-cha');
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expectNoViolations(page);
  });
}

test('no accessibility violations on /welcome', async ({ page }) => {
  await page.goto('/welcome');
  await expect(page.getByRole('heading', { name: 'Your Safety Profile' })).toBeVisible();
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
  await page.getByLabel('Date').fill('2026-11-25');
  await page.getByText('09:30', { exact: true }).click();
  await expect(page.getByRole('radio', { name: '09:30' })).toBeChecked();
  await page.getByLabel('Contact name').fill('Anna Becker');
  await page.getByLabel('Phone or email').fill('anna@example.com');
  await page.getByRole('button', { name: 'Send request' }).click();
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
  en: { add: 'Add to order', show: 'Show to vendor', nav: 'Main' },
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
    for (const path of ['/', '/explore', '/stall/s01', '/dish/pho-bo', '/order', '/order/card', '/tour', '/admin']) {
      test(`no horizontal overflow on ${path}`, async ({ page }) => {
        await layoutSetup(page, lang);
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
        const bar = page.getByRole('navigation', { name: words.nav });
        const barBox = (await bar.boundingBox())!;
        const disc = (await page.locator('.bottom-nav__disc').boundingBox())!;
        const ring = 4; // the disc's box-shadow ring, which is part of what the eye sees
        const limit = Math.min(barBox.y, disc.y - ring);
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
      test(`at text size Larger the last control does not touch the Order disc on ${path}`, async ({ page }) => {
        await layoutSetup(page, lang, { larger: true });
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        // Make the screen taller than the viewport, so that "full scroll" is real on every screen.
        await page.locator('main').evaluate((el) => { el.style.minHeight = '2400px'; });
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const edges = await page.evaluate(() => {
          // The bottom bar and its disc are on both screens; the viewport edge is only a fallback.
          const found = document.querySelector('.bottom-nav__disc')?.getBoundingClientRect();
          const ring = 4; // the disc's box-shadow ring, which is part of what the eye sees
          const discTop = found ? found.top - ring : window.innerHeight;
          const main = document.querySelector('main')!;
          const contentEnd = main.getBoundingClientRect().bottom - parseFloat(getComputedStyle(main).paddingBottom);
          return { discTop, contentEnd };
        });
        expect(edges.contentEnd).toBeLessThanOrEqual(edges.discTop);
        // And the last interactive element itself, measured against the disc's box at full scroll.
        const last = await page.evaluate(() => {
          const controls = [...document.querySelectorAll('main button, main a, main input, main select')]
            .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
          const el = controls[controls.length - 1]!;
          const box = el.getBoundingClientRect();
          const disc = document.querySelector('.bottom-nav__disc')?.getBoundingClientRect();
          const ring = 4;
          return {
            label: `${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 30)}`,
            bottom: box.bottom, discTop: disc ? disc.top - ring : window.innerHeight,
          };
        });
        expect(last.bottom, `${last.label} must end above the disc`).toBeLessThanOrEqual(last.discTop);
      });
    }

    for (const path of ['/order', '/dish/pho-bo']) {
      test(`in a short viewport the last control on ${path} is reachable and clear of the Order disc, without any stretching`, async ({ page }) => {
        await layoutSetup(page, lang, { larger: true });
        await page.setViewportSize({ width: 390, height: 520 }); // short enough that the real page must scroll
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const m = await page.evaluate(() => {
          const controls = [...document.querySelectorAll('main button, main a, main input, main select')]
            .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
          const el = controls[controls.length - 1]!;
          const b = el.getBoundingClientRect();
          const d = document.querySelector('.bottom-nav__disc')?.getBoundingClientRect();
          const ring = 4;
          const hitsDisc = d !== undefined
            && !(b.bottom <= d.top - ring || b.top >= d.bottom + ring || b.right <= d.left - ring || b.left >= d.right + ring);
          return {
            label: `${el.tagName.toLowerCase()} ${(el.textContent ?? '').trim().slice(0, 30)}`,
            top: b.top, bottom: b.bottom, inner: window.innerHeight, scrolls: document.documentElement.scrollHeight > window.innerHeight, hitsDisc,
          };
        });
        expect(m.scrolls, 'the page must really scroll in this viewport').toBe(true);
        expect(m.top, `${m.label} must be inside the viewport`).toBeGreaterThanOrEqual(0);
        expect(m.bottom, `${m.label} must be inside the viewport`).toBeLessThanOrEqual(m.inner);
        expect(m.hitsDisc, `${m.label} must not touch the Order disc`).toBe(false);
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

test('screenshots of the main screens', async ({ page }) => {
  test.skip(!process.env['SHOTS'], 'set SHOTS=1 to regenerate the screenshots');
  test.setTimeout(120_000);
  await onboard(page, { preset: 'Vegetarian' });
  await setDemoClock(page, CLOCK);
  const shot = async (path: string, name: string, fullPage = true) => {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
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
  const sendRequest = async (words: { date: string; name: string; contact: string; diet: string; send: string }) => {
    await page.getByLabel(words.date).fill('2026-11-25');
    await page.getByText('08:30', { exact: true }).click();
    await page.getByLabel(words.name).fill('Anna Becker');
    await page.getByLabel(words.contact).fill('anna@example.com');
    await page.getByLabel(words.diet).fill('One vegetarian, one allergic to peanuts');
    await page.getByRole('button', { name: words.send }).click();
    await expect(page).toHaveURL(/\/tour\/requests\//);
    await page.evaluate(() => document.fonts.ready);
  };
  await sendRequest({ date: 'Date', name: 'Contact name', contact: 'Phone or email', diet: 'Diet notes (optional)', send: 'Send request' });
  await page.screenshot({ path: `${SHOTS}09b-tour-request.png`, fullPage: true });
  await shot('/guide', '10-guide');
  await shot('/settings', '11-settings');
  await shot('/sim/vendor', '12-vendor-simulator');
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
  await sendRequest({ date: 'Ngày', name: 'Tên người liên hệ', contact: 'Điện thoại hoặc email', diet: 'Ghi chú về ăn uống (không bắt buộc)', send: 'Gửi yêu cầu' });
  await page.screenshot({ path: `${SHOTS}vi-09b-tour-request.png`, fullPage: true });
  await shot('/guide', 'vi-10-guide');
  await shot('/settings', 'vi-11-settings');
  await shot('/admin', 'vi-12-back-office');

  // Back to English for the sun-mode shots.
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'English' }).check();
  await sunModeOn(page);
  await shot('/', '15-home-sun', false);
  await shot('/dish/banh-mi-chay', '16-dish-sun');
  await shot('/order/card', '17-vendor-card-sun', false);
});
