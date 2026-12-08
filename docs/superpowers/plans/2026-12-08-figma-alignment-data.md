# Figma Alignment, Stage 1 (Data) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the ten Figma screens the data, endpoints and local state they need, without changing any screen.

**Architecture:** New stall and dish fields are optional JSON keys read with fallbacks (stalls and dishes are JSON documents in D1, so only the card-view counter needs a migration). Business rules live in pure functions under `app/src/domain/`, tested without D1. The server adds one table, two endpoints, a settings reader and a dashboard in the admin overview. The order store gains notes and a tip.

**Tech Stack:** TypeScript, Vitest, Hono on Cloudflare Pages Functions, D1, Zustand. Server tests use `makeTestEnv` / `call` from `app/server/testing.ts`.

**Spec:** `docs/superpowers/specs/2026-12-08-figma-alignment-design.md` (read it with this plan).

## Global Constraints

- Branch `figma-alignment`. Run all commands from `app/`. Check with `npm test`, `npm run typecheck`, `npm run lint`.
- Prices are stored in **thousands of VND** (`price(80, …)` means 80k). Every money value added here (tip, tour price) follows that: tip choices `0, 5, 10, 20`; tour `price: 900`. `usd_rate` is VND per USD (default `26000`).
- Every new Stall and Dish field is optional. A stall or dish saved before this work must still validate, load and render.
- A cached snapshot from before this work (no `tour`, no `usdRate`) must still pass `isSnapshot` in `src/state/catalog.ts`.
- Time zone is `Asia/Ho_Chi_Minh`: use `vnDate` from `src/domain/time.ts` for every "today" and day key.
- The existing test in `src/demo/places.test.ts` ("no place or dish text names an owner…") stays. `Stall.ownerName` is therefore **never seeded**; it is only set in the back office.
- `Dish.sayIt` is the phonetic spelling Figma shows ("boon chah chai"). Do not add a `phonetic` field.
- Do not build or edit any screen under `src/screens/`, except type fixes the compiler forces. No Vietnamese or English UI copy is added except the strings named in Tasks 2, 3, 5, 8 and 9.
- Old tour rules (slots 08:30 and 09:30, groups of 1–12, any date 1–60 days ahead) keep working; the server accepts a booking valid under either the old or the new rules.
- Commit after each task with the `git-commit` skill. Never `git add -A`; leave `app/src/screens/vendor/VendorPage.tsx` and `StreetBite-tat-ca-man.html` out of every commit.

## Review Focus

- A stall saved before this work (no `area`, `busyProfile`, …) loads in the snapshot, in the admin editor and on save without losing or inventing fields. Pinned in Task 1.
- `busyProfile` with an hour outside 0–23 or a level outside 1–3 is rejected with a field error, not dropped silently. Task 1.
- A stall with `busyHours: []` and no `busyProfile` gives a chart of all level 1, and `quietestHour` returns its first hour rather than crashing or returning `null`. Task 2.
- `tourDates` just after midnight Vietnam time (still the previous day in UTC) uses the Vietnam date. Task 3.
- An un-reset database has no `tour` or `usd_rate` setting: the snapshot still carries defaults. Task 4.
- Posting a card view for an unlisted or unknown stall stores nothing and returns 400. Task 7.
- A stall with no status update at all appears in the dashboard as `unconfirmed` with `at: null`, sorted first. Task 8.
- An order persisted before this work (no `notes`, no `tip`) loads as an empty-notes, zero-tip order. Task 9.

---

### Task 1: Types and validation for the new fields

**Files:**
- Modify: `app/src/domain/types.ts`, `app/src/domain/foodKinds.ts`, `app/src/domain/validate.ts`
- Test: `app/src/domain/validate.test.ts` (extend; create `app/src/domain/foodKinds.test.ts` if no kinds test exists)

**Interfaces:**
- Produces (in `types.ts`):
  `export type Area = 'old_quarter' | 'bach_khoa' | 'other'`
  `export type BusyLevel = 1 | 2 | 3`
  `FoodKind` gains `'rolls' | 'porridge'`
  `Stall` gains optional `area: Area; foundedYear: number; ownerName: string; busyProfile: Partial<Record<number, BusyLevel>>`
  `export interface DishFacts { fishSauce?: Bilingual; broth?: Bilingual; spiceNote?: Bilingual }`
  `Dish` gains optional `facts: DishFacts`
  `BookingRequest.slot` becomes `string` (still `'08:30'`/`'09:30'` for old rows).

- [ ] **Step 1: Write the failing tests** in `validate.test.ts`: `validateStall keeps area, foundedYear, ownerName and busyProfile`; `validateStall rejects busyProfile hour 24 and level 4 with errors under busyProfile.24 / busyProfile.5`; `validateStall rejects foundedYear 1700 and 3000`; `validateStall accepts a stall saved before these fields` (the existing valid fixture, no new keys, result has none of them); `validateDish keeps facts with all three Bilingual parts and drops an empty facts object`; `FOOD_KIND_INFO has rolls and porridge with vi and en names`.
- [ ] **Step 2: Run** `npx vitest run src/domain/validate.test.ts` — expected FAIL (new keys dropped).
- [ ] **Step 3: Implement** the types above; add `rolls` (`Gỏi cuốn, nem cuốn` / `Fresh rolls`, art `plate`) and `porridge` (`Cháo` / `Congee`, art `bowl`) to `FOOD_KIND_INFO`; extend `FOOD_KINDS` in `validate.ts`; in `validateStall` pass through `area` (`c.oneOf`), `foundedYear` (`c.int` 1800–2100), `ownerName` (`c.text`, max 80, optional), `busyProfile` (keys `"0"`–`"23"`, values 1–3, errors keyed `busyProfile.<hour>`); in `validateDish` pass through `facts` (each part a Bilingual via the existing checker, omitted when empty). Fix compiler errors in files that switch over `FoodKind` (Home filter, registration form, admin editor) by adding the two kinds, without changing their layout.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: add stall and dish fields for the new design`.

### Task 2: Pure helpers for chart, price, USD, dish facts and area

**Files:**
- Create: `app/src/domain/stallFacts.ts`
- Test: `app/src/domain/stallFacts.test.ts`

**Interfaces:**
- Consumes: `Stall`, `Dish`, `BusyLevel`, `Area`, `Bilingual`, `Substance` from `types.ts`; `distanceM`, `LatLng` from `geo.ts`.
- Produces:
  `busyChart(stall: Pick<Stall, 'busyHours' | 'busyProfile'>, fromHour = 6, toHour = 22): { hour: number; level: BusyLevel }[]` — one entry per hour, inclusive; level is `busyProfile[hour]` when set, else 3 if the hour is in `busyHours`, else 1.
  `quietestHour(chart: { hour: number; level: BusyLevel }[], fromHour: number): number | null` — lowest level at or after `fromHour`, earliest on ties; `null` when no hour is left.
  `typicalPrice(dishes: Pick<Dish, 'price'>[]): number | null` — median of `(min+max)/2`, rounded to the nearest 5 (thousands); `null` for no dishes.
  `toUsd(k: number, vndPerUsd: number): number` — `k * 1000 / vndPerUsd` rounded to cents.
  `dishFacts(dish: Dish): { fishSauce: Bilingual; broth: Bilingual; spice: { level: 0 | 1 | 2 | 3; note?: Bilingual }; contains: Substance[] }` — uses `dish.facts` first; fish sauce falls back to `{en:'Yes',vi:'Có'}` when `contains` has `fish_sauce`, `{en:'Can be left out',vi:'Có thể bỏ'}` when only `removable` has it, else `{en:'None',vi:'Không'}`; broth falls back to `{en:'Bone broth',vi:'Nước xương'}` when `contains` has `bone_broth`, else `{en:'None',vi:'Không'}`.
  `AREA_LABEL: Record<Area, Bilingual>` — `old_quarter` `{en:'Old Quarter',vi:'Phố cổ'}`, `bach_khoa` `{en:'Bách Khoa',vi:'Bách Khoa'}`, `other` `{en:'Hà Nội',vi:'Hà Nội'}`.
  `areaNear(stalls: Pick<Stall, 'geo' | 'area'>[], from: LatLng | null): Area | null` — area of the nearest stall that has one; `null` when `from` is null or no stall has an area.

- [ ] **Step 1: Write the failing tests**, one per function with these assertions: `busyChart` for `{busyHours:[11,12,13], busyProfile:{12:3,11:2}}` gives hour 11 → 2, 12 → 3, 13 → 3, 7 → 1 and length 17; `busyChart` with `busyHours: []` and no profile is all 1; `quietestHour` returns the earliest lowest hour and `null` when `fromHour` is past the chart; `typicalPrice([{50},{45},{20},{30}])` → 35 and `[]` → `null`; `toUsd(45, 26000)` → `1.73`; `dishFacts` for a dish with `contains:['fish_sauce']` → `{en:'Yes'}`, with `removable:['fish_sauce']` → `Can be left out`, with `facts.fishSauce` set → that value; `areaNear` picks the nearest stall's area and returns `null` for `from = null`.
- [ ] **Step 2: Run** `npx vitest run src/domain/stallFacts.test.ts` — expected FAIL (module missing).
- [ ] **Step 3: Implement** the functions in `stallFacts.ts`.
- [ ] **Step 4: Run** the file's tests and `npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: add helpers for the busy chart, prices and dish facts`.

### Task 3: Tour configuration, dates and booking validation

**Files:**
- Create: `app/src/domain/tour.ts`
- Modify: `app/src/domain/booking.ts`
- Test: `app/src/domain/tour.test.ts`; extend `app/src/domain/booking.test.ts`

**Interfaces:**
- Consumes: `Bilingual`, `OwnerTerm` from `types.ts`; `BookingInput`, `BookingField` from `booking.ts`; `vnDate` from `time.ts`.
- Produces (in `tour.ts`):
  `export interface TourStop { stallId: string; note: Bilingual }`
  `export interface TourConfig { title: Bilingual; guide: { name: string; term: OwnerTerm }; startTime: string; hours: number; minGroup: number; maxGroup: number; price: number; stops: TourStop[]; weekdays: number[]; horizonDays: number }` (`weekdays` use `Date.getUTCDay` numbering, 0 = Sunday; `price` in thousands)
  `export const DEFAULT_TOUR: TourConfig` — title `{en:'Eat the Old Quarter at dawn', vi:'Ăn phố cổ lúc bình minh'}`, guide `{name:'Hoa', term:'cô'}`, `startTime:'06:30'`, `hours:3`, `minGroup:2`, `maxGroup:8`, `price:900`, `stops:[]`, `weekdays:[0,2,4,6]`, `horizonDays:21`.
  `export function isTourConfig(v: unknown): v is TourConfig`
  `export function tourDates(tour: TourConfig, now: Date, count = 4): string[]` — `YYYY-MM-DD` Vietnam dates, ascending, weekday in `tour.weekdays`, at least 2 days after Vietnam today, at most `horizonDays` after.
  `export function validateTourBooking(input: Partial<BookingInput>, now: Date, tour: TourConfig): Partial<Record<BookingField, string>>` — date must be one of the allowed dates (any weekday-valid date within the horizon, not only the first `count`), `slot === tour.startTime`, group between `minGroup` and `maxGroup`; name and contact rules identical to `validateBooking` (reuse, do not copy).
- `booking.ts` exports `validContact` and the date helpers it already has so `tour.ts` can reuse them; `validateBooking` itself is unchanged.

- [ ] **Step 1: Write the failing tests** in `tour.test.ts`, with `now = new Date('2026-12-08T03:00:00Z')` (Tuesday 10:00 in Vietnam): `tourDates(DEFAULT_TOUR, now)` equals `['2026-12-10','2026-12-12','2026-12-13','2026-12-15']`; at `new Date('2026-12-08T17:30:00Z')` (already Wednesday 00:30 in Vietnam) the first date is `'2026-12-11'`; `tourDates` never returns a date past `horizonDays`; `validateTourBooking` accepts `{date:'2026-12-13', slot:'06:30', groupSize:2, contactName:'Alex', contact:'alex@example.com'}`; rejects `'2026-12-09'` (a Wednesday, and only one day ahead) with `date`; rejects slot `'08:30'`, group 1 and group 9 with `slot` / `groupSize`; `isTourConfig(DEFAULT_TOUR)` is true and `isTourConfig({})` false. In `booking.test.ts`: the existing legacy cases still pass unchanged.
- [ ] **Step 2: Run** `npx vitest run src/domain/tour.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** `tour.ts` and export the reused helpers from `booking.ts`; widen nothing else in `booking.ts`.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: add the tour configuration and its booking rules`.

### Task 4: Server settings reader and snapshot additions

**Files:**
- Create: `app/server/settings.ts`
- Modify: `app/server/snapshot.ts`, `app/src/shared/api.ts`, `app/src/state/catalog.ts`
- Test: `app/server/settings.test.ts`; extend `app/server/snapshot.test.ts`; extend `app/src/state/catalog.test.ts`

**Interfaces:**
- Consumes: `TourConfig`, `DEFAULT_TOUR`, `isTourConfig` (Task 3).
- Produces: `readTour(db: D1Database): Promise<TourConfig>` (setting key `tour`; default `DEFAULT_TOUR` when missing, not JSON or not a `TourConfig`); `readUsdRate(db: D1Database): Promise<number>` (key `usd_rate`; default `26000`; a non-positive or non-numeric value also gives `26000`); `export const DEFAULT_USD_RATE = 26000`. `Snapshot` gains `tour: TourConfig; usdRate: number`.

- [ ] **Step 1: Write the failing tests:** `readTour returns DEFAULT_TOUR when the setting is missing`; `readTour returns a stored valid tour`; `readTour falls back on garbage JSON`; `readUsdRate defaults to 26000 and reads 25500 when set; "0" and "abc" give 26000`; in `snapshot.test.ts`: `the snapshot carries tour and usdRate, with defaults on a database that never had them` (delete both settings rows first); in `catalog.test.ts`: `isSnapshot accepts a snapshot without tour and usdRate` and `accepts one with them`.
- [ ] **Step 2: Run** `npx vitest run server/settings.test.ts server/snapshot.test.ts src/state/catalog.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** `settings.ts`; call both readers from `buildSnapshot` (inside the existing `Promise.all`); make `Snapshot.tour` and `Snapshot.usdRate` required in the type but make `isSnapshot` ignore their absence (an old cached snapshot is applied as is; consumers use `snapshot.tour ?? DEFAULT_TOUR` and `snapshot.usdRate ?? DEFAULT_USD_RATE` — add two small selectors `useTour()` and `useUsdRate()` next to the catalog store that do exactly that).
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: send the tour and the dollar rate in the snapshot`.

### Task 5: Seed the new data

**Files:**
- Modify: `app/src/demo/places.ts`, `app/src/domain/types.ts` (`Dataset` gains optional `tour?: TourConfig`), `app/server/seed.ts`, `docs/demo-data/README.md`
- Test: extend `app/src/demo/places.test.ts`; extend `app/server/snapshot.test.ts` or `app/server/seed` tests (the `with SEED = demo` test)

**Interfaces:**
- Consumes: `Area`, `BusyLevel`, `FoodKind`, `TourConfig`, `DEFAULT_TOUR`.
- Produces: every demo stall has `area` (places 1–12 `old_quarter`, 13–22 `bach_khoa`, 23–27 `other`, set inside `place()` from `number`) and a `busyProfile`; `DEMO.tour` is a `TourConfig` whose `stops` are four real demo stalls; `seedDatabase` writes settings `tour` (JSON) and `usd_rate` (`'26000'`) on every seed and reset.

- [ ] **Step 1: Write the failing tests** in `places.test.ts`: `every place has the area its number range says (1–12, 13–22, 23–27)`; `every place has a busyProfile whose hours are within 6–22 and levels 1–3, with at least one level-3 hour`; `places whose kind.vi mentions cháo are porridge and places whose kind.vi mentions gỏi cuốn or nem cuốn are rolls`; `no demo stall has an ownerName`; `the demo tour has 4 stops, each an existing demo stall, each with both notes`; and that `DEMO.tour` passes `isTourConfig`. In the seed test: after `seedDatabase` with demo data the `settings` rows `tour` and `usd_rate` exist and a second `seedDatabase` (the reset) rewrites them.
- [ ] **Step 2: Run** the two test files — expected FAIL.
- [ ] **Step 3: Implement:** in `places.ts` set `area` in `place()`; add one helper `busyProfileFor(kind: FoodKind): Partial<Record<number, BusyLevel>>` with a fixed pattern per kind (for example noodles: 11–13 level 3, 10 and 14 level 2; banh_mi: 6–8 and 17–18 level 3; drinks_sweets: 15–17 and 20–21; porridge: 6–8; rolls and snacks: 11–13 and 17–19; rice: 11–13) and call it from `place()`; re-tag stalls to `porridge` and `rolls` by the rule in the test; set `DEMO.tour` to `{ ...DEFAULT_TOUR, stops }` using four existing stalls (for example `d14`, `d06`, `d20`, `d09`) with a short bilingual note each. Do not set `ownerName` or `foundedYear` on any stall. In `seed.ts`, upsert `tour` from `data.tour ?? DEFAULT_TOUR` and `usd_rate` with the same `setting` statement already used for `demo_now`. In `docs/demo-data/README.md` add a short section saying busy profiles are estimates by kind of food, not sourced from the shops.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: seed areas, busy hours and the demo tour`.

### Task 6: Tour bookings accept the new tour rules

**Files:**
- Modify: `app/server/routes/public.ts`, `app/src/api/client.ts` (types only if needed)
- Test: extend `app/server/public.test.ts`

**Interfaces:**
- Consumes: `readTour` (Task 4), `validateTourBooking`, `validateBooking`.
- Produces: `POST /api/bookings` accepts a booking that passes `validateBooking` **or** `validateTourBooking(…, await readTour(db))`; on failure the message is the first error of the legacy check (unchanged behaviour for the old form).

- [ ] **Step 1: Write the failing tests** (demo clock set to `2026-12-08T03:00:00.000Z`): `a booking for the tour's start time on an allowed date is accepted`; `the old 08:30 booking still works`; `a booking at 06:30 on a Wednesday is rejected with 400`; `a booking at 06:30 for 1 person is rejected with 400` (the old rules refuse the slot, the new rules refuse the group size); `a stored old booking with slot 09:30 and 12 people still loads from GET /api/bookings/:id`.
- [ ] **Step 2: Run** `npx vitest run server/public.test.ts` — expected FAIL for the 06:30 acceptance case.
- [ ] **Step 3: Implement** the either-rules check in the `/bookings` handler; also widen the `BookingInput` cast so `slot` is a plain string.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS, old booking tests untouched.
- [ ] **Step 5: Commit** — `feat: accept bookings under the new tour rules`.

### Task 7: Card-view counter

**Files:**
- Create: `app/migrations/0004_card_views.sql`, `app/server/cardViews.ts`
- Modify: `app/server/routes/public.ts`, `app/src/api/client.ts`
- Test: `app/server/cardViews.test.ts`

**Interfaces:**
- Produces: table `card_views (day TEXT, stall_id TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, stall_id))`; `countCardView(db: D1Database, stallId: string, day: string): D1PreparedStatement` (upsert, +1); `cardViewRowsSince(db: D1Database, fromDay: string): Promise<{ day: string; count: number }[]>` (summed over stalls, ascending); `POST /api/card-views` body `{ stallId: string }` → `204`; client `sendCardView(stallId: string): Promise<void>`.

- [ ] **Step 1: Write the failing tests:** `two posts for one stall on one day make count 2`; `posts for two stalls make two rows`; `an unknown or unlisted stall returns 400 and stores nothing`; `a body without stallId returns 400`; `the 61st public write from one address in an hour returns 429` (shared limit); `the snapshot version does not change`; `cardViewRowsSince sums per day and ignores older days`.
- [ ] **Step 2: Run** `npx vitest run server/cardViews.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** the migration (the test helper applies every `.sql` in order), `cardViews.ts`, and the route in `public.ts` using `countPublicWrite` and `vnDate(await serviceNow(db))` for the day key; add `sendCardView` to the client.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: count order card views anonymously`.

### Task 8: Admin dashboard and "ask the vendor"

**Files:**
- Create: `app/src/domain/dashboard.ts`, `app/src/domain/dashboard.test.ts`
- Modify: `app/server/routes/admin.ts`, `app/src/shared/api.ts`, `app/src/api/client.ts`
- Test: extend `app/server/admin.test.ts`

**Interfaces:**
- Consumes: `cardViewRowsSince` (Task 7), `latestUpdates`, `vnDate`.
- Produces (`dashboard.ts`, also exported as types from `shared/api.ts`):
  `export interface Dashboard { confirmedOpen: number; unconfirmed: number; closed: number; cardViews: { total: number; byDay: { day: string; count: number }[] }; freshness: { stallId: string; status: 'open' | 'sold_out' | 'closed' | 'unconfirmed'; at: string | null }[] }`
  `export function buildDashboard(input: { now: Date; stalls: Pick<Stall, 'id' | 'listed'>[]; updates: StatusUpdate[]; cardViewRows: { day: string; count: number }[] }): Dashboard`
  Rules: only `listed` stalls count. `confirmedOpen` = latest update is `open` and at most 3 hours old. `unconfirmed` = no update with today's Vietnam date. `closed` = latest update today is `sold_out` or `closed`. `freshness` has every listed stall: status `unconfirmed` with `at` of its latest update (or `null`) when none today, otherwise its status; sorted by `at` ascending with `null` first. `cardViews.total` is the sum over `byDay`.
  `AdminOverview` gains `dashboard: Dashboard`. `POST /api/admin/stalls/:id/ask` body `{ text?: string }` → `201 { id: string }`; unknown stall → 404; default text `Hội ẩm thực hỏi: hôm nay quán có mở không ạ? Trả lời 1 (mở), 2 (hết hàng) hoặc 3 (nghỉ).`; it queues an `outbox` row through `sendZaloReply(db, 'zalo-sim-' + stallId, text, now)`. Client `askVendor(stallId: string, text?: string): Promise<{ id: string }>`.

- [ ] **Step 1: Write the failing tests** in `dashboard.test.ts` with `now = 2026-12-08T03:00:00Z`: an open update at 02:00Z counts in `confirmedOpen`, one at 23:00Z the day before does not and the stall is `unconfirmed`; a stall with no update is `unconfirmed`, `at: null`, first in `freshness`; a `sold_out` today counts in `closed` and not in `unconfirmed`; an unlisted stall is ignored; `cardViews.total` equals the sum. In `admin.test.ts`: `the overview carries a dashboard with seven days of card views after posts`; `ask queues an outbox message with the default text and returns 201`; `ask for an unknown stall is 404`; `ask without an admin session is 401`.
- [ ] **Step 2: Run** `npx vitest run src/domain/dashboard.test.ts server/admin.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** `buildDashboard`; in the overview handler read `cardViewRowsSince(db, vnDate(now minus 6 days))` and attach `dashboard`; add the `ask` route in `admin.ts` behind `requireAdmin`; add the client function.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected PASS.
- [ ] **Step 5: Commit** — `feat: add the admin dashboard and the ask-the-vendor message`.

### Task 9: Order notes, tip and the card's note line

**Files:**
- Modify: `app/src/state/stores.ts`, `app/src/domain/orderCard.ts`, `app/src/state/reset.ts` if it lists order keys
- Test: extend `app/src/state/stores.test.ts` and `app/src/domain/orderCard.test.ts`

**Interfaces:**
- Produces: `export type OrderNote = 'less_spicy' | 'no_herbs' | 'take_away'`; `export const TIP_CHOICES = [0, 5, 10, 20] as const` (thousands of VND); `OrderData` gains `notes: OrderNote[]; tip: number`; `OrderActions` gains `toggleNote(note: OrderNote): void` and `setTip(k: number): void` (ignores a value not in `TIP_CHOICES`); `clear()` resets both; `emptyOrder` has `notes: []` and `tip: 0`. `OrderCard` gains `noteLine?: string`; `buildOrderCard(stall, lines, dishes, profile, notes: OrderNote[] = [])`. The tip is not printed on the card.

- [ ] **Step 1: Write the failing tests:** `toggleNote adds then removes a note`; `setTip(10) stores 10 and setTip(7) is ignored`; `clear resets notes and tip`; `an order saved before this work (lines only) loads with notes [] and tip 0`; `notes and tip persist and reload`; in `orderCard.test.ts`: `noteLine is "Ít cay ạ." for less_spicy`, `"Ít cay, mang đi ạ." for less_spicy and take_away`, `"Không rau thơm ạ." for no_herbs`, `no noteLine when there are no notes`, `the english text mentions "less spicy" when that note is set`, and `the existing card output is unchanged when notes is omitted`.
- [ ] **Step 2: Run** `npx vitest run src/state/stores.test.ts src/domain/orderCard.test.ts` — expected FAIL.
- [ ] **Step 3: Implement** in `stores.ts` (extend `isOrder` so `notes` and `tip` may be absent and default; the stall-set-iff-lines rule stays) and `orderCard.ts` (map `less_spicy` → `ít cay`, `no_herbs` → `không rau thơm`, `take_away` → `mang đi`; `noteLine` is the joined items capitalised, then ` ạ.`).
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected PASS.
- [ ] **Step 5: Commit** — `feat: keep order notes and a tip with the order`.

### Task 10: Requirements and spec sync, final check

**Files:**
- Modify: `docs/requirements/01-product-requirements.md` (FR-19), `docs/requirements/04-data-and-content-model.md` (tour validation, new fields), `docs/superpowers/specs/2026-12-08-figma-alignment-design.md`
- Test: whole suite

- [ ] **Step 1: Update FR-19 and the "Tour request validation" section** to say both the old form (slots 08:30 and 09:30, groups of 1–12) and the configured tour (its start time, `minGroup`–`maxGroup`, allowed weekdays, 2 days to `horizonDays` ahead) are accepted until the old form is removed; add the new Stall and Dish fields to the data model section.
- [ ] **Step 2: Amend the design doc** where this plan departs from it: no `Dish.phonetic` (use `sayIt`); money in thousands of VND (tip choices 0/5/10/20, tour price 900); `ownerName` is never seeded; `Dish.facts` is not seeded either, because the fallbacks in `dishFacts` cover the demo dishes and no source states the rest; vendor "Sửa giá, món" needs no data work because `server/vendorMessage.ts` already files a `regular` correction from a vendor message.
- [ ] **Step 3: Run** `npm test && npm run typecheck && npm run lint && npm run build` — expected PASS. Run `npm run e2e` only if it already passed on `main` in this environment; otherwise state in the hand-over that it was not run.
- [ ] **Step 4: Commit** — `docs: sync the requirements with the data stage`.
