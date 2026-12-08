# Align the app to the Figma design: data layer first

Version 0.1 · 2026-12-08 · status: draft, waiting for the product owner's approval.

The Figma file "StreetBite – Thiết kế mới" (Page 1, one frame with ten screens) is the target. This document covers the first of two stages: **the data, API and local-state changes the ten screens need.** The second stage (the screens themselves) gets its own plan once this stage is done. Nothing here changes how a screen looks.

## 1. Intent

`main` and the Figma frame share a visual language (yellow hero, round dish photos, red and dark buttons, bottom bar) but differ in structure, copy and content. Comparing them on 2026-12-07 found that many elements in Figma have nothing behind them in the app: a busy-hours chart with no busy hours recorded, "Since 1965", phonetic spelling, a one-tour booking with a route, an admin dashboard with counts the system does not collect. The product owner chose to build **everything** in Figma, with new data, and to do the data first.

Why data first: the screens in stage 2 can then be built against real data and real endpoints, and each screen can be checked against its Figma frame without stopping to invent content.

## 2. Goals, non-goals, anti-goals

**Goals**

1. Every fact, label and number shown in the ten Figma frames comes from a field, a derivation or an endpoint that exists after this stage.
2. Existing data keeps working. Stalls and dishes are JSON documents in D1, so new fields are optional and read with a fallback, as `foodKind` already is. No stall or dish saved before this stage becomes invalid.
3. The 27 demo stalls are re-seeded with the new fields wherever the source allows it.
4. Business rules stay in `app/src/domain/` and run unchanged on the server and the device.
5. Each change comes with tests in the style of the existing ones (`*.test.ts` next to the code).

**Non-goals**

- Any change to a screen's layout, styling or copy. That is stage 2.
- Real payments, real Zalo or email sending, accounts for visitors.
- Roles and an audit trail for the back office.

**Anti-goals**

- Inventing facts about real shops and showing them as confirmed. Where a value cannot be sourced (see §6) the field stays empty and the Figma element is hidden for that stall, or the value is marked as an estimate in `docs/demo-data/`.
- Tracking people. The only new tracking is an anonymous count (§5.3).

## 3. Constraints

- Cloudflare Pages Functions plus D1. Migrations are numbered SQL files in `app/migrations/`; the next is `0004`.
- Offline: the visitor app reads a snapshot and keeps the last one. New fields that a visitor screen needs must travel in the snapshot.
- Two languages (en, vi) for every visitor-facing string, in `Bilingual` form.
- The e2e suite and `docs/requirements/` describe current behaviour. Where Figma changes a requirement (§4.6), the requirement document is updated in the same change.

## 4. Data changes by screen

Everything marked *derived* needs no stored field.

### 4.1 Welcome and Profile

- "Hà Nội · 27 family stalls": *derived* (count of listed stalls).
- "from 40k" on the hero: *derived* (lowest `price.min` of the hero dish).
- Profile screen: no new data. The Figma "Everything" tile means "no preset"; `Profile.preset` already allows that.

### 4.2 Home

- Location line "Old Quarter, Hà Nội": new `Stall.area: 'old_quarter' | 'bach_khoa' | 'other'` (seeded: 12, 10 and 5 stalls). The line shows the area of the nearest stall when the visitor's location is known, otherwise "Hà Nội".
- Category row (Noodle soup, Bánh mì, Rolls, Porridge, Sweets): `FoodKind` gains `'rolls'` and `'porridge'`; seed stalls are re-tagged. Existing kinds stay.
- Row subtitle ("Grilled pork, rice noodles"): *derived* from the stall's `kind`.
- "Open · updated 07:40" and "Usually open · not confirmed today": *derived* from `latestUpdates` (as today).

### 4.3 Stall

- "Since 1965": new optional `Stall.foundedYear`. Only filled when a source states it.
- "Cash · ~45k": `cashOnly` exists; the typical price is *derived* (median of the stall's dish prices).
- "4 min walk": *derived* from `geo` and the visitor's location.
- "Owner confirmed at 07:40 today" and the "Wrong?" link: *derived* from `latestUpdates`; "Wrong?" posts to the existing `/api/corrections`.
- "Busy hours today" chart: new optional `Stall.busyProfile: Partial<Record<number, 1 | 2 | 3>>` (hour of day to level: quiet, getting busy, busiest). When absent, levels are *derived* from `busyHours` (busy hour = 3, otherwise 1). `busyHours` stays (and stays empty in the demo data, so the "quieter after" hint is dormant until stage 2 derives it from `busyProfile`); a new function returns the quietest hour for "Quietest 10:00".
- Per-dish "Fits you / Not for you / Ask first": *derived* (`domain/diet.ts`, unchanged).
- "Ask before filming": `allowOwnerPhotos` and a new optional `Stall.ownerName` (also used by the Vendor greeting, §4.7; never seeded, because an existing test keeps owners' names out of the demo data).

### 4.4 Dish

- Phonetic line (“boon chah chai”): the existing `Dish.sayIt` already is that spelling; no new field.
- Tiles FISH SAUCE, BROTH, SPICE, CONTAINS: new optional `Dish.facts: { fishSauce?: Bilingual; broth?: Bilingual; spiceNote?: Bilingual }`. Fallbacks: fish sauce from `contains` / `removable`, broth from `contains` (`bone_broth`), spice level from `spice`, CONTAINS from `contains`.
- "About $1.70": *derived* from a rate kept in the `settings` table (key `usd_rate`, default 26000 VND per USD), delivered in the snapshot.
- "Hear the name": the `sayIt` field and `/api/say` exist; no data change.
- Quantity stepper: local order state (§4.5).

### 4.5 Order and order card (local state only, no server)

- Order store (`src/state/stores.ts`) gains `notes` (a set of `'less_spicy' | 'no_herbs' | 'take_away'`), `tip` (thousands of đồng like prices, one of 0, 5, 10, 20; default 0), and the three-step progress is a screen concern. Notes and tip are persisted with the order and cleared with it.
- `domain/orderCard.ts` renders the notes in Vietnamese on the card ("Ít cay ạ", "Không rau thơm", "Mang đi").
- Card answer: the card screen keeps the vendor's answer (`'yes' | 'sold_out'`) in memory only. It is shown to the visitor in English. Nothing is sent.

### 4.6 Tour (changes a requirement)

Figma shows one named tour, not a free booking form. Stored in `settings` under key `tour` as JSON:

`{ title: Bilingual, guide: { name, term }, startTime: '06:30', hours: 3, minGroup: 2, maxGroup: 8, price: 900, stops: [{ stallId, note: Bilingual }], weekdays: [0, 2, 4, 6], horizonDays: 21 }`

- Date chips (Sat 13, Sun 14, Tue 16, Thu 18) are *derived*: the next four dates whose weekday is in `weekdays`, at least two days ahead.
- `BookingRequest.slot` widens from `'08:30' | '09:30'` to any `HH:MM` string equal to `startTime`; `groupSize` validation changes from 1–12 to `minGroup`–`maxGroup`. The `bookings` table needs no migration (`slot` and `group_size` are plain columns).
- `docs/requirements/` FR-19 and the "Tour request validation" section are updated to match.
- The seed writes the Figma tour: "Eat the Old Quarter at dawn", Ms. Hoa, stops at four Old Quarter places open by the time the tour reaches them (d06, d03, d08, d07).
- Contact details: see open point 2 in §7.

### 4.7 Vendor

- Greeting "Chào cô Kim": `Stall.ownerTerm` plus new optional `Stall.ownerName`.
- "Khách đang thấy: Đang mở · cập nhật 07:40": *derived* from the vendor's `latest` status (already in `VendorMe`).
- "Sửa giá, món": posts a correction from the vendor with the existing `source: 'regular'`; no new endpoint.

### 4.8 Admin overview

`GET /api/admin/overview` gains a `dashboard` object:

- `confirmedOpen`: stalls with an "open" update in the last 3 hours;
- `unconfirmed`: listed stalls with no update today (visitors see "usually open");
- `closed`: stalls whose latest update today is `sold_out` or `closed`;
- `cardViews`: total for the last 7 days, and per day;
- `freshness`: every listed stall with its latest update time and visible status, oldest first.

Supporting changes:

- Migration `0004_card_views.sql`: `card_views (day TEXT, stall_id TEXT, count INTEGER, PRIMARY KEY (day, stall_id))`.
- `POST /api/card-views` with `{ stallId }`, called when a visitor opens the card for the vendor. It increments the day's counter for that stall, is rate limited per device like the other public posts, and stores nothing else.
- "Gọi hỏi" (ask the vendor) queues a message in the existing `outbox` table through a new `POST /api/admin/stalls/:id/ask`, shown in the Zalo stand-in.
- Pending corrections and tour requests already exist in the overview.
- Navigation: the sidebar gains "Tổng quan" at `/admin`. The stall list moves to `/admin/stalls`; the current `/admin` links, e2e specs and tests are updated in stage 2.

## 5. Approaches considered

1. **Three batches by area** (browse, ordering, staff), each with its own data and screens. Keeps each data change next to its screen, but the product owner preferred to settle the data once.
2. **Data first, then all screens** *(chosen)*. One data stage, one screens stage. Risk: stage 1 produces no visible change, so it is checked through tests and the API, not by eye.
3. **Ten screen-by-screen steps.** Finest control, most rework where screens share data (Stall, Dish and Order share the order store; Tour and Admin share bookings).

Within stage 1 the order is: types and seed first, then the snapshot and settings, then migration `0004` and the two new endpoints, then local order state, then the admin overview.

## 6. Content that has to be written or sourced

- Phonetic spelling for every demo dish (language content, written in the seed and reviewed by the product owner).
- Busy profile for the 27 stalls. A shop's busy hours cannot be read from its page. **My call:** seed estimates by kind of food and mark them as estimates in `docs/demo-data/`, with the product owner able to overrule any of them.
- `foundedYear` and `ownerName`: only where a shop's own page or the press states them. **My call:** leave empty otherwise; the Figma pill or greeting is then hidden or generic ("Chào cô"). The Figma examples (1965, Kim) are not copied into the real stalls unless a source says so.
- `Dish.facts` for every demo dish whose fish sauce, broth or spice differs from what the fallbacks give.

## 7. Open points for the product owner

1. Estimated busy hours for real, named shops: acceptable for the course project, as long as they are marked in `docs/demo-data/`?
2. Tour contact details: Figma shows no name or contact fields, yet says the guide "replies by email within a day". **My call:** keep a short contact step (name and email or phone) below the date and people chosen in Figma, because without it the association cannot reply.
3. Tour price: Figma shows 900k with "No payment now". **My call:** store the price in the tour settings, show it, and take no payment.

## 8. Calls made after the builder check

Each of these is my call, not something the product owner agreed to. Overrule any of them.

1. **`main` stays green between the stages.** Stage 1 is additive: tour validation accepts both the old values (slots 08:30 and 09:30, groups of 1–12) and the new ones (the tour's start time, `minGroup`–`maxGroup`), and old bookings still load and show in the back office. The old rules are removed in stage 2 together with the old tour screen. The `/admin` route move is also stage 2, so stage 1 touches no existing e2e spec.
2. **Reaching the deployed database.** `ensureSeeded` only seeds an empty database, and `seedDatabase` wipes and refills it; that wipe is already how "Đặt lại dữ liệu mẫu" works. So: new fields and settings arrive in a deployed database through that existing reset, and the code falls back to defaults when `tour` or `usd_rate` is missing, so an un-reset database keeps working. No separate backfill is written. Anything edited in the back office is lost on a reset, as it is today.
3. **Time zone.** `Asia/Ho_Chi_Minh` everywhere, as `domain/time.ts` already does: tour dates, "today" and "last 3 hours" on the dashboard, and the `card_views.day` key.
4. **Tour dates on the server.** `validateBooking` rejects a date that is not an allowed weekday, is less than two days ahead, or is past the horizon, so the chips are not the only guard.
5. **`tour` and `usd_rate` are seed-only.** No admin endpoint or screen edits them in this work.
6. **Tour stops use real stalls.** The Figma names are shortened or invented (for example "Gỏi cuốn Hàng Bè" is not in the 27). The seed maps the four stops to the closest real stalls (for example d14 Bún Bò Huế Lan Chi, d20 Chảnh Quán – Gỏi Cuốn, d09 Bà Thìn – Xôi Chè) and shows each stall's own name.
7. **Tip.** Choices of 0, 5k, 10k and 20k VND, added to the total on the Order screen only. It is not printed on the card, because the vendor reads the card to cook, not to charge.
8. **Home row subtitle.** `Stall.kind` is free bilingual text ("Grilled pork with noodles"), so the subtitle stays *derived* from it and no field is added.

## 9. What is left to the builder

Exact SQL types, endpoint paths beyond those named, the shape of `Snapshot` additions, how the seed is split into files, test fixtures, and the wording of Vietnamese notes on the card.

## 10. Corrections made while building

Reading the code changed these points of the design above (they are also in the plan's Global Constraints):

- No `Dish.phonetic`: `sayIt` is the phonetic spelling.
- Money is in thousands of đồng, as prices are: tip choices 0, 5, 10, 20; tour price 900.
- `Stall.ownerName` is never seeded; `Dish.facts` is not seeded either, because the fallbacks cover the demo dishes.
- "Sửa giá, món" on the vendor screen needs no data work: a vendor message already files a `regular` correction (`server/vendorMessage.ts`).
- `Snapshot.tour` and `Snapshot.usdRate` are optional in the type, because a snapshot cached before this work lacks them; readers default them.
- The card-view endpoint answers 204; the order card's note line and the notes themselves live in `domain/orderCard.ts`.
