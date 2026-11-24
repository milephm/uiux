# StreetBite MVP — design

Version 0.2 · 2026-11-24 · status: approved by the product owner on 24 Nov 2026; §5.3 (demo data) and §8.5 (map) added afterwards from the product owner's decisions. Delivered: built on branch `mvp`, merged into `main` and moved to `https://streetbite.pages.dev` on 24 Nov 2026; the public-write limit was raised from 10 to 60 an hour (§7) with the product owner's agreement

## 1. Intent

The prototype shows the whole service on one phone: every status, correction and tour request lives in that phone's storage. The MVP is for the **course project presentation**. In front of an audience, the service has to work between devices: a vendor sends "2" on one phone and a visitor's phone shows "Sold out"; the association edits a price on a laptop and visitors see the new price.

The product owner's split:

- **Real:** finding stalls and dishes, order help, everything in the main visitor flow, the vendor side, the back office.
- **Enough to demonstrate:** the Zalo connection (or SMS). Mock data is acceptable.

## 2. Goals, non-goals, anti-goals

### Goals

1. Stall data, dish data, stall statuses, corrections and tour requests live on a server and are the same for every device.
2. A vendor can report a status from their own phone, signed in for their own stall only (FR-34).
3. Association staff sign in (FR-44), edit stalls and dishes (FR-43), and an approved correction changes what visitors see.
4. A new tour request shows up as a message in a simulated association Zalo inbox (FR-45, mocked).
5. The visitor app still works offline with the last data it loaded, and says how old that data is.
6. The presentation can run at any hour: one shared demo clock, set in the back office, applies to every device.
7. The business rules in `app/src/domain/` are reused unchanged on the server. The message parser is the same function for the vendor page and the Zalo simulator.
8. A real map with walking routes to a stall (FR-24), built on public OpenStreetMap servers (§8.5). Offline, the map shows what the phone has already seen.

### Non-goals
- A real Zalo Official Account, SMS gateway or public webhook.
- Pronunciation audio (FR-25).
- Data for 30 stalls, and vendor-confirmed data. The demo has 12 real places with researched menus (§5.3); adding a stall is data entry in the back office.
- Several admin roles, password reset by email, an audit trail beyond "who resolved it and when".
- Push notifications, WebSockets, payments.
- Sending a correction or a tour request while offline.
- An English back office or vendor page. Both stay Vietnamese.
- Setting a stall's status from the back office.

### Anti-goals (the MVP fails if these happen, even if it "works")

- A stale status is shown as if it were live.
- The demo depends on the wall clock (at 15:00 every stall reads "Usually closed").
- Someone in the audience can change what other people see without signing in.
- A visitor can read another visitor's tour request (name and contact).
- The usability test loses its prototype (see §9).

## 3. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Cloudflare Pages Functions + D1 in the existing `streetbite` Pages project | One deploy, one address, free, never paused. Sign-in is written by hand; devices learn about changes by asking the server every few seconds. |
| B | Supabase (Postgres, Auth, Realtime) | Less sign-in code and instant updates. A second service and account; free projects pause after about a week without use, which is a risk on presentation day. |
| C | Firebase (Firestore, Auth) | Realtime and offline built in. The storage layer would be rewritten in Firestore's style and the rules in `src/domain/` would be hard to reuse on the server. |

The product owner chose A on 24 Nov 2026. The app is already on Cloudflare, the domain rules run as they are in a Function, and a delay of a few seconds is enough for a live demonstration.

## 4. Architecture

```
 visitor phone ─┐                       ┌─ D1 (SQLite): stalls, dishes, status_updates,
 vendor phone  ─┼─ HTTPS ─ Pages ───────┤   corrections, bookings, messages, outbox,
 admin laptop  ─┘          │  static app (dist/)          admins, sessions, vendor_access, settings
                           └─ Functions: /api/*  ── imports app/src/domain/*
```

- **One Pages project.** The static app is served as today. Everything under `/api/` is a Pages Function. A `_routes.json` limits Functions to `/api/*` so static files cost nothing.
- **One database**, D1, bound as `DB`. Schema changes are SQL migration files applied with `wrangler d1 migrations apply`.
- **Shared code.** Functions import the parser, the status rules, the booking validation and the time helpers from `app/src/domain/`. New validators for a stall and a dish go there too and are used by both the admin forms and the API.
- **Router: Hono** in a single catch-all Function (my call). It is small, testable without a network, and the same code runs as a plain Worker if Pages Functions ever has to be left (see §10, risk 1).
- **The service worker never touches `/api/`**: add it to `navigateFallbackDenylist` and do not runtime-cache it. API responses carry `Cache-Control: no-store`.

## 5. Data

### 5.1 Tables

| Table | Holds | Notes |
|---|---|---|
| `stalls` | `id`, `number` (unique), `doc` (the `Stall` object as JSON), `updated_at` | Edited as a whole document. `listed` and `dataConfirmedOn` stay inside `doc`. |
| `dishes` | `id`, `stall_id`, `doc` (the `Dish` as JSON), `updated_at` | `Dish` gains `listed: boolean`. Nothing is hard-deleted, so saved orders and old corrections never point at a missing row. |
| `status_updates` | `id`, `stall_id`, `status`, `at`, `source`, `message_id` | Append-only. |
| `messages` | `id`, `stall_id`, `channel` (`web` \| `zalo_sim`), `text`, `parsed_kind`, `reply`, `at` | Every vendor message and the reply it got. Feeds the vendor's thread and the simulator. |
| `corrections` | the `Correction` fields + `resolved_at`, `resolved_by` | |
| `bookings` | the `BookingRequest` fields | `id` is a random UUID and acts as the visitor's key to read it back. |
| `outbox` | `id`, `channel` (`zalo`), `recipient`, `text`, `created_at` | Messages the service *would* send through Zalo: replies to vendors and tour-request alerts to the association. |
| `vendor_access` | `stall_id`, `pin_hash`, `pin_salt`, `failed_attempts`, `locked_until` | One PIN per stall. |
| `admins` | `username`, `password_hash`, `salt` | One shared account, `hoi`, is enough for the MVP. |
| `sessions` | `token_hash`, `kind` (`admin` \| `vendor`), `stall_id`, `expires_at` | |
| `settings` | `key`, `value` | `demo_now` (ISO instant or empty) and `data_version` (integer). |
| `rate_limits` | `key`, `window_start`, `count` | For the public write endpoints and sign-in. |

Every write that changes what visitors see (stall, dish, status update, demo clock, reset) adds 1 to `data_version` in the same batch.

### 5.2 Seed

There are two data sets. The visitor app bundles neither.

- **Test fixtures:** the 8 fictional stalls and their dishes move from `app/src/data/` to a fixtures module. Unit, component and end-to-end tests use them, so the existing expectations stay valid.
- **Demo data:** 12 real places in Hanoi's Old Quarter (§5.3). A script turns the demo module into SQL; this is what the deployed database holds and what "Đặt lại dữ liệu mẫu" restores.

### 5.3 Demo data: 12 real places

The product owner asked for real stalls from OpenStreetMap with real menus, and ruled that **menus must not be invented**. The research is in `docs/demo-data/` (`research-*.json` from the web, `befood/*.json` from public beFood pages), every fact with its source.

| # | Place | Menu source |
|---|---|---|
| 1 | Bún Chả Ta, 21 Nguyễn Hữu Huân | The shop's own site, 2026 |
| 2 | Cà Phê Giảng, 39 Nguyễn Hữu Huân | The shop's own site, Jul 2026 |
| 3 | Bánh Cuốn Thanh Vân, 14 Hàng Gà | Press, 2026 |
| 4 | Bún Chả Đắc Kim, 67 Đường Thành | beFood |
| 5 | Bách Phương – Bún Bò Nam Bộ, 75 Hàng Điếu | beFood; menu board photo, Dec 2023 |
| 6 | Bánh Mì Bami Bread, 98 Hàng Bạc | beFood |
| 7 | Chè Hương Hải, 85 Hàng Bạc | beFood |
| 8 | Bún Riêu, 11 Hàng Bạc | beFood |
| 9 | Bà Thìn – Xôi Chè, 1 Bát Đàn | beFood |
| 10 | Cháo Sườn Cô Là, 2A Lý Quốc Sư | beFood |
| 11 | Bún Đậu Gốc Đa, 4 Ngõ Gạch | beFood |
| 12 | Bánh Rán Cổ Truyền, 52 Hàng Chiếu | beFood |

Rules for turning the research into `Stall` and `Dish` records:

- **From the sources, never invented:** the place's name, address, position, opening hours, dish names and prices. Up to 6 dishes per place, the ones it is known for. Hours use the newest dated source; where sources disagree the stall's `landmark` text does not claim more than the address.
- **Prices** carry where they came from. `Dish.price` gains `source` (a short label such as "beFood" or "shop menu") and its `confirmedOn` is the date the price was observed. The dish page shows "Price from beFood, 24 Nov 2026 · may differ at the stall". beFood prices are delivery prices and some include a box fee.
- **Ingredients (the product owner's decision, 24 Nov 2026):** `ingredients`, `contains`, `mayContain` and `removable` are written from the standard recipe of the dish, plus anything the sources state for that place. A vendor or the association corrects them later in the back office.
- **No confirmation dates.** Demo dishes have no `vendorConfirmedOn` or `associationVerifiedOn`. With the existing rule in `dietFit`, an unconfirmed dish is never shown as "Fits"; the best it gets is "Ask first", and a substance in `contains` still gives "Not for you". This rule is what makes recipe-based ingredients safe to show and must not be relaxed.
- **A fixed line on every demo stall and dish page:** "Demo data · ingredients follow the usual recipe and are not confirmed by this stall". It is driven by a `demo: true` flag on the stall, which the back office can clear.
- **Things no source gives** are left neutral: `busyHours` empty (the chart is hidden), `extras` empty, `cashOnly` only where a source says so, `allowOwnerPhotos` false, `sayIt` written by us as a pronunciation aid, `howToEat` only where a source describes it.
- **Owner term.** `ownerTerm` is taken from the name when it has one ("Cô Là", "Bà Thìn"); otherwise a new neutral value, `anh/chị`, so the vendor card opens with "Anh/chị ơi".
- **Credit.** Settings → About lists "Map and place data © OpenStreetMap contributors" and names the menu sources.
- The places have not opted in (FR-35). This is acceptable for a course demonstration with the demo line shown; it is not acceptable for a public launch.

### 5.4 Personal data

Tour requests hold a name and a contact. Only a signed-in admin can list them; a visitor reads one request by its id. Requests are deleted 30 days after their tour date (done when the admin list is loaded). "Reset demo data" deletes them all.

## 6. Time

The server is the only clock that stamps anything.

- `serviceNow()` on the server is `settings.demo_now` when set, otherwise real time. Status updates, messages, corrections and bookings are stamped with it.
- The public snapshot carries `serverNow` and `demoNow`. In the app, `useNow()` returns `demoNow` when it is set; otherwise the device time **corrected by the difference to `serverNow`**. Without this, a phone whose clock is a minute slow would hide a fresh status, because `displayStatus` ignores an update stamped later than "now".
- The demo clock is a fixed instant, as in the prototype. It is set in the back office and applies to everyone. The visitor Settings page loses its own demo clock.
- The lunar-day note stays a browser calculation, with the limit the roadmap already records.

## 7. The API

All bodies are JSON. A write needs `Content-Type: application/json` and an `Origin` that matches the site; session cookies are `HttpOnly`, `Secure`, `SameSite=Lax`, with the `__Host-` prefix.

### Public

| Call | Does |
|---|---|
| `GET /api/snapshot` | `{ version, serverNow, demoNow, stalls, dishes, latestUpdates }` with listed stalls and dishes only and the newest update per stall. Sends an `ETag` built from `data_version`; answers `304` to a matching `If-None-Match` after reading one row. |
| `POST /api/corrections` | A visitor's "report wrong information". Same limits as today (280 characters, the four categories). |
| `POST /api/bookings` | Validated with `validateBooking` against `serviceNow()`. Returns the booking. Also writes an `outbox` row for the association (§8.4). |
| `GET /api/bookings/:id` | One booking by id, for the visitor's "My requests". |

Public writes are limited per IP address (hashed, 60 an hour; first designed as 10, raised because a whole room on one Wi-Fi shares one address) and refused when more than 200 items are already pending.

### Vendor (needs a vendor session; always acts on the session's stall)

| Call | Does |
|---|---|
| `POST /api/vendor/login` | `{ stallNumber, pin }`. Five wrong PINs lock that stall's sign-in for 15 minutes. The session lasts 30 days. |
| `POST /api/vendor/logout` | |
| `GET /api/vendor/me` | The stall, today's thread, and the status line visitors see. |
| `POST /api/vendor/messages` | `{ text }` → runs `handleVendorMessage` (§8.2) and returns the reply. |

### Admin (needs an admin session)

| Call | Does |
|---|---|
| `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me` | Password check with PBKDF2 (WebCrypto). Five wrong passwords lock sign-in for 15 minutes. The session lasts 12 hours. |
| `GET /api/admin/overview` | Every stall and dish (listed or not), corrections, bookings, the outbox, the simulator threads, the demo clock. |
| `POST /api/admin/stalls`, `PUT /api/admin/stalls/:id` | Create or replace a stall. Takes `expectedUpdatedAt` and answers `409` if someone else saved first. Takes an optional `resolvesCorrectionId` (§8.3). |
| `POST /api/admin/dishes`, `PUT /api/admin/dishes/:id` | The same for a dish. |
| `POST /api/admin/corrections/:id` | `{ status: 'rejected' \| 'pending' }`. |
| `POST /api/admin/bookings/:id` | `{ status: 'confirmed' \| 'declined' \| 'pending' }`. |
| `POST /api/admin/stalls/:id/pin` | Makes a new 6-digit PIN, stores its hash, returns the PIN once, and ends that stall's vendor sessions. |
| `POST /api/admin/zalo-sim/messages` | `{ stallId, text }`: the Zalo simulator (§8.4). |
| `PUT /api/admin/demo-clock` | `{ demoNow: string \| null }`. |
| `POST /api/admin/reset` | Puts the database back to the seed and clears statuses, messages, corrections, bookings and the outbox. Keeps the admin account and the PINs. |

Errors are `{ error: { code, message } }` with a Vietnamese or bilingual `message` the screen can show.

## 8. What changes for each kind of user

### 8.1 Visitor

- **Where data comes from.** A catalog store holds the last snapshot and saves it to the phone. Screens read stalls, dishes and statuses from it in place of the bundled arrays. The app asks for the snapshot when it opens, when the tab becomes visible, when the phone comes back online, and every 10 seconds while the tab is visible.
- **First launch.** A short loading state, then the app. If the first snapshot fails: a message and a "Try again" button. There is no bundled fallback, so nobody sees a stall the association has removed.
- **Offline.** As today, with one addition: when the phone is offline, or the last successful snapshot is more than 2 minutes old, Home, Explore and the stall page show one line, "Offline · showing what we knew at 10:42". "Saved offline · N stalls ready without data" now also requires a saved snapshot.
- **Order, vendor card, diet card, saved stalls, Safety Profile.** Unchanged; they stay on the phone. An order line or a saved stall whose dish or stall is no longer listed is dropped quietly the next time the snapshot loads.
- **Report wrong information, tour request.** Sent to the server. They need a connection: offline, the button is disabled with a line saying so, and what was typed is kept. "My requests" keeps the ids on the phone and reads each request's state from the server.
- **Settings.** "Prototype tools" becomes two links, "For vendors" (`/vendor`) and "For the association" (`/admin`), plus "Clear this phone's data". The demo clock and the simulator move to the back office.

### 8.2 Vendor

A new page, `/vendor`, in Vietnamese, built from the simulator's layout with its larger text:

```
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ Dành cho chủ quán            │   │ #5 Cơm chay Chị Mai    Thoát │
│                              │   │ Khách đang thấy:             │
│ Số quán   [ 5  ]             │   │ Đang mở · cập nhật 07:40     │
│ Mã PIN    [ ······ ]         │   ├──────────────────────────────┤
│                              │   │                   1   07:40  │
│        [ Vào ]               │   │ Đã ghi: MỞ HÀNG lúc 07:40…   │
│                              │   ├──────────────────────────────┤
│ Chưa có mã? Hỏi Hội.         │   │  [1 Mở hàng][2 Hết][3 Nghỉ]  │
└──────────────────────────────┘   │  [ Soạn tin nhắn      ][Gửi] │
                                   └──────────────────────────────┘
```

- `/vendor?stall=5` fills in the stall number, so the association can hand out one link per stall.
- Messages go through **one server function**, `handleVendorMessage(stallId, text, channel)`: it parses with `parseStatusMessage`, writes the status update or the pending correction, logs the message with its reply from `replyFor`, and returns the reply. Keywords, replies and the "Sửa: …" rule are exactly the prototype's.
- The PIN stands in for "the stall's registered number" (FR-34): a message can only change the stall whose PIN was entered.

### 8.3 Association back office

- **Sign-in** at `/admin/login`. Every other `/admin` page sends a signed-out user there.
- **Stalls** (`/admin`): today's table plus an "Sửa" link per row and "Thêm quán". Each row also shows whether the stall is listed.
- **Stall editor** (`/admin/stalls/:id`): every `Stall` field, "Đang hiển thị cho khách" (listed), "Cho phép ảnh chủ quán", a "Xác nhận hôm nay" button for the confirmation date, the stall's dishes with "Sửa" and "Thêm món", and "Tạo mã PIN mới", which shows the PIN and the vendor link once.
- **Dish editor** (`/admin/dishes/:id`): every `Dish` field: names, price range and its confirmation date, spice, ingredients, contains / may contain / removable, options, availability, how to eat, listed.
- **Corrections.** A correction is free text, so it cannot be applied by a machine. A pending item has two actions:
  - **"Sửa và duyệt"** opens the editor of that dish (or stall) with the correction shown at the top. Saving stores the edit and marks the correction approved in one batch. Saving with no change still approves it (the data was already right).
  - **"Từ chối"**, with "Hoàn tác" as today. An approved item has no undo, because the edit is not rolled back.
- **Tour requests.** As today, stored on the server.
- **Zalo (giả lập)** (`/admin/zalo`): see §8.4.
- **Công cụ trình diễn** (`/admin/tools`): the shared demo clock and "Đặt lại dữ liệu mẫu", which asks for confirmation.

### 8.4 The Zalo stand-in

`/admin/zalo` replaces `/sim/vendor`. It has two parts:

- **"Chủ quán nhắn Hội":** choose a stall, type or tap 1 / 2 / 3. The server wraps the text in an event shaped like a Zalo OA "user sends text" event, maps the sender id to a stall through a small table of mock ids (this is FR-34's "registered sender" for the Zalo channel), and calls the same `handleVendorMessage`. The reply is written to `outbox` and shown in the thread.
- **"Zalo của Hội":** the outbox messages addressed to the association. A new tour request appears here as "Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex" (FR-45).

The code has one adapter with two functions, "event → stall and text" and "send a reply". In the MVP the second writes to `outbox`. Connecting a real Official Account later means adding a public webhook route that checks Zalo's signature and making "send a reply" call Zalo's API; nothing else moves. There is **no public webhook route in the MVP**.

### 8.5 Map and walking routes

The product owner chose public servers over a self-hosted map on 24 Nov 2026 (less work; the cost is that the map is not fully offline).

- **Map.** Leaflet with OpenStreetMap's standard tiles replaces the drawn `DistrictMap` on Explore → Map and on the stall page. Pins keep the stall number and status icon; a confirmed-open pin stays green and filled. The "© OpenStreetMap contributors" credit is always visible. The map code loads only when a map is first shown.
- **Stall position.** `geo` (lat/lng) is the only position. `pos` (x/y on the drawing) is removed from `Stall`.
- **Walking route.** The stall page gets "Show walking route". Tapping it asks for the phone's location (never earlier), then asks a public OSRM foot-routing server for the path, draws it, and shows the distance and minutes. If location is refused, or the phone is more than 3 km away, the route starts from a fixed "district entrance" point kept in `settings`. A line under the button says the location is sent to a routing service to draw the route.
- **Offline.** Tiles are cached as they are viewed (cache-first, a few hundred tiles, 30 days). Tiles are never fetched in advance: OpenStreetMap's tile policy forbids it. The last route to each stall is kept on the phone. With no connection and nothing cached, the map shows the pins on a plain background, a straight line with "about 350 m", and the landmark text, with a line saying the street map needs a connection.
- **"Open in Maps"** stays for online use.
- **Back office.** The stall editor sets the position by tapping the map; the lat/lng fields stay editable.
- **Third parties at run time:** the OpenStreetMap tile server and one public routing server. Both are for light use; a demo is within that. If either is down, the app degrades to the offline behaviour above.

## 9. Delivery

- **The prototype stays where it is** until the product owner says otherwise. The usability test kit is written against the prototype's screens (visitor demo clock, `/sim/vendor`). The MVP is built on a git branch `mvp` and deployed as a Pages preview (`mvp.streetbite.pages.dev`) with its own D1 database. The prototype's commit is tagged `prototype-v1`. Moving the MVP to `streetbite.pages.dev` is one deploy from `main` after the merge. (My call.)
- **Order of work**, each step ending with something that runs:
  1. Functions scaffold, D1 schema, test fixtures and the 12-place demo data (§5.3), `GET /api/snapshot`; the visitor app reads the snapshot (offline cache, staleness line, clock correction).
  2. Vendor: PIN sign-in, `/vendor`, `handleVendorMessage`; the status reaches a second device.
  3. Visitor writes: corrections and tour requests on the server.
  4. Admin: sign-in, corrections, tour requests, stall and dish editors, PINs.
  5. Zalo stand-in, outbox, demo tools, reset.
  6. Map: Leaflet, pins, tile cache, walking route, the map picker in the stall editor.
  7. End-to-end scenarios, accessibility checks, README, roadmap and requirements updates, a presentation script.
- **Tests.**
  - The existing domain tests stay as they are.
  - API tests run against a real local D1 (Miniflare), not a hand-written fake.
  - Component tests fill the catalog store from the seed module.
  - End-to-end tests run against `wrangler pages dev` with a seeded local database and include one two-context scenario (a vendor sends "2"; a visitor's page shows "Sold out" without a reload).
  - The axe checks cover the new pages.
- **Secrets and setup.** D1 ids go in `wrangler.toml`. The admin password is set by a script that hashes it locally and writes the row; it is never committed.

## 10. Risks

1. **Pages Functions.** Wrangler 4.166 already steers new projects from Pages to Workers (creating this project needed `--force`). **Checked on 24 Nov 2026 with a throwaway Pages project and D1 database (both deleted afterwards):** a Hono catch-all Function in `functions/api/[[route]].ts` that imports `src/domain/status.ts` unchanged, a `wrangler.toml` with `pages_build_output_dir` and a `[[d1_databases]]` binding, D1 migrations, a batched write, the `ETag` / `304` path, `_routes.json` and the SPA fallback all work, both under `wrangler pages dev` with a local D1 and deployed on `pages.dev`. Not checked: a separate D1 database for preview deployments (`[env.preview]`) on the real `streetbite` project. If that fails, the MVP gets its own Pages project until it replaces the prototype. If Pages Functions is ever withdrawn, the same Hono app is deployed as a Worker with static assets.
2. **Free limits.** Asking every 10 seconds from 40 phones for 20 minutes is about 5,000 requests; the free plan allows 100,000 a day. A `304` reads one row.
3. **Venue Wi-Fi.** If the room's network fails, the visitor app still shows its last snapshot, and a phone hotspot is enough for the three demo devices.
4. **Public map servers.** The tile and routing servers are outside our control. Before the presentation, open the map and one route on each demo phone so both are cached.
5. **The audience.** The public endpoints can only create pending items, and those are rate-limited. "Đặt lại dữ liệu mẫu" restores a clean state in one tap.

## 11. Requirement coverage

| Requirement | In the MVP |
|---|---|
| FR-34 registered sender | Vendor PIN session; mock sender ids in the Zalo stand-in |
| FR-35 opt-in and photo consent | `listed` and `allowOwnerPhotos` editable in the stall editor; no consent paperwork flow |
| FR-43 edit stall and dish data | Yes |
| FR-44 staff sign-in | Yes, one shared account |
| FR-45 tour requests pushed to Zalo | Mocked through the outbox |
| FR-24 offline routes on real tiles | Partly: real tiles and walking routes online; offline shows viewed tiles and the last route |
| FR-25 audio | No |

## 12. Left to the builder

- File layout under `app/functions/`, SQL column types and indexes, how the catalog store is split into hooks.
- The look of the new forms, following `docs/requirements/05-design-system.md` and the existing `adm-*` styles.
- The exact Vietnamese wording of new labels and errors, in the register of the existing back office, then one pass by a native reader.
- The test tooling for Functions (for example `getPlatformProxy` or the Workers Vitest pool), whichever works with the installed Vitest.
- Whether the editors save a whole document or field by field on the client; the API takes the whole document.

## 13. Calls made by the designer, not by the product owner

1. Vendors sign in with a stall number and a 6-digit PIN (the product owner saw this as a proposal and did not object).
2. The demo clock is shared, lives on the server, and is set in the back office.
3. No bundled stall data in the visitor app; the first launch needs a connection.
4. Corrections and tour requests need a connection.
5. Approving a correction means editing the data ("Sửa và duyệt"); approved items cannot be undone.
6. Stalls and dishes are unlisted, never deleted.
7. One admin account.
8. Hono as the router.
9. The MVP goes to a preview address first; the prototype keeps `streetbite.pages.dev` for the usability test.
10. No public Zalo webhook route.
11. Tour requests are deleted 30 days after the tour date.
12. Map details in §8.5: route only on request, a fixed start point when location is refused, `pos` removed, the map picker in the stall editor.
13. Demo data details in §5.3: which 12 places, the price `source` field, the `demo` flag and its fixed line, the neutral `anh/chị` owner term, test fixtures kept apart from demo data.
