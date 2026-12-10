# 02 — Backend (`app/server/`, `app/functions/`, `app/migrations/`)

Runtime: Cloudflare Pages Function. `functions/api/[[route]].ts` → `handle(app)`; `public/_routes.json` limits code to `/api/*`. Bindings (`server/env.ts`): `DB: D1Database`, `SEED: 'demo' | 'fixtures'` (`wrangler.toml` sets `demo`; e2e passes `fixtures`).

## Global behaviour (`server/app.ts`)
- Every non-GET/HEAD: `Origin` header must equal the request origin (else 403 `forbidden_origin`) and `Content-Type: application/json` (except `POST /api/admin/photos`, raw image).
- Responses default `Cache-Control: no-store`. Errors → `{ error: { code, message, fields? } }` (`ApiErrorBody` in `src/shared/api.ts`). Throw with `fail(status, code, message, fields?)` from `server/http.ts`; `readBody(c, msg)` parses JSON object.
- Unknown → 404 `not_found`.

## Endpoints
| Method path | Auth | Purpose | File |
|---|---|---|---|
| `GET /api/health` | – | liveness (e2e waits on it) | app.ts |
| `GET /api/snapshot` | – | all listed stalls/dishes + latest statuses + tour + usdRate + demoNow; ETag `"v<data_version>"`, honours `If-None-Match` → 304; calls `ensureSeeded` | public.ts |
| `POST /api/corrections` | rate-limit | visitor report (`stallId,dishId?,text≤280,category`) → pending correction + Zalo outbox note | public.ts |
| `POST /api/bookings` | rate-limit | tour booking request (validated by `validateBooking`/`validateTourBooking`; max 200 pending) | public.ts |
| `GET /api/bookings/:id` | UUID | visitor polls own booking | public.ts |
| `POST /api/card-views` | own limit (300/h) | anonymous count of order-card opens per stall/day | public.ts |
| `POST /api/registrations` | rate-limit | stall asks to be listed | registrations.ts |
| `GET /api/say?q=<text>` | rate-limit (only uncached phrases) | pronunciation audio proxy (Google TTS), cached in Cache API | say.ts |
| `GET /api/photos/:id` | – | uploaded photo bytes (`id` = 32 hex) | photos.ts |
| `POST /api/vendor/login` `/logout`, `GET /vendor/me`, `POST /vendor/messages` | PIN / vendor cookie | stall number + PIN → session (30 d); `me` returns stall + thread + latest; `messages` parses text (`1/2/3`, words) via `handleVendorMessage` — the stall is always the session's | vendor.ts |
| `POST /api/admin/login` `/logout`, `GET /admin/me`, `GET /admin/overview` | password / admin cookie | session 12 h; overview = `AdminOverview` (shared/api.ts): username, accounts, registrations, dashboard, all stalls (+`updatedAt`,`hasPin`)/dishes incl. unlisted, latestUpdates, corrections, bookings, outbox, threads; also purges bookings older than 30 days | admin.ts |
| `POST /api/admin/stalls/:id/ask` | admin | message a vendor (simulated Zalo) | admin.ts |
| `POST /api/admin/corrections/:id`, `/bookings/:id` | admin | resolve (reject/pending, confirm/decline) | admin.ts |
| `POST /api/admin/zalo-sim/messages` | admin | play a vendor Zalo message through `receiveZaloEvent` | admin.ts |
| `PUT /api/admin/demo-clock` | admin | set/clear shared demo clock (ISO or null) | admin.ts |
| `POST /api/admin/reset` | admin, body `{confirm:'RESET'}` | `seedDatabase` (keeps accounts, PINs, uploads) | admin.ts |
| `POST /api/admin/stalls`, `PUT /admin/stalls/:id`, `POST /admin/dishes`, `PUT /admin/dishes/:id` | admin | validated create/update; update needs `expectedUpdatedAt` (409 on conflict); may `resolvesCorrectionId` | adminEdit.ts |
| `POST /api/admin/stalls/:id/pin` | admin | generate new 6-digit PIN (shown once; lifts lock, ends old sessions) | adminEdit.ts |
| `POST /api/admin/photos` | admin | raw image body (Content-Type image/jpeg|png|webp) + query `kind=thumb|large&width=&height=` → 201 `{id,url,kind,width,height}`; size caps per kind | photos.ts |
| `POST /api/admin/registrations/:id/approve` `/reject` | admin | approve creates an unlisted stall draft | registrations.ts |

Client counterpart for every row: `src/api/client.ts` (named helpers like `vendorLogin`, `saveStall`, `sendBooking`). Add a type to `src/shared/api.ts` when both sides need it.

## DB schema (`migrations/`)
- `0001_init`: `stalls(id,number,doc JSON,updated_at)`, `dishes(id,stall_id,doc JSON,updated_at)` — **entities are stored as JSON `doc`**, mapped by `rowToStall/rowToDish` in `db.ts`; `status_updates`, `messages`, `corrections`, `bookings`, `outbox`, `vendor_access(pin_hash,pin_salt,failed_attempts,locked_until)`, `admins`, `sessions(token_hash,kind,stall_id,username,expires_at)`, `settings(key,value)`, `rate_limits`, `zalo_senders`.
- `0002_photos`: `uploads(id,kind,mime,bytes BLOB,width,height,created_at,created_by)`; `admins.last_sign_in`; `bookings.resolved_by`.
- `0003_registrations`: `registrations(...)`.
- `0004_card_views`: `card_views(day,stall_id,count)`.
- `settings` keys: `data_version`, `demo_now`, `entrance` (lat/lng JSON), `tour` (JSON), `usd_rate`.
- New migration = new numbered file; update README's list and `migrations.test.ts` if it enumerates.

## Data versioning & sync
Any write that changes what visitors see must `bumpVersion(db)` (inside the same `db.batch`) so the snapshot ETag changes; clients poll every 10 s (`src/state/sync.ts`). Forgetting this = visitors never see the change.

## Seeding (`seed.ts`)
`ensureSeeded(env)` seeds on first request when `data_version` is missing: `datasetFor(env)` = `DEMO` (27 stalls `d01…d27`) or `FIXTURES` (8 stalls `s01…`). The 9 demo stalls in `DEMO_OPENED` (`demoStatus.ts`: d03 d04 d06 d08 d09 d10 d13 d14 d17) get a standing "open" vendor report whose `message_id` is `demo-standing@HH:MM`; `updateOf` in `db.ts` re-dates it to that time of the current (demo-clock) Vietnam day on every read, so they always read "Open · updated 07:40" until the vendor sends something. The other demo stalls read "Usually open · not confirmed today". `seedDatabase` wipes stalls/dishes/statuses/messages/corrections/bookings/registrations/outbox/zalo_senders/card_views/rate_limits, re-inserts, resets settings; **not** admins, vendor_access, sessions, uploads.

## Auth (`auth.ts`, `password.ts`)
- Cookies `__Host-sb_admin` / `__Host-sb_vendor`, HttpOnly; D1 stores only `sha256(token)`. Secrets hashed with WebCrypto (`hashSecret/verifySecret`); no imports in `password.ts` so Node scripts can reuse it.
- 5 failed attempts → locked 15 min (`MAX_FAILED_ATTEMPTS`, `LOCK_MS`). Sessions/locks/rate-limits use **real time**, never the demo clock. Service-visible times (statuses, messages) use `serviceNow()` (demo clock when set).
- `requireVendor(c)` → `{stallId}`; `requireAdmin(c)` → `{username}`. Vietnamese user-facing error strings live in `auth.ts` constants.
- Create/change admin password: `npm run admin:password -- local|remote [user]` with env `SB_ADMIN_PASSWORD`.

## Other server modules
- `vendorMessage.ts` + `src/domain/status.ts` (`parseStatusMessage`, `replyFor`) — the only place vendor text becomes a status.
- `zalo.ts` — simulated Zalo OA: `simulatedEvent`, `receiveZaloEvent`, `sendZaloReply`, `notifyAssociation` (queues to `outbox`; run inside the batch of the write it announces).
- `photoStore.ts` — `PhotoStore` interface; swap `photoStoreOf` to move to R2; URLs stay `/api/photos/<id>`.
- `rateLimit.ts` — `hitLimit(db,key,limit,windowSec,nowMs)`, `clientKey(request)` (hashed IP).
- `settings.ts` — `readTour`, `readUsdRate` with defaults (`DEFAULT_TOUR` in `domain/tour.ts`, `DEFAULT_USD_RATE`=26000 in `domain/stallFacts.ts`).
- `testing.ts` — `makeTestEnv({seed})` (local D1 via wrangler/miniflare), `call(env,method,path,{...})` (adds Origin/JSON), `signInVendor/Admin`. Use these in every `server/*.test.ts`.

## Env / secrets
`.env` (repo root, git-ignored) holds `SB_ADMIN_PASSWORD[_LAN|_MINH|_THU]` and `SB_PIN_STALL_01…12` for the live site. No `.dev.vars`. Deploy: see README "Deploy" (`wrangler pages deploy dist --project-name streetbite --branch main`; migrations with `--remote`).
