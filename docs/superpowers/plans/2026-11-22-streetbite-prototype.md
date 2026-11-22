# StreetBite Working Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an installable, offline-capable mobile web prototype of StreetBite that covers every prototype-phase requirement (visitor app, simulated vendor message channel, association back office) with seeded data for 8 stalls.

**Architecture:** A single-page React app. All business rules (status, diet fit, order card wording, message parsing, booking validation) are pure TypeScript functions in `src/domain/`, tested without a browser, so the MVP can reuse them behind a real backend. Shared state (status updates, corrections, bookings, profile, order) lives in Zustand stores persisted to `localStorage`; seed data is static. Screens are thin: they read stores, call domain functions and render shared components.

**Tech Stack:** Vite, React, TypeScript (strict), React Router, Zustand, Lucide icons, `@fontsource/be-vietnam-pro`, plain CSS with custom properties, `vite-plugin-pwa`, Vitest + Testing Library (jsdom), Playwright + `@axe-core/playwright`.

**Spec:** `docs/requirements/` — `01-product-requirements.md` (FR/NFR), `02-task-analysis-and-flows.md`, `03-information-architecture-and-screens.md` (screens V0–V13, SIM1, A1–A3), `04-data-and-content-model.md` (types, rules, exact copy, seed data), `05-design-system.md` (tokens, components). Section references below (e.g. "doc 04 §3") point there. Read the referenced section before each task; it holds the exact values.

## Global Constraints

- Repository root is `streetbite/`; the app lives in `streetbite/app/`. All paths below are relative to `streetbite/`.
- All clock and calendar logic uses the `Asia/Ho_Chi_Minh` time zone (NFR-06). Never use `getHours()`, `getDate()` or `toLocale*` without `timeZone`.
- Components never call `new Date()` directly; they use `useNow()` (Task 7) so the demo clock works.
- Every visitor-facing string comes from the `t()` dictionary in English and Vietnamese (FR-20). Vendor- and association-facing screens (V6/V7 vendor area, SIM1, A1–A3) are Vietnamese only (NFR-07).
- Vietnamese text inside an English screen carries `lang="vi"`.
- Status and fit labels always render an icon and words (NFR-03). Colours only through the CSS tokens of doc 05 §1; no hex values in component CSS.
- Touch targets ≥ 44 × 44 px (NFR-02). Text contrast ≥ 4.5:1 in normal and sun mode (NFR-01).
- No star ratings, no reviews, no gamification, no in-app payment (doc 01 §5).
- Exact copy in doc 04 §3–§7 is used verbatim.
- Prices are thousands of đồng, shown as `35–40k`.
- TypeScript `strict: true`; no `any`.
- Screen tests share one helper, `renderApp(path)` in `app/src/test-utils.tsx` (created in Task 9): it renders `<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>`. Every screen test file clears `localStorage` and calls `resetAllStores()` in `beforeEach`, then applies the setup named in its task. Render once per test.
- Commit after every task with the message given in its last step.

## Review Focus

1. **Yesterday's status read as today's** — a stall that sent "sold out" yesterday must fall back to its usual pattern today. (Task 3)
2. **Phone set to another time zone** — a visitor whose phone is still on home time must see Vietnamese "today" and Vietnamese clock times. (Task 3)
3. **Messy vendor messages** — diacritics, capitals, trailing full stops, extra spaces, an empty message; none may crash, and unknown text gets the help reply. (Task 3)
4. **Unconfirmed or partly known dishes** — a dish without both confirmation dates, or with a "may contain" hit, must never be labelled "Fits you". (Task 4)
5. **Broken or unavailable device storage** — malformed JSON under a `streetbite.v1.*` key, or `localStorage` throwing (private mode), must leave the app usable with defaults. (Task 7)

---

## File Structure

```
app/
  index.html
  vite.config.ts                 Vite + Vitest + PWA config
  playwright.config.ts
  e2e/scenarios.spec.ts          S1, S3, S5, S8 end to end + axe checks
  src/
    main.tsx  App.tsx  routes.tsx
    styles/tokens.css  base.css
    i18n/en.ts  vi.ts  index.ts            t(), useT()
    domain/
      types.ts          all entity types (doc 04 §1)
      substances.ts     names, presets (doc 04 §2)
      time.ts           Vietnam-time helpers
      status.ts         parseStatusMessage, replyFor, displayStatus, statusLine
      lunar.ts          lunarDay, isChayDay
      diet.ts           dietFit
      orderCard.ts      buildOrderCard, buildDietQuestion
      catalog.ts        normalise, searchDishes, rotateStalls, filterDishes
      booking.ts        validateBooking
    data/stalls.ts  dishes.ts  guide.ts
    state/storage.ts  stores.ts  useNow.ts
    ui/                 shared components (doc 05 §4), one file each + ui.css
    screens/visitor/    Welcome, Home, Explore, StallPage, DishPage, OrderPage,
                        VendorCardPage, DietCardPage, TourPage, TourRequestPage,
                        SavedPage, GuidePage, SettingsPage, ReportSheet
    screens/sim/VendorSim.tsx
    screens/admin/AdminStalls.tsx  AdminCorrections.tsx  AdminBookings.tsx
```

Tests sit next to the file they test as `*.test.ts(x)`.

---

### Task 1: Project scaffold, tokens, shell, i18n

**Files:**
- Create: `.gitignore`, `app/` (Vite scaffold), `app/vite.config.ts`, `app/src/styles/tokens.css`, `app/src/styles/base.css`, `app/src/i18n/{en,vi,index}.ts`, `app/src/routes.tsx`, `app/src/App.tsx`, `app/src/ui/BottomNav.tsx`, `app/src/test-setup.ts`
- Test: `app/src/App.test.tsx`

**Interfaces:**
- Produces: `t(lang: Lang, key: keyof typeof en, vars?: Record<string, string | number>): string`; `useT(): (key, vars?) => string` (reads language from the settings store once Task 7 exists; until then defaults to `'en'`); `<BottomNav />`; route table with a placeholder element for every path in doc 03 §1; npm scripts `dev`, `build`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`).

- [ ] **Step 1: Scaffold**

```bash
git init
npm create vite@latest app -- --template react-ts
cd app
npm install react-router-dom zustand lucide-react @fontsource/be-vietnam-pro
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Add `.gitignore` at the repo root with `node_modules`, `dist`, `test-results`, `playwright-report`. In `vite.config.ts` set `test: { environment: 'jsdom', setupFiles: './src/test-setup.ts', globals: true, exclude: ['e2e/**', 'node_modules/**'] }`; `test-setup.ts` imports `@testing-library/jest-dom/vitest`. Delete the template's demo component, assets and CSS.

- [ ] **Step 2: Write the failing test** — `app/src/App.test.tsx`

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

test('shell shows the five tabs in order', () => {
  render(<MemoryRouter initialEntries={['/explore']}><App /></MemoryRouter>);
  const labels = screen.getAllByRole('link').map((a) => a.textContent);
  expect(labels).toEqual(['Home', 'Explore', 'Order', 'Tour', 'Saved']);
  expect(screen.getByRole('link', { name: 'Explore' })).toHaveAttribute('aria-current', 'page');
});

test('card screens have no bottom bar', () => {
  render(<MemoryRouter initialEntries={['/order/card']}><App /></MemoryRouter>);
  expect(screen.queryByRole('navigation')).toBeNull();
});
```

- [ ] **Step 3: Run it** — `npm test` → FAIL (App has no tabs).

- [ ] **Step 4: Implement**
  - `tokens.css`: every token of doc 05 §1–§3 as custom properties on `:root`; `[data-sun="true"]` overrides; `[data-text="large"]{font-size:115%}`, `[data-text="larger"]{font-size:130%}`.
  - `base.css`: Be Vietnam Pro imports (400, 500, 700, 800), reset, body on `--bg`, `.screen` max-width 480px centred, padding 16, bottom padding for the bar.
  - `i18n`: `en.ts` is the key source (`export const en = {...} as const`); `vi.ts` is typed `Record<keyof typeof en, string>` so a missing Vietnamese key fails `typecheck`. `{name}` placeholders are replaced from `vars`.
  - `routes.tsx`: all paths of doc 03 §1. `App.tsx` renders routes and `<BottomNav />` only on `/`, `/explore`, `/order`, `/tour`, `/saved`. `App` does not create its own router (tests wrap it); `main.tsx` wraps it in `BrowserRouter`.

- [ ] **Step 5: Run** — `npm test` → PASS; `npm run typecheck` → no errors.

- [ ] **Step 6: Commit** — `git add -A && git commit -m "chore: scaffold StreetBite prototype shell"`

---

### Task 2: Domain types and seed data

**Files:**
- Create: `app/src/domain/types.ts`, `app/src/domain/substances.ts`, `app/src/data/stalls.ts`, `app/src/data/dishes.ts`, `app/src/data/guide.ts`
- Test: `app/src/data/seed.test.ts`

**Interfaces:**
- Produces: every type in doc 04 §1, exported from `types.ts` under the same names. `substances.ts`: `SUBSTANCES: Record<Substance, Bilingual>`, `AVOID_OPTIONS: Substance[]`, `ALLERGY_OPTIONS: Substance[]`, `PRESETS: Record<'vegetarian' | 'vegan' | 'no_pork', Substance[]>` (doc 04 §2). Data: `STALLS: Stall[]`, `DISHES: Dish[]`, `stallById(id): Stall | undefined`, `dishById(id): Dish | undefined`, `dishesOfStall(stallId): Dish[]`; `GUIDE: { atTheStall: Bilingual[]; goodGuest: Bilingual[] }` (doc 04 §7).

- [ ] **Step 1: Write the failing test**

```ts
import { STALLS, stallById } from './stalls';
import { DISHES } from './dishes';
import { PRESETS, SUBSTANCES } from '../domain/substances';

test('seed matches the spec tables', () => {
  expect(STALLS.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 7, 11, 15]);
  expect(DISHES).toHaveLength(12);
  expect(stallById('s01')).toMatchObject({
    name: 'Phở Cô Hồng', ownerTerm: 'cô', allowOwnerPhotos: false,
    pattern: { opens: '05:00', usuallyEndsBy: '11:30', untilSoldOut: true }, busyHours: [6, 7],
  });
  expect(stallById('s03')!.dataConfirmedOn).toBe('2026-10-01');
});

test('data invariants hold', () => {
  for (const d of DISHES) {
    expect(stallById(d.stallId)).toBeDefined();
    expect(d.price.min).toBeLessThanOrEqual(d.price.max);
    expect(d.removable.every((s) => d.contains.includes(s))).toBe(true);
    expect(d.contains.some((s) => d.mayContain.includes(s))).toBe(false);
    if (d.contains.includes('pork')) expect(d.contains).toContain('meat');
    expect(new Set(d.options.map((o) => o.id)).size).toBe(d.options.length);
    expect(d.ingredients.length).toBeGreaterThanOrEqual(3);
    expect(d.howToEat.length).toBeGreaterThanOrEqual(2);
  }
});

test('only xoi-xeo is unconfirmed; pho-chay is lunar', () => {
  expect(DISHES.filter((d) => !d.vendorConfirmedOn).map((d) => d.id)).toEqual(['xoi-xeo']);
  expect(DISHES.find((d) => d.id === 'pho-chay')!.availability).toBe('lunar_1_15');
});

test('presets and names', () => {
  expect(PRESETS.vegetarian).toEqual(['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce']);
  expect(PRESETS.vegan).toEqual([...PRESETS.vegetarian, 'egg', 'dairy']);
  expect(SUBSTANCES.peanut.vi).toBe('đậu phộng (lạc)');
});
```

- [ ] **Step 2: Run** — `npm test -- seed` → FAIL (modules missing).
- [ ] **Step 3: Implement** the types and data exactly from doc 04 §1, §2, §7, §8. Option ids are the Vietnamese text slugged without diacritics (`khong-hanh`, `it-cay`, `khong-cay`, `khong-pate`, `nhieu-rau`, `it-banh`, `khong-hanh-phi`, `it-com`, `it-ngot`, `it-da`, `khong-da`). Write `desc`, `ingredients`, `howToEat` for each dish; ingredients must agree with `contains` (e.g. phở bò lists "xương bò / beef bones" and "nước mắm / fish sauce").
- [ ] **Step 4: Run** — `npm test -- seed` → PASS; `npm run typecheck` clean.
- [ ] **Step 5: Commit** — `git commit -am "feat: domain types and seed data for 8 stalls"` (after `git add -A`)

---

### Task 3: Vietnam time, vendor messages, status display

**Files:**
- Create: `app/src/domain/time.ts`, `app/src/domain/status.ts`
- Test: `app/src/domain/status.test.ts`

**Interfaces:**
- Consumes: `Stall`, `StallStatus`, `StatusUpdate`, `Lang` from Task 2.
- Produces:
  - `vnDate(d: Date): string` → `'YYYY-MM-DD'`; `vnTime(d: Date): string` → `'HH:mm'`; `vnMinutes(d: Date): number` (minutes since Vietnamese midnight); `vnEpochDay(d: Date): number` (whole days from 1970-01-01 to the Vietnamese date); `hmToMinutes(hm: string): number`.
  - `type ParsedMessage = { kind: 'status'; status: StallStatus } | { kind: 'correction'; text: string } | { kind: 'unknown' }`
  - `parseStatusMessage(text: string): ParsedMessage`
  - `replyFor(parsed: ParsedMessage, at: Date): string`
  - `type DisplayState = 'open' | 'sold_out' | 'closed' | 'may_be_sold_out' | 'usually_open' | 'usually_closed'`
  - `displayStatus(stall: Stall, latest: StatusUpdate | undefined, now: Date): { state: DisplayState; confirmed: boolean; updatedAt?: string }`
  - `statusLine(lang: Lang, d: ReturnType<typeof displayStatus>): string`
  - `patternSentence(lang: Lang, stall: Stall): string`
  - `isOpenCandidate(state: DisplayState): boolean` — true for `open`, `usually_open`.
  - `latestUpdate(updates: StatusUpdate[], stallId: string): StatusUpdate | undefined` — greatest `at`.

- [ ] **Step 1: Write the failing tests**

```ts
import { stallById } from '../data/stalls';
import { vnDate, vnTime, vnEpochDay } from './time';
import { parseStatusMessage, replyFor, displayStatus, statusLine, patternSentence, isOpenCandidate } from './status';

const s01 = stallById('s01')!;            // 05:00–11:30, until sold out
const at = (iso: string) => new Date(iso); // Vietnam is UTC+7
const upd = (status: 'open' | 'sold_out' | 'closed', iso: string) =>
  ({ stallId: 's01', status, at: iso, source: 'vendor' as const });

test('Vietnam time ignores the device zone', () => {
  const d = at('2026-11-22T17:30:00Z');    // 00:30 on 23 Nov in Vietnam
  expect(vnDate(d)).toBe('2026-11-23');
  expect(vnTime(d)).toBe('00:30');
  expect(vnEpochDay(at('2026-11-23T05:00:00Z'))).toBe(20780);
});

test.each([
  ['1', 'open'], ['Mo hang', 'open'], ['MỞ CỬA', 'open'],
  ['2', 'sold_out'], ['2.', 'sold_out'], ['  Hết hàng. ', 'sold_out'], ['HET', 'sold_out'],
  ['3', 'closed'], ['nghỉ', 'closed'], ['Đóng  cửa', 'closed'],
])('message %j means %s', (text, status) => {
  expect(parseStatusMessage(text)).toEqual({ kind: 'status', status });
});

test('corrections and unknowns', () => {
  expect(parseStatusMessage('Sửa: giá phở 50k')).toEqual({ kind: 'correction', text: 'giá phở 50k' });
  expect(parseStatusMessage('sua gia pho 50k')).toEqual({ kind: 'correction', text: 'gia pho 50k' });
  expect(parseStatusMessage('alo')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('')).toEqual({ kind: 'unknown' });
  expect(parseStatusMessage('12')).toEqual({ kind: 'unknown' });
});

test('replies use the exact copy', () => {
  const t = at('2026-11-23T00:40:00Z');    // 07:40
  expect(replyFor({ kind: 'status', status: 'sold_out' }, t)).toBe('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.');
  expect(replyFor({ kind: 'status', status: 'open' }, t)).toBe('Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3.');
  expect(replyFor({ kind: 'unknown' }, t)).toBe('Chưa hiểu tin nhắn. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ.');
  expect(replyFor({ kind: 'correction', text: 'x' }, t)).toBe('Cảm ơn. Hội sẽ kiểm tra trước khi sửa.');
});

test('status confirmed today', () => {
  const now = at('2026-11-23T01:00:00Z');  // 08:00
  expect(displayStatus(s01, upd('sold_out', '2026-11-23T00:40:00Z'), now))
    .toEqual({ state: 'sold_out', confirmed: true, updatedAt: '07:40' });
  expect(displayStatus(s01, upd('open', '2026-11-22T22:00:00Z'), now))
    .toEqual({ state: 'open', confirmed: true, updatedAt: '05:00' });
});

test('open but past the usual sell-out time', () => {
  const now = at('2026-11-23T04:45:00Z');  // 11:45
  expect(displayStatus(s01, upd('open', '2026-11-22T22:00:00Z'), now).state).toBe('may_be_sold_out');
});

test('no update today falls back to the pattern', () => {
  expect(displayStatus(s01, undefined, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'usually_open', confirmed: false });
  expect(displayStatus(s01, undefined, at('2026-11-23T08:00:00Z')).state).toBe('usually_closed'); // 15:00
  expect(displayStatus(s01, undefined, at('2026-11-23T04:30:00Z')).state).toBe('usually_closed'); // 11:30 exactly
});

test("yesterday's sold-out does not carry over", () => {
  const yesterday = upd('sold_out', '2026-11-22T00:40:00Z');
  expect(displayStatus(s01, yesterday, at('2026-11-23T01:00:00Z'))).toEqual({ state: 'usually_open', confirmed: false });
});

test('"today" is the Vietnamese day, not the UTC day', () => {
  const lateLastNight = upd('closed', '2026-11-22T16:00:00Z'); // 23:00 on 22 Nov, Vietnam
  const now = at('2026-11-22T17:30:00Z');                      // 00:30 on 23 Nov, Vietnam — same UTC day
  expect(displayStatus(s01, lateLastNight, now)).toEqual({ state: 'usually_closed', confirmed: false });
});

test('wording', () => {
  expect(statusLine('en', { state: 'open', confirmed: true, updatedAt: '07:40' })).toBe('Open · updated 07:40');
  expect(statusLine('vi', { state: 'may_be_sold_out', confirmed: true, updatedAt: '05:00' })).toBe('Có thể đã hết · mở lúc 05:00');
  expect(statusLine('en', { state: 'usually_open', confirmed: false })).toBe('Usually open now · not confirmed today');
  expect(patternSentence('en', s01)).toBe('Opens about 05:00, until sold out, usually before 11:30');
  expect(patternSentence('en', stallById('s11')!)).toBe('Usually 07:00–17:00');
  expect(isOpenCandidate('may_be_sold_out')).toBe(false);
});
```

- [ ] **Step 2: Run** — `npm test -- status` → FAIL.
- [ ] **Step 3: Implement `time.ts`** with `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', … })` and `formatToParts`; `hourCycle: 'h23'` so midnight is `00`.
- [ ] **Step 4: Implement `status.ts`** from doc 04 §3 (first match wins, in table order) and §4. Normalisation: `trim → toLowerCase → normalize('NFD') → strip \p{M} → replace đ with d → strip leading/trailing punctuation → collapse spaces`. A correction keeps the original text after the keyword and any `:`/spaces.
- [ ] **Step 5: Run** — `npm test -- status` → PASS.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: Vietnam time, vendor message parser and honest status display"`

---

### Task 4: Diet fit and lunar days

**Files:**
- Create: `app/src/domain/lunar.ts`, `app/src/domain/diet.ts`
- Test: `app/src/domain/diet.test.ts`

**Interfaces:**
- Consumes: `Dish`, `Profile`, `Substance` (Task 2).
- Produces:
  - `lunarDay(d: Date): number` — day of the lunar month in Vietnam time.
  - `isChayDay(d: Date): boolean` — lunar day 1 or 15.
  - `type Fit = 'fits' | 'ask_first' | 'not_for_you'`
  - `type FitReason = 'contains' | 'removable' | 'may_contain' | 'unconfirmed'`
  - `dietFit(dish: Dish, profile: Profile): { fit: Fit; reason?: FitReason; substances: Substance[] }`
  - `isProfileEmpty(profile: Profile): boolean`
  - `avoided(profile: Profile): Substance[]` — union without duplicates, in `Substance` declaration order.
  - `isSoldToday(dish: Dish, now: Date): boolean` — false only for `lunar_1_15` on a non-chay day.

- [ ] **Step 1: Write the failing tests**

```ts
import { dishById } from '../data/dishes';
import { PRESETS } from './substances';
import { dietFit, isProfileEmpty, isSoldToday } from './diet';
import { lunarDay, isChayDay } from './lunar';

const veg = { preset: 'vegetarian' as const, avoid: PRESETS.vegetarian, allergies: [] };
const peanut = { avoid: [], allergies: ['peanut' as const] };
const dish = (id: string) => dishById(id)!;

test('spec acceptance table (doc 04 §8)', () => {
  expect(dietFit(dish('pho-bo'), veg)).toEqual({ fit: 'not_for_you', reason: 'contains', substances: ['meat', 'bone_broth', 'fish_sauce'] });
  expect(dietFit(dish('com-chay'), veg)).toEqual({ fit: 'fits', substances: [] });
  expect(dietFit(dish('banh-mi-chay'), veg)).toEqual({ fit: 'ask_first', reason: 'may_contain', substances: ['meat'] });
  expect(dietFit(dish('xoi-xeo'), veg)).toEqual({ fit: 'ask_first', reason: 'unconfirmed', substances: [] });
  expect(dietFit(dish('bun-cha'), peanut).fit).toBe('fits');
  expect(dietFit(dish('che-bon-mua'), peanut)).toEqual({ fit: 'ask_first', reason: 'may_contain', substances: ['peanut'] });
  expect(dietFit(dish('banh-cuon'), { avoid: ['fish_sauce'], allergies: [] }))
    .toEqual({ fit: 'ask_first', reason: 'removable', substances: ['fish_sauce'] });
});

test('one non-removable hit outweighs a removable one', () => {
  const r = dietFit(dish('banh-cuon'), { avoid: ['fish_sauce', 'pork'], allergies: [] });
  expect(r.fit).toBe('not_for_you');
  expect(r.substances).toEqual(['pork', 'fish_sauce']);
});

test('an unconfirmed dish is never "fits", even with nothing to avoid', () => {
  const empty = { avoid: [], allergies: [] };
  expect(isProfileEmpty(empty)).toBe(true);
  expect(dietFit(dish('xoi-xeo'), empty).fit).toBe('ask_first');
  const halfConfirmed = { ...dish('com-chay'), associationVerifiedOn: undefined };
  expect(dietFit(halfConfirmed, veg)).toEqual({ fit: 'ask_first', reason: 'unconfirmed', substances: [] });
});

test('lunar days', () => {
  expect(lunarDay(new Date('2026-02-17T05:00:00Z'))).toBe(1);   // Tết 2026
  expect(lunarDay(new Date('2026-09-25T05:00:00Z'))).toBe(15);  // Mid-Autumn 2026
  expect(isChayDay(new Date('2026-09-25T05:00:00Z'))).toBe(true);
  expect(isChayDay(new Date('2026-09-26T05:00:00Z'))).toBe(false);
  expect(isSoldToday(dish('pho-chay'), new Date('2026-09-26T05:00:00Z'))).toBe(false);
  expect(isSoldToday(dish('pho-chay'), new Date('2026-09-25T05:00:00Z'))).toBe(true);
  expect(isSoldToday(dish('pho-bo'), new Date('2026-09-26T05:00:00Z'))).toBe(true);
});
```

- [ ] **Step 2: Run** — `npm test -- diet` → FAIL.
- [ ] **Step 3: Implement `lunar.ts`** with `new Intl.DateTimeFormat('en-u-ca-chinese', { day: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).formatToParts(d)` and the `day` part. This is an approximation: the runtime's Chinese calendar can be a day off when a new moon falls close to midnight (it reports Tết 2027, 6 Feb, as day 30). Say so in a comment; the MVP replaces it with a table of dates checked by the association (see `docs/roadmap.md`).
- [ ] **Step 4: Implement `diet.ts`** from doc 04 §5, first match wins. `substances` lists the hits in `Substance` declaration order; for rule 1 it lists every hit in `contains`, removable or not.
- [ ] **Step 5: Run** — `npm test -- diet` → PASS.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: diet fit rules and lunar chay days"`

---

### Task 5: Order card and diet question wording

**Files:**
- Create: `app/src/domain/orderCard.ts`
- Test: `app/src/domain/orderCard.test.ts`

**Interfaces:**
- Consumes: `Stall`, `Dish`, `OrderLine`, `Profile`; `SUBSTANCES`; `avoided` (Task 4).
- Produces:
  - `selfTerm(ownerTerm: OwnerTerm): 'cháu' | 'em'`
  - `interface OrderCard { greeting: string; items: { text: string; note?: string }[]; warnings: { title: string; body: string }[]; dietLine?: string; thanks: string; english: string }`
  - `buildOrderCard(stall: Stall, lines: OrderLine[], dishes: Dish[], profile: Profile): OrderCard`
  - `buildDietQuestion(stall: Stall, dish: Dish, profile: Profile): { question: string; english: string }`
  - `orderTotal(lines: OrderLine[], dishes: Dish[]): { min: number; max: number }`

- [ ] **Step 1: Write the failing tests**

```ts
import { stallById } from '../data/stalls';
import { DISHES, dishById } from '../data/dishes';
import { PRESETS } from './substances';
import { buildOrderCard, buildDietQuestion, orderTotal, selfTerm } from './orderCard';

test('card for an older vendor, with an allergy', () => {
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'bun-cha', qty: 2, optionIds: ['khong-hanh'] }], DISHES,
    { avoid: [], allergies: ['peanut'] });
  expect(card.greeting).toBe('Cô ơi, cho cháu:');
  expect(card.items).toEqual([{ text: '2 × Bún chả', note: '(không hành)' }]);
  expect(card.warnings).toEqual([{ title: 'CHÁU BỊ DỊ ỨNG ĐẬU PHỘNG (LẠC)', body: 'Xin đừng cho đậu phộng (lạc) vào món của cháu.' }]);
  expect(card.dietLine).toBeUndefined();
  expect(card.thanks).toBe('Cháu cảm ơn cô ạ');
  expect(card.english).toBe("Excuse me, I'd like 2 Bún chả (no onion). I'm allergic to peanuts. Thank you!");
});

test('card for a younger vendor, vegetarian, several lines', () => {
  const card = buildOrderCard(stallById('s02')!, [
    { dishId: 'banh-mi-chay', qty: 1, optionIds: ['it-cay', 'nhieu-rau'] },
    { dishId: 'banh-mi-chay', qty: 1, optionIds: [] },
  ], DISHES, { preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
  expect(card.greeting).toBe('Anh ơi, cho em:');
  expect(card.items).toEqual([{ text: '1 × Bánh mì chay', note: '(ít cay, nhiều rau)' }, { text: '1 × Bánh mì chay' }]);
  expect(card.warnings).toEqual([]);
  expect(card.dietLine).toBe('Em không ăn: thịt, thịt lợn, cá, tôm cua, nước xương, nước mắm.');
  expect(card.thanks).toBe('Em cảm ơn anh ạ');
});

test('self term', () => {
  expect((['cô', 'chú', 'bác', 'bà'] as const).map(selfTerm)).toEqual(['cháu', 'cháu', 'cháu', 'cháu']);
  expect((['anh', 'chị'] as const).map(selfTerm)).toEqual(['em', 'em']);
});

test('diet question names only what is in doubt', () => {
  const veg = { avoid: PRESETS.vegetarian, allergies: [] };
  expect(buildDietQuestion(stallById('s02')!, dishById('banh-mi-chay')!, veg).question)
    .toBe('Anh ơi, món Bánh mì chay có thịt không ạ?');
  expect(buildDietQuestion(stallById('s04')!, dishById('banh-cuon')!, { avoid: ['fish_sauce'], allergies: ['shellfish'] }).question)
    .toBe('Cô ơi, món Bánh cuốn nhân thịt có tôm cua hoặc nước mắm không ạ?');
});

test('an unconfirmed dish asks about everything avoided', () => {
  expect(buildDietQuestion(stallById('s03')!, dishById('xoi-xeo')!, { avoid: ['meat', 'pork'], allergies: ['peanut'] }).question)
    .toBe('Bà ơi, món Xôi xéo có thịt, thịt lợn hoặc đậu phộng (lạc) không ạ?');
});

test('total and unknown ids', () => {
  expect(orderTotal([{ dishId: 'bun-cha', qty: 2, optionIds: [] }], DISHES)).toEqual({ min: 70, max: 80 });
  const card = buildOrderCard(stallById('s07')!, [{ dishId: 'gone', qty: 1, optionIds: [] }, { dishId: 'bun-cha', qty: 1, optionIds: ['gone'] }], DISHES, { avoid: [], allergies: [] });
  expect(card.items).toEqual([{ text: '1 × Bún chả' }]);
});
```

- [ ] **Step 2: Run** — `npm test -- orderCard` → FAIL.
- [ ] **Step 3: Implement** from doc 04 §6. Upper-casing uses `toLocaleUpperCase('vi')`. Substance lists follow `Substance` declaration order. Lines whose dish is unknown, and option ids the dish does not have, are skipped.
- [ ] **Step 4: Run** — `npm test -- orderCard` → PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: show-to-vendor card and diet question wording"`

---

### Task 6: Catalog (search, filters, fair order) and booking validation

**Files:**
- Create: `app/src/domain/catalog.ts`, `app/src/domain/booking.ts`
- Test: `app/src/domain/catalog.test.ts`, `app/src/domain/booking.test.ts`

**Interfaces:**
- Consumes: `vnEpochDay`, `vnDate` (Task 3); `dietFit`, `isProfileEmpty` (Task 4); `displayStatus`, `isOpenCandidate`, `latestUpdate` (Task 3).
- Produces:
  - `normalise(text: string): string` — lower-case, no diacritics, `đ → d`, single spaces.
  - `searchDishes(query: string, dishes: Dish[]): Dish[]` — matches `nameVi`, `desc.en`, `desc.vi`, ingredient names; dishes matching on `nameVi` come first, each group in seed order; empty query returns all.
  - `rotateStalls(stalls: Stall[], now: Date): Stall[]` — sorts by `number`, then rotates left by `vnEpochDay(now) % stalls.length`.
  - `interface Filters { openNow: boolean; fitsMe: boolean; under50: boolean }`
  - `filterDishes(dishes: Dish[], f: Filters, ctx: { profile: Profile; stalls: Stall[]; updates: StatusUpdate[]; now: Date }): Dish[]` — `fitsMe` keeps `fits` and `ask_first` (ignored when the profile is empty); `under50` keeps `price.max ≤ 50`; `openNow` keeps dishes whose stall `isOpenCandidate` and which `isSoldToday`.
  - `type BookingInput = Pick<BookingRequest, 'date' | 'slot' | 'groupSize' | 'contactName' | 'contact' | 'dietNote'>`
  - `validateBooking(input: Partial<BookingInput>, now: Date): Partial<Record<'date' | 'slot' | 'groupSize' | 'contactName' | 'contact', string>>` — values are i18n keys `err.date`, `err.slot`, `err.groupSize`, `err.contactName`, `err.contact` (English text in doc 04 §6).

- [ ] **Step 1: Write the failing tests**

```ts
// catalog.test.ts
import { STALLS } from '../data/stalls';
import { DISHES } from '../data/dishes';
import { PRESETS } from './substances';
import { normalise, searchDishes, rotateStalls, filterDishes } from './catalog';

const ids = (ds: { id: string }[]) => ds.map((d) => d.id);
const now = new Date('2026-11-23T01:00:00Z'); // 08:00 Vietnam
const veg = { avoid: PRESETS.vegetarian, allergies: [] };
const none = { openNow: false, fitsMe: false, under50: false };

test('search ignores diacritics and case', () => {
  expect(normalise('  Phở  BÒ ')).toBe('pho bo');
  expect(normalise('Chè đậu đen')).toBe('che dau den');
  expect(ids(searchDishes('pho', DISHES)).slice(0, 3)).toEqual(['pho-bo', 'pho-ga', 'pho-chay']); // name matches come first
  expect(ids(searchDishes('BÁNH MÌ', DISHES))).toEqual(['banh-mi-thap-cam', 'banh-mi-chay']);
  expect(searchDishes('', DISHES)).toHaveLength(12);
  expect(searchDishes('zzz', DISHES)).toEqual([]);
});

test('fair order rotates one place per day', () => {
  expect(rotateStalls(STALLS, new Date('2026-11-23T05:00:00Z')).map((s) => s.number)).toEqual([5, 7, 11, 15, 1, 2, 3, 4]);
  expect(rotateStalls(STALLS, new Date('2026-11-24T05:00:00Z')).map((s) => s.number)).toEqual([7, 11, 15, 1, 2, 3, 4, 5]);
  expect(rotateStalls([], now)).toEqual([]);
});

test('filters', () => {
  const ctx = { profile: veg, stalls: STALLS, updates: [], now };
  expect(ids(filterDishes(DISHES, { ...none, under50: true }, ctx))).not.toContain('pho-bo');
  const fits = ids(filterDishes(DISHES, { ...none, fitsMe: true }, ctx));
  expect(fits).toEqual(expect.arrayContaining(['com-chay', 'banh-mi-chay', 'xoi-xeo']));
  expect(fits).not.toContain('pho-bo');
  // 08:00: s01–s04 and s11 usually open; s05, s07, s15 not yet
  const open = ids(filterDishes(DISHES, { ...none, openNow: true }, ctx));
  expect(open).toEqual(expect.arrayContaining(['pho-bo', 'banh-mi-chay', 'xoi-xeo', 'banh-cuon', 'ca-phe-trung']));
  expect(open).not.toContain('com-chay');
  // a sold-out message today removes the stall's dishes
  const soldOut = [{ stallId: 's01', status: 'sold_out' as const, at: '2026-11-23T00:40:00Z', source: 'vendor' as const }];
  expect(ids(filterDishes(DISHES, { ...none, openNow: true }, { ...ctx, updates: soldOut }))).not.toContain('pho-bo');
  // empty profile: "fits me" changes nothing
  expect(filterDishes(DISHES, { ...none, fitsMe: true }, { ...ctx, profile: { avoid: [], allergies: [] } })).toHaveLength(12);
});
```

```ts
// booking.test.ts
import { validateBooking } from './booking';
const now = new Date('2026-11-23T01:00:00Z'); // 23 Nov, Vietnam
const ok = { date: '2026-11-24', slot: '08:30' as const, groupSize: 6, contactName: 'Mai', contact: '+84901234567', dietNote: '' };

test('a complete request has no errors', () => expect(validateBooking(ok, now)).toEqual({}));

test('each rule', () => {
  expect(validateBooking({ ...ok, date: '2026-11-23' }, now)).toEqual({ date: 'err.date' });     // today
  expect(validateBooking({ ...ok, date: '2027-01-23' }, now)).toEqual({ date: 'err.date' });     // 61 days ahead
  expect(validateBooking({ ...ok, date: '2027-01-22' }, now)).toEqual({});                       // 60 days ahead
  expect(validateBooking({ ...ok, date: 'soon' }, now)).toEqual({ date: 'err.date' });
  expect(validateBooking({ ...ok, groupSize: 0 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, groupSize: 13 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, groupSize: 2.5 }, now)).toEqual({ groupSize: 'err.groupSize' });
  expect(validateBooking({ ...ok, contactName: '   ' }, now)).toEqual({ contactName: 'err.contactName' });
  expect(validateBooking({ ...ok, contact: 'a@b.co' }, now)).toEqual({});
  expect(validateBooking({ ...ok, contact: '12345' }, now)).toEqual({ contact: 'err.contact' });
  expect(validateBooking({}, now)).toEqual({ date: 'err.date', slot: 'err.slot', groupSize: 'err.groupSize', contactName: 'err.contactName', contact: 'err.contact' });
});
```

- [ ] **Step 2: Run** — `npm test -- catalog booking` → FAIL.
- [ ] **Step 3: Implement** `catalog.ts` and `booking.ts`. `status.ts` should now import `normalise` from `catalog.ts` rather than keep its own copy (punctuation stripping stays in `status.ts`). Add the five `err.*` keys to `en.ts`/`vi.ts`.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: search, filters, fair rotation and tour request validation"`

---

### Task 7: Stores, persistence, demo clock

**Files:**
- Create: `app/src/state/storage.ts`, `app/src/state/stores.ts`, `app/src/state/useNow.ts`
- Modify: `app/src/i18n/index.ts` (`useT` reads `useSettings().lang`), `app/src/App.tsx` (applies `data-sun`, `data-text`, `lang` to `<html>`)
- Test: `app/src/state/stores.test.ts`

**Interfaces:**
- Consumes: types (Task 2), `parseStatusMessage`, `replyFor` (Task 3), `validateBooking` (Task 6).
- Produces:
  - `readJson<T>(key: string, fallback: T, isValid: (v: unknown) => v is T): T`; `writeJson(key: string, value: unknown): void` — both swallow storage errors.
  - `useSettings`: state `{ lang, textSize, sunMode, onboarded, demoNow }` (doc 04 §9); actions `setLang`, `setTextSize`, `setSunMode`, `setOnboarded`, `setDemoNow(iso: string | null)`.
  - `useProfile`: `{ profile: Profile }`; `setProfile(p: Profile)`.
  - `useSaved`: `{ ids: string[] }`; `toggle(stallId)`; `isSaved(stallId)`.
  - `useOrder`: `{ stallId: string | null; lines: OrderLine[] }`; `add(dish: Dish): 'added' | 'other_stall'` (same dish increments qty, capped at 9); `replaceWith(dish: Dish)`; `setQty(dishId, qty)` (0 removes; clamped 0–9); `toggleOption(dishId, optionId)`; `clear()`; `count(): number` (sum of qty).
  - `useService`: `{ updates: StatusUpdate[]; corrections: Correction[]; bookings: BookingRequest[] }`; `receiveMessage(stallId: string, text: string, at: Date): string` (applies a status or queues a `regular` correction, returns the reply); `reportWrongInfo(stallId: string, dishId: string | undefined, text: string, at: Date): void` (`visitor` correction; text trimmed, cut to 280 characters, ignored if blank); `resolveCorrection(id, 'approved' | 'rejected')`; `submitBooking(input: BookingInput, at: Date): BookingRequest`; `resolveBooking(id, 'confirmed' | 'declined')`; `reset()`.
  - `resetAllStores(): void` — for tests and "Reset demo data".
  - `useNow(): Date` — `demoNow` if set, else the real time, refreshed every 30 s.
  - Storage keys exactly as doc 04 §9. Ids: `crypto.randomUUID()`.

- [ ] **Step 1: Write the failing tests**

```ts
import { beforeEach, expect, test, vi } from 'vitest';
import { dishById } from '../data/dishes';
import { readJson } from './storage';
import { useOrder, useService, useSaved, resetAllStores } from './stores';

beforeEach(() => { localStorage.clear(); resetAllStores(); });
const t = new Date('2026-11-23T00:40:00Z');

test('a vendor message sets the status and returns the reply', () => {
  const reply = useService.getState().receiveMessage('s02', ' Hết hàng ', t);
  expect(reply).toBe('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.');
  expect(useService.getState().updates).toEqual([{ stallId: 's02', status: 'sold_out', at: t.toISOString(), source: 'vendor' }]);
  expect(JSON.parse(localStorage.getItem('streetbite.v1.statusUpdates')!)).toHaveLength(1);
});

test('unknown messages change nothing; corrections are queued', () => {
  const s = useService.getState();
  expect(s.receiveMessage('s02', 'alo', t)).toMatch(/^Chưa hiểu/);
  expect(useService.getState().updates).toEqual([]);
  s.receiveMessage('s01', 'Sửa: phở bò 50k', t);
  expect(useService.getState().corrections).toMatchObject([{ stallId: 's01', text: 'phở bò 50k', source: 'regular', status: 'pending' }]);
});

test('visitor reports are trimmed, capped and never blank', () => {
  const s = useService.getState();
  s.reportWrongInfo('s01', 'pho-bo', '   ', t);
  s.reportWrongInfo('s01', 'pho-bo', 'x'.repeat(400), t);
  const cs = useService.getState().corrections;
  expect(cs).toHaveLength(1);
  expect(cs[0]).toMatchObject({ source: 'visitor', dishId: 'pho-bo' });
  expect(cs[0].text).toHaveLength(280);
});

test('bookings start pending and can be resolved', () => {
  const b = useService.getState().submitBooking({ date: '2026-11-24', slot: '08:30', groupSize: 6, contactName: 'Mai', contact: 'a@b.co', dietNote: '' }, t);
  expect(b.status).toBe('pending');
  useService.getState().resolveBooking(b.id, 'confirmed');
  expect(useService.getState().bookings[0].status).toBe('confirmed');
});

test('an order belongs to one stall', () => {
  const o = useOrder.getState();
  expect(o.add(dishById('bun-cha')!)).toBe('added');
  expect(o.add(dishById('bun-cha')!)).toBe('added');
  expect(useOrder.getState().lines).toEqual([{ dishId: 'bun-cha', qty: 2, optionIds: [] }]);
  expect(o.add(dishById('pho-bo')!)).toBe('other_stall');
  expect(useOrder.getState().stallId).toBe('s07');
  o.replaceWith(dishById('pho-bo')!);
  expect(useOrder.getState()).toMatchObject({ stallId: 's01', lines: [{ dishId: 'pho-bo', qty: 1, optionIds: [] }] });
  o.setQty('pho-bo', 12);
  expect(useOrder.getState().lines[0].qty).toBe(9);
  o.setQty('pho-bo', 0);
  expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [] });
});

test('malformed storage falls back to defaults', () => {
  localStorage.setItem('streetbite.v1.saved', '{not json');
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
  localStorage.setItem('streetbite.v1.saved', '"a string"');
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
});

test('storage that throws does not break the stores', () => {
  const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
  const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
  expect(() => useSaved.getState().toggle('s01')).not.toThrow();
  expect(useSaved.getState().isSaved('s01')).toBe(true);
  expect(readJson('streetbite.v1.saved', [], Array.isArray)).toEqual([]);
  set.mockRestore(); get.mockRestore();
});
```

- [ ] **Step 2: Run** — `npm test -- stores` → FAIL.
- [ ] **Step 3: Implement.** Each store is created with plain `create()`, initial state from `readJson`, and a `subscribe` that calls `writeJson` — not Zustand's `persist` middleware, so the validation and error handling above stay in our hands.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: persisted stores, service actions and demo clock"`

---

### Task 8: Shared components

**Files:**
- Create: `app/src/ui/{Button,Chip,FitBadge,StatusLine,ConfirmBadge,DishCard,StallRow,BusyChart,Stepper,Sheet,DishArt,ScreenHeader}.tsx`, `app/src/ui/ui.css`
- Test: `app/src/ui/ui.test.tsx`

**Interfaces:**
- Consumes: `displayStatus`, `statusLine`, `latestUpdate` (Task 3); `dietFit`, `isProfileEmpty` (Task 4); stores and `useNow` (Task 7); `useT` (Task 1).
- Produces (props):
  - `<Button variant="primary" | "secondary" | "ok" | "danger-outline" …buttonProps />`
  - `<Chip pressed={boolean} onToggle={() => void}>label</Chip>` — a `button` with `aria-pressed`.
  - `<FitBadge dish={Dish} />` — reads the profile; renders nothing when the profile is empty; with `showReason`, adds the reason sentence of doc 04 §5.
  - `<StatusLine stall={Stall} />` — reads updates and `useNow()`.
  - `<ConfirmBadge dish={Dish} />`
  - `<DishCard dish={Dish} />`, `<StallRow stall={Stall} />` — links to `/dish/:id`, `/stall/:id`.
  - `<BusyChart stall={Stall} />` — caption per doc 05 §4; bars are `aria-hidden`, the caption is the text alternative.
  - `<Stepper value min max onChange label />`
  - `<Sheet open onClose title>children</Sheet>` — `role="dialog"`, `aria-modal`, closes on Escape.
  - `<DishArt dish={Dish} />` — placeholder illustration (bowl, baguette or glass chosen from the stall kind).
  - `<ScreenHeader title back? />`

- [ ] **Step 1: Write the failing tests**

```tsx
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { dishById } from '../data/dishes';
import { stallById } from '../data/stalls';
import { PRESETS } from '../domain/substances';
import { resetAllStores, useProfile, useService, useSettings } from '../state/stores';
import { FitBadge } from './FitBadge';
import { StatusLine } from './StatusLine';
import { BusyChart } from './BusyChart';
import { ConfirmBadge } from './ConfirmBadge';

const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);
beforeEach(() => {
  localStorage.clear(); resetAllStores();
  useSettings.getState().setDemoNow('2026-11-23T01:00:00Z'); // 08:00 Vietnam
});

test('fit badge is hidden without a profile', () => {
  const { container } = wrap(<FitBadge dish={dishById('pho-bo')!} />);
  expect(container).toBeEmptyDOMElement();
});

test('fit badge words the label and the reason', () => {
  useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [] });
  wrap(<><FitBadge dish={dishById('pho-bo')!} showReason /><FitBadge dish={dishById('xoi-xeo')!} showReason /></>);
  expect(screen.getByText('Not for you')).toBeInTheDocument();
  expect(screen.getByText('Contains meat, bone broth, fish sauce')).toBeInTheDocument();
  expect(screen.getByText('Ask first')).toBeInTheDocument();
  expect(screen.getByText('Not confirmed by the vendor yet')).toBeInTheDocument();
});

test('status line follows the stores and the demo clock', async () => {
  wrap(<StatusLine stall={stallById('s01')!} />);
  expect(screen.getByText('Usually open now · not confirmed today')).toBeInTheDocument();
  act(() => { useService.getState().receiveMessage('s01', '2', new Date('2026-11-23T00:40:00Z')); });
  expect(await screen.findByText('Sold out · updated 07:40')).toBeInTheDocument();
});

test('busy chart has a text alternative', () => {
  wrap(<BusyChart stall={stallById('s01')!} />);
  expect(screen.getByText('Usually busy 06:00–08:00 · quieter after 08:00')).toBeInTheDocument();
});

test('confirmation badge', () => {
  wrap(<><ConfirmBadge dish={dishById('pho-bo')!} /><ConfirmBadge dish={dishById('xoi-xeo')!} /></>);
  expect(screen.getByText(/Confirmed by vendor · verified by association · 12 Nov 2026/)).toBeInTheDocument();
  expect(screen.getByText('Not confirmed yet')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** — `npm test -- ui` → FAIL.
- [ ] **Step 3: Implement** the components and `ui.css` per doc 05 §3–§4, using tokens only. Busy caption: the busy block runs from the first busy hour to the last busy hour + 1. Non-contiguous busy hours (s11: 8 and 15) list each block: "Usually busy 08:00–09:00, 15:00–16:00 · quieter after 16:00". Dates are formatted `12 Nov 2026` (en) / `12/11/2026` (vi).
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: shared UI components"`

---

### Task 9: Welcome / Safety Profile (V0) and Settings (V12)

**Files:**
- Create: `app/src/screens/visitor/Welcome.tsx`, `app/src/screens/visitor/SettingsPage.tsx`, `app/src/screens/visitor/visitor.css`, `app/src/test-utils.tsx`
- Modify: `app/src/routes.tsx`, `app/src/App.tsx` (first-launch redirect)
- Test: `app/src/screens/visitor/Welcome.test.tsx`

**Interfaces:**
- Consumes: `PRESETS`, `AVOID_OPTIONS`, `ALLERGY_OPTIONS`, `SUBSTANCES`; `useProfile`, `useSettings`, `resetAllStores`; `selfTerm`-free preview text (use the `cháu` form).
- Produces: `/welcome` and `/settings` screens per doc 03 §3. `/` redirects to `/welcome` while `settings.onboarded` is false.

- [ ] **Step 1: Write the failing tests**

```tsx
test('first launch goes to the Safety Profile; skip does not ask again', async () => {
  renderApp('/');
  expect(screen.getByRole('heading', { name: 'Your Safety Profile' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
  expect(useSettings.getState().onboarded).toBe(true);
  expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: [] });
  expect(screen.queryByRole('heading', { name: 'Your Safety Profile' })).toBeNull();
});

test('vegetarian preset ticks bone broth and fish sauce, and fish sauce can be unticked', async () => {
  renderApp('/welcome');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(screen.getByRole('checkbox', { name: 'bone broth' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'fish sauce' })).toBeChecked();
  await userEvent.click(screen.getByRole('checkbox', { name: 'fish sauce' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'peanuts' }));
  expect(screen.getByText('CHÁU BỊ DỊ ỨNG ĐẬU PHỘNG (LẠC)')).toBeInTheDocument();   // live preview
  await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
  expect(useProfile.getState().profile).toEqual({
    preset: 'vegetarian', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth'], allergies: ['peanut'],
  });
});

test('settings switch language, text size and sun mode on the document', async () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/settings');
  await userEvent.click(screen.getByRole('radio', { name: 'Tiếng Việt' }));
  expect(document.documentElement.lang).toBe('vi');
  await userEvent.click(screen.getByRole('radio', { name: 'Lớn hơn' }));
  expect(document.documentElement.dataset.text).toBe('larger');
  await userEvent.click(screen.getByRole('switch', { name: 'Chế độ nắng' }));
  expect(document.documentElement.dataset.sun).toBe('true');
});
```

- [ ] **Step 2: Run** — `npm test -- Welcome` → FAIL.
- [ ] **Step 3: Implement V0** per doc 03 §3 and doc 04 §2, §7. Opened from the Home chip or Settings it loads the saved profile and "Save" returns to the previous screen. Shellfish and egg appear in both lists; ticking either place sets the same substance in `allergies` if ticked under Allergies, else in `avoid`.
- [ ] **Step 4: Implement V12** per doc 03 §3, including Prototype tools: links to `/sim/vendor` and `/admin`, a `datetime-local` demo clock (interpreted as Vietnam time) with "Use real time", and "Reset demo data" behind a confirmation sheet.
- [ ] **Step 5: Run** — `npm test` → all PASS.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: Safety Profile onboarding and settings"`

---

### Task 10: Home (V1) and Explore (V2)

**Files:**
- Create: `app/src/screens/visitor/Home.tsx`, `app/src/screens/visitor/Explore.tsx`, `app/src/ui/FilterChips.tsx`, `app/src/ui/DistrictMap.tsx`, `app/src/state/useFilters.ts`
- Test: `app/src/screens/visitor/Home.test.tsx`

**Interfaces:**
- Consumes: `filterDishes`, `searchDishes`, `rotateStalls`, `Filters` (Task 6); Task 8 components.
- Produces: `useFilters` store `{ filters: Filters; toggle(key: keyof Filters); clear() }` (not persisted, shared by V1 and V2); `<FilterChips />`; `<DistrictMap stalls={Stall[]} selectedId? onSelect />` — an inline SVG, pins are buttons named `"{name}, {status line}"`.

- [ ] **Step 1: Write the failing tests** (setup: onboarded, demo clock `2026-11-23T01:00:00Z`, vegetarian profile)

```tsx
test('S1: two taps narrow Home to open dishes that fit', async () => {
  renderApp('/');
  expect(screen.getByText('Saved offline · 8 stalls ready without data')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  const dishes = within(screen.getByRole('region', { name: 'Right for now' })).getAllByRole('link');
  expect(dishes.map((a) => a.getAttribute('href'))).toEqual(['/dish/banh-mi-chay', '/dish/xoi-xeo', '/dish/ca-phe-trung']);
});

test('stalls are listed in the fair order of the day', () => {
  renderApp('/');
  const rows = within(screen.getByRole('region', { name: 'Stalls' })).getAllByRole('link');
  expect(rows[0]).toHaveTextContent('Cơm chay Chị Mai');     // 23 Nov 2026 starts at stall 5
  expect(rows).toHaveLength(8);
});

test('no match shows the empty state with a way out', async () => {
  useService.getState().receiveMessage('s02', '3', new Date('2026-11-23T00:00:00Z'));
  useService.getState().receiveMessage('s03', '2', new Date('2026-11-23T00:00:00Z'));
  useService.getState().receiveMessage('s11', '3', new Date('2026-11-23T00:00:00Z'));
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'Fits my diet' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open now' }));
  expect(screen.getByText('Nothing matches right now')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.queryByText('Nothing matches right now')).toBeNull();
});

test('"Fits my diet" is absent without a profile', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/');
  expect(screen.queryByRole('button', { name: 'Fits my diet' })).toBeNull();
});

test('Explore: search lists dishes; map pins carry the status in words', async () => {
  renderApp('/explore');
  await userEvent.type(screen.getByRole('searchbox'), 'banh mi');
  expect(screen.getAllByRole('link', { name: /Bánh mì/ })).toHaveLength(2);
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(screen.getByRole('button', { name: 'Phở Cô Hồng, Usually open now · not confirmed today' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** — `npm test -- Home` → FAIL.
- [ ] **Step 3: Implement V1 and V2** per doc 03 §3. Dishes within "Right for now" keep seed order. "Nearest" in V2 uses `navigator.geolocation` and each stall's `geo`; on refusal or absence it stays on Fair order and shows "Location is off — showing the fair order." Only listed stalls (`listed: true`) are ever shown.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: Home and Explore with filters, fair order and district map"`

---

### Task 11: Stall (V3), Dish (V4), Report sheet (V13), Saved (V10)

**Files:**
- Create: `app/src/screens/visitor/{StallPage,DishPage,ReportSheet,SavedPage,NotFound}.tsx`
- Test: `app/src/screens/visitor/StallDish.test.tsx`

**Interfaces:**
- Consumes: Task 8 components; `useSaved`, `useOrder`, `useService`; `patternSentence`, `isChayDay`, `isSoldToday`.
- Produces: screens for `/stall/:stallId`, `/dish/:dishId`, `/saved`; `<ReportSheet open onClose stallId dishId? />`; `<NotFound />` used for unknown ids and unknown routes.

- [ ] **Step 1: Write the failing tests** (setup as Task 10)

```tsx
test('S2: the dish page answers the diet questions', () => {
  renderApp('/dish/pho-bo');
  expect(screen.getByRole('heading', { name: 'Phở bò' })).toHaveAttribute('lang', 'vi');
  expect(screen.getByText('Say it: fuh baw')).toBeInTheDocument();
  expect(screen.getByText('45–55k · confirmed 12 Nov 2026')).toBeInTheDocument();
  expect(screen.getByText('Not for you')).toBeInTheDocument();
  expect(screen.getByText('Broth: bone broth')).toBeInTheDocument();
  expect(screen.getByText('Fish sauce: yes')).toBeInTheDocument();
});

test('lunar-only dish says today is a chay day', () => {
  renderApp('/dish/pho-chay');                                  // 23 Nov 2026 is the lunar 15th
  expect(screen.getByText('Only on the 1st and 15th of the lunar month — today is one of them')).toBeInTheDocument();
});

test('lunar-only dish says today is not a chay day', () => {
  useSettings.getState().setDemoNow('2026-09-26T05:00:00Z');    // lunar 16th
  renderApp('/dish/pho-chay');
  expect(screen.getByText('Only on the 1st and 15th of the lunar month — today is not one of them')).toBeInTheDocument();
});

test('"Ask the vendor" appears for Ask first', () => {
  renderApp('/dish/banh-mi-chay');
  expect(screen.getByRole('link', { name: 'Ask the vendor' })).toHaveAttribute('href', '/diet-card/banh-mi-chay');
});

test('"Ask the vendor" is absent when the dish fits', () => {
  renderApp('/dish/com-chay');
  expect(screen.getByText('Fits you')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Ask the vendor' })).toBeNull();
});

test('stall page: pattern, extras, photo rule, save and report', async () => {
  renderApp('/stall/s01');
  expect(screen.getByText('Opens about 05:00, until sold out, usually before 11:30')).toBeInTheDocument();
  expect(screen.getByText('Cash only')).toBeInTheDocument();
  expect(screen.getByText(/Wet tissue 2k/)).toBeInTheDocument();
  expect(screen.getByText('No photos of the owner, please')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(useSaved.getState().ids).toEqual(['s01']);
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), 'Phở bò is 60k now');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(useService.getState().corrections).toMatchObject([{ stallId: 's01', source: 'visitor', text: 'Phở bò is 60k now' }]);
  expect(screen.getByText('Thank you. The association checks reports before changing anything.')).toBeInTheDocument();
});

test.each(['/dish/nope', '/stall/nope', '/no/such/page'])('%s shows Not found, not a crash', (path) => {
  renderApp(path);
  expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** — `npm test -- StallDish` → FAIL.
- [ ] **Step 3: Implement** per doc 03 §3. "Broth" line: `bone broth` when `contains` has `bone_broth`, else `no bone broth`. "Fish sauce" line: `yes` when contained and not removable, `in the dipping sauce — can be left out` when removable, `no` otherwise. Share uses `navigator.share` when present, else copies the stall URL and says "Link copied". "Open in Maps" links to `https://www.google.com/maps/dir/?api=1&destination={lat},{lng}&travelmode=walking` and is hidden when `navigator.onLine` is false. "Add to order" calls `useOrder.add`; on `'other_stall'` it opens the confirmation sheet of doc 03 V5 and calls `replaceWith` on confirm.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: stall and dish pages, saved list, private reports"`

---

### Task 12: Order (V5), Show-to-vendor card (V6), Diet question card (V7)

**Files:**
- Create: `app/src/screens/visitor/{OrderPage,VendorCardPage,DietCardPage}.tsx`, `app/src/ui/VendorCard.tsx`
- Modify: `app/src/ui/BottomNav.tsx` (count badge from `useOrder().count()`)
- Test: `app/src/screens/visitor/Order.test.tsx`

**Interfaces:**
- Consumes: `buildOrderCard`, `buildDietQuestion`, `orderTotal` (Task 5); `useOrder`, `useProfile`.
- Produces: `<VendorCard flipped={boolean}>…</VendorCard>` (wrapper with `lang="vi"`, rotates its content 180° when flipped); screens for `/order`, `/order/card`, `/diet-card/:dishId`.

- [ ] **Step 1: Write the failing tests** (setup: onboarded; profile `{ avoid: [], allergies: ['peanut'] }`)

```tsx
test('S3: build an order and show it to the vendor', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  await userEvent.click(screen.getByRole('button', { name: 'Increase Bún chả' }));
  await userEvent.click(screen.getByRole('button', { name: 'no onion' }));
  expect(screen.getByText('70–80k')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Show to vendor' }));
  expect(screen.getByText('Cô ơi, cho cháu:')).toBeInTheDocument();
  expect(screen.getByText('2 × Bún chả')).toBeInTheDocument();
  expect(screen.getByText('(không hành)')).toBeInTheDocument();
  expect(screen.getByText('CHÁU BỊ DỊ ỨNG ĐẬU PHỘNG (LẠC)')).toBeInTheDocument();
  expect(screen.getByText(/Translation helps you communicate/)).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Hết món' }));
  expect(screen.getByText('The vendor says: sold out')).toBeInTheDocument();
});

test('flip turns the vendor area only', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order/card');
  const area = screen.getByTestId('vendor-area');
  expect(area).not.toHaveClass('flipped');
  await userEvent.click(screen.getByRole('button', { name: 'Flip 180°' }));
  expect(area).toHaveClass('flipped');
});

test.each(['/order', '/order/card'])('empty order on %s', (path) => {
  renderApp(path);
  expect(screen.getByText('Your order is empty')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Show to vendor' })).toBeNull();
});

test('diet question card and its two outcomes', async () => {
  renderApp('/diet-card/che-bon-mua');
  expect(screen.getByText('Chị ơi, món Chè bốn mùa có đậu phộng (lạc) không ạ?')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Không' }));
  expect(screen.getByRole('button', { name: 'Add to order' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Ask again' }));
  await userEvent.click(screen.getByRole('button', { name: 'Có' }));
  expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
});
```

- [ ] **Step 2: Run** — `npm test -- Order` → FAIL.
- [ ] **Step 3: Implement** per doc 03 §3 and doc 05 §2 (`--t-vendor-*` sizes, no truncation, `overflow-wrap: anywhere`). Stepper buttons are named "Increase {nameVi}" / "Decrease {nameVi}"; option chips use the English label with `aria-pressed`. V6 answers: `Có` → "The vendor says: yes, coming up"; `Hết món` → "The vendor says: sold out" plus a link back to Explore. Opening `/diet-card/:dishId` with an empty profile shows "Set your Safety Profile first" with a link to `/welcome`.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: order builder and show-to-vendor cards"`

---

### Task 13: Tour (V8, V9) and Guide (V11)

**Files:**
- Create: `app/src/screens/visitor/{TourPage,TourRequestPage,GuidePage}.tsx`
- Test: `app/src/screens/visitor/Tour.test.tsx`

**Interfaces:**
- Consumes: `validateBooking` (Task 6); `useService.submitBooking`, `bookings`; `GUIDE` (Task 2); `useNow`.
- Produces: screens for `/tour`, `/tour/requests/:requestId`, `/guide`.

- [ ] **Step 1: Write the failing tests** (setup: onboarded; demo clock `2026-11-23T01:00:00Z`)

```tsx
test('S8: book for six', async () => {
  renderApp('/tour');
  await userEvent.type(screen.getByLabelText('Date'), '2026-11-28');
  await userEvent.click(screen.getByRole('radio', { name: '08:30' }));
  for (let i = 0; i < 4; i++) await userEvent.click(screen.getByRole('button', { name: 'Increase group size' })); // starts at 2
  await userEvent.type(screen.getByLabelText('Contact name'), 'Linh');
  await userEvent.type(screen.getByLabelText('Phone or e-mail'), '0901234567');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(useService.getState().bookings).toMatchObject([{ date: '2026-11-28', slot: '08:30', groupSize: 6, status: 'pending' }]);
  expect(screen.getByText('Pending')).toBeInTheDocument();
  expect(screen.getByText('The association will confirm by phone or e-mail.')).toBeInTheDocument();
});

test('errors appear next to the fields and nothing is sent', async () => {
  renderApp('/tour');
  await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(screen.getByText('Choose a date from tomorrow up to 60 days ahead.')).toBeInTheDocument();
  expect(screen.getByText('Enter a phone number or e-mail.')).toBeInTheDocument();
  expect(screen.getByLabelText('Date')).toHaveAttribute('aria-invalid', 'true');
  expect(useService.getState().bookings).toEqual([]);
});

test('the request page follows the association’s decision', () => {
  const b = useService.getState().submitBooking({ date: '2026-11-28', slot: '09:30', groupSize: 4, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' }, new Date());
  useService.getState().resolveBooking(b.id, 'declined');
  renderApp(`/tour/requests/${b.id}`);
  expect(screen.getByText('Declined')).toBeInTheDocument();
});

test('guide lists the five stall steps in order', () => {
  renderApp('/guide');
  const steps = within(screen.getByRole('list', { name: 'At the stall' })).getAllByRole('listitem');
  expect(steps).toHaveLength(5);
  expect(steps[0]).toHaveTextContent('Find a free stool and sit down');
  expect(steps[2]).toHaveTextContent('Taste first');
});
```

- [ ] **Step 2: Run** — `npm test -- Tour` → FAIL.
- [ ] **Step 3: Implement** per doc 03 §3. Group size stepper starts at 2, range 1–12. Status sentences: Pending "The association will confirm by phone or e-mail." · Confirmed "See you at {slot} on {date}. Meet at the market gate." · Declined "The association cannot take this group. Try another date." After a successful send, navigate to `/tour/requests/:id`. V8 lists "My requests" newest first.
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: tour requests and stall guide"`

---

### Task 14: Vendor message simulator (SIM1) and association back office (A1–A3)

**Files:**
- Create: `app/src/screens/sim/VendorSim.tsx`, `app/src/screens/admin/{AdminStalls,AdminCorrections,AdminBookings}.tsx`, `app/src/screens/admin/admin.css`
- Test: `app/src/screens/admin/Service.test.tsx`

**Interfaces:**
- Consumes: `useService` (all actions), `displayStatus`, `statusLine('vi', …)`, `latestUpdate`, `vnDate`, `useNow`, `StatusLine`.
- Produces: screens for `/sim/vendor`, `/admin`, `/admin/corrections`, `/admin/bookings`. All text Vietnamese, `lang="vi"` on the screen root.

- [ ] **Step 1: Write the failing tests** (setup: onboarded; demo clock `2026-11-23T00:40:00Z`)

```tsx
test('S5: one key sets the status and shows the reply', async () => {
  renderApp('/sim/vendor');
  await userEvent.selectOptions(screen.getByLabelText('Quán'), 's02');
  await userEvent.click(screen.getByRole('button', { name: '2' }));
  expect(screen.getByText('Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại.')).toBeInTheDocument();
  expect(screen.getByText('Hết hàng · cập nhật 07:40')).toBeInTheDocument();   // how visitors now see it
});

test('S7: a wrong message is fixed by the next one; free text works', async () => {
  renderApp('/sim/vendor');
  await userEvent.click(screen.getByRole('button', { name: '3' }));
  await userEvent.type(screen.getByLabelText('Tin nhắn'), 'mở hàng{Enter}');
  expect(screen.getByText('Đang mở · cập nhật 07:40')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Tin nhắn'), 'alo{Enter}');
  expect(screen.getByText('Chưa hiểu tin nhắn. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ.')).toBeInTheDocument();
});

test('S10: overview flags stale data; corrections and bookings are decided', async () => {
  const s = useService.getState();
  s.receiveMessage('s01', 'Sửa: phở bò 50k', new Date('2026-11-23T00:00:00Z'));
  const b = s.submitBooking({ date: '2026-11-28', slot: '08:30', groupSize: 6, contactName: 'Linh', contact: 'l@x.vn', dietNote: '' }, new Date('2026-11-23T00:00:00Z'));
  renderApp('/admin');
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows[0]).toHaveTextContent('Xôi Bà Lan');           // oldest confirmation first
  expect(rows[0]).toHaveTextContent('Cần kiểm tra');         // 53 days old
  expect(rows[1]).not.toHaveTextContent('Cần kiểm tra');     // 11 days old
  expect(screen.getByRole('link', { name: 'Góp ý sửa (1)' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Góp ý sửa (1)' }));
  await userEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
  expect(useService.getState().corrections[0].status).toBe('approved');
  await userEvent.click(screen.getByRole('link', { name: 'Đặt tour (1)' }));
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
  expect(useService.getState().bookings.find((x) => x.id === b.id)!.status).toBe('confirmed');
});
```

- [ ] **Step 2: Run** — `npm test -- Service` → FAIL.
- [ ] **Step 3: Implement** per doc 03 §3. SIM1 keeps its thread in component state (it is a demo surface); the stall picker defaults to `s01`. A1 is a real `<table>`; "days ago" = `vnEpochDay(now) − vnEpochDay(dataConfirmedOn)`; flag when > 30. A1, A2 and A3 share a sub-navigation with pending counts: "Quán", "Góp ý sửa (n)", "Đặt tour (n)". A2 and A3 show pending items first, then decided ones with their outcome and no buttons; empty lists say "Không có mục nào đang chờ."
- [ ] **Step 4: Run** — `npm test` → all PASS.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "feat: vendor message simulator and association back office"`

---

### Task 15: Offline install, end-to-end scenarios, accessibility

**Files:**
- Create: `app/playwright.config.ts`, `app/e2e/scenarios.spec.ts`, `app/public/icon-192.png`, `app/public/icon-512.png`, `README.md`
- Modify: `app/vite.config.ts` (PWA), `app/index.html` (theme colour, viewport, title), `app/package.json` (script `e2e`)

**Interfaces:**
- Consumes: the finished app.
- Produces: `npm run build` emits a service worker that precaches every built asset; `npm run e2e` runs Playwright against `vite preview` on a 390 × 844 viewport.

- [ ] **Step 1: Install**

```bash
cd app
npm install -D vite-plugin-pwa @playwright/test @axe-core/playwright
npx playwright install chromium
```

- [ ] **Step 2: Write the failing e2e tests** — `e2e/scenarios.spec.ts`. Each test starts from a clean context, sets the demo clock through Settings → Prototype tools to `2026-11-23 08:00`, and uses only roles and visible text.

```ts
test('S1→S3: vegetarian finds an open dish and shows the card', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Vegetarian' }).click();
  await page.getByRole('button', { name: 'Save my profile' }).click();
  await setDemoClock(page, '2026-11-23T08:00');
  await page.getByRole('button', { name: 'Fits my diet' }).click();
  await page.getByRole('button', { name: 'Open now' }).click();
  await page.getByRole('link', { name: /Bánh mì chay/ }).click();
  await expect(page.getByText('Ask first')).toBeVisible();
  await page.getByRole('button', { name: 'Add to order' }).click();
  await page.getByRole('link', { name: 'Order' }).click();
  await page.getByRole('link', { name: 'Show to vendor' }).click();
  await expect(page.getByText('Anh ơi, cho em:')).toBeVisible();
  await expect(page.getByText('Em không ăn: thịt, thịt lợn, cá, tôm cua, nước xương, nước mắm.')).toBeVisible();
});

test('S5: a vendor message changes what the visitor sees', async ({ page }) => { /* skip profile; SIM1 → stall s01 → "2"; go to /stall/s01; expect "Sold out · updated 08:00" */ });
test('S8: tour request reaches the back office and comes back confirmed', async ({ page }) => { /* fill V8; /admin/bookings → Xác nhận; request page shows "Confirmed" */ });
test('S6: after one visit the app works offline', async ({ page, context }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Saved offline · 8 stalls ready without data')).toBeVisible();
  await page.goto('/dish/pho-bo');
  await expect(page.getByRole('heading', { name: 'Phở bò' })).toBeVisible();
});

for (const path of ['/', '/explore', '/stall/s01', '/dish/pho-bo', '/order/card', '/tour', '/guide', '/settings', '/admin'])
  test(`no accessibility violations on ${path}`, async ({ page }) => {
    /* onboard with Skip, add bun-cha to the order, goto(path), then: */
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });

test('sun mode keeps contrast', async ({ page }) => { /* turn on Sun mode in Settings, run the same axe check on '/' and '/dish/pho-bo' */ });
```

Write the three commented bodies out in full in the same style; `setDemoClock` is a helper in the spec file.

- [ ] **Step 3: Run** — `npm run build && npm run e2e` → FAIL (no service worker; possible axe violations).
- [ ] **Step 4: Implement.** `VitePWA({ registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], navigateFallback: '/index.html' }, manifest: { name: 'StreetBite', short_name: 'StreetBite', display: 'standalone', theme_color: '#D4241C', background_color: '#F5F4EF', icons: [192, 512] } })`. Icons: a white bowl on `#D4241C`. `playwright.config.ts`: `webServer: { command: 'npm run preview -- --port 4173', port: 4173 }`, `use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 } }`, Chromium only. Fix every axe violation in the components, not by disabling rules.
- [ ] **Step 5: Run** — `npm test && npm run typecheck && npm run build && npm run e2e` → all PASS.
- [ ] **Step 6: Check the data budget (NFR-05).** Run `npm run build` and read Vite's size report: the sum of gzip sizes for JS, CSS and the four font weights (Vietnamese + Latin subsets only) must be under 2 MB. If the fonts exceed it, import only the `vietnamese` and `latin` subset CSS files from `@fontsource/be-vietnam-pro`.
- [ ] **Step 7: Write `README.md`** at the repo root: what the prototype is, `npm install`, `npm run dev`, `npm test`, `npm run e2e`, how to open it on a phone on the same Wi-Fi (`npm run dev -- --host`), the demo clock, and a demo script that walks S1 → S3 → S5 → S8 → S10.
- [ ] **Step 8: Commit** — `git add -A && git commit -m "feat: offline install, end-to-end scenarios and accessibility checks"`

---

## Requirement coverage

| Requirement | Task |
|---|---|
| FR-01, FR-02, FR-20, FR-21 | 9 |
| FR-03, FR-04, FR-06, FR-23 | 6, 10 |
| FR-05, FR-30–FR-33 | 3, 8, 14 |
| FR-07–FR-10, FR-14–FR-18, FR-35 | 4, 8, 11 |
| FR-11–FR-13 | 5, 12 |
| FR-19 | 6, 13 |
| FR-22, NFR-01–NFR-05 | 1, 8, 15 |
| FR-40–FR-42, FR-50 | 7, 14 |
| NFR-06 | 3 |
| NFR-07, NFR-08 | 2, 12, 14 |
| FR-24, FR-25, FR-34, FR-43–FR-45 | MVP — see `docs/roadmap.md` |
