# 02 — Backend (`app/server/`, `app/functions/`, `app/migrations/`)

Runtime: Cloudflare Pages Function. `functions/api/[[route]].ts` → `handle(app)`; `public/_routes.json` limits code to `/api/*`. Bindings (`server/env.ts`): `DB: D1Database`, `SEED: 'demo' | 'fixtures'` (`wrangler.toml` sets `demo`; e2e passes `fixtures`), and the optional channel secrets (see "Env / secrets").

## Global behaviour (`server/app.ts`)
- Every non-GET/HEAD: `Origin` header must equal the request origin (else 403 `forbidden_origin`) and `Content-Type: application/json` (except `POST /api/admin/photos`, raw image). `/api/hooks/*` skip both: Zalo's and the gateway's servers send no Origin; each hook checks its own signature or secret.
- `dispatchOutbox` (`dispatch.ts`) runs after every non-GET once `ZALO_OA_ACCESS_TOKEN` or `SMS_GATEWAY_URL`+`SMS_GATEWAY_TOKEN` is set: it sends the outbox rows **written during that request** (rowid above the max read before it), via `waitUntil`. `destinations(row, linked, associationUserId)`: `association` → `ZALO_ASSOCIATION_USER_ID`; `zalo-sim-<stall>`/`sms-sim-<stall>` → the stall's linked `zalo:`/`sms:` senders; `zalo:<id>`/`sms:<phone>` → that sender; another `sms` recipient → the phone if it reads as one; ids `sim:…` (replies to the admin simulator) and e-mail → nowhere. A failed send is logged; the row stays as the record. With no channel set it does nothing, not even a read.
- Responses default `Cache-Control: no-store`. Errors → `{ error: { code, message, fields? } }` (`ApiErrorBody` in `src/shared/api.ts`). Throw with `fail(status, code, message, fields?)` from `server/http.ts`; `readBody(c, msg)` parses JSON object.
- Unknown → 404 `not_found`.

## Endpoints
| Method path | Auth | Purpose | File |
|---|---|---|---|
| `GET /api/health` | – | liveness (e2e waits on it) | app.ts |
| `GET /api/snapshot` | – | all listed stalls/dishes + latest statuses + tour + usdRate + demoNow; ETag `"v<data_version>"`, honours `If-None-Match` → 304; calls `ensureSeeded` | public.ts |
| `POST /api/corrections` | rate-limit | visitor report (`stallId,dishId?,text≤280,category`) → pending correction + Zalo outbox note | public.ts |
| `POST /api/bookings` | rate-limit | tour booking request, validated only by `validateTourBooking` against the configured tour and the places already taken on that date (`seatsTaken` in `tourSeats.ts`; 409 `full`); bumps the version (places left are in the snapshot as `tourTaken`); max 200 pending | public.ts |
| `GET /api/bookings/:id` | UUID | visitor polls own booking | public.ts |
| `POST /api/card-views` | own limit (300/h) | anonymous count of order-card opens per stall/day | public.ts |
| `POST /api/registrations` | rate-limit | stall asks to be listed | registrations.ts |
| `GET /api/translate?q=<text>` | rate-limit 30 / 10 min (only uncached) | visitor's typed cook note (≤120 chars) → Vietnamese via Google's unofficial endpoint, cached in Cache API; `{vi}` or an error the client turns into "not translated" | translate.ts |
| `GET /api/say?q=<text>` | rate-limit (only uncached phrases) | pronunciation audio proxy (Google TTS), cached in Cache API | say.ts |
| `GET /api/photos/:id` | – | uploaded photo bytes (`id` = 32 hex) | photos.ts |
| `POST /api/vendor/login` `/logout`, `GET /vendor/me`, `POST /vendor/messages` | PIN / vendor cookie | stall number + PIN → session (30 d); `me` returns stall + thread + latest + open tour `checks` + association `notices` + `dishes` (id, name, price) + `pending` vendor changes; `messages` parses text (`1/2/3/4`, words, `có/không`, `Sửa: …`) via `handleVendorMessage` — the stall is always the session's | vendor.ts |
| `POST /api/vendor/tour-checks/:id` | vendor | answer the association's question about a tour group, body `{answer:'yes'|'no'}` (only this stall's open questions) | vendor.ts |
| `POST /api/vendor/dishes/:id/confirm` | vendor | `{}`; the vendor confirms the dish's facts (`vendorConfirm`: `vendorConfirmedOn` and `stallConfirmedOn` = today); live, logged as an approved `vendor` correction (category `ingredients`); 404 for another stall's dish, 409 if changed meanwhile. `PUT /api/admin/dishes/:id` keeps `stallConfirmedOn` only while the facts are unchanged (`withoutStaleStallConfirmation`) | vendor.ts, adminEdit.ts |
| `PUT /api/vendor/dishes/:id/price`, `PUT /api/vendor/hours` | vendor | own price `{min,max}` / usual hours `{opens,usuallyEndsBy}` (rules in `domain/vendorEdit.ts`); live at once (bumpVersion) and logged as an approved `vendor` correction; 409 if the row changed meanwhile | vendor.ts |
| `POST /api/vendor/changes` | vendor | `{text,dishId?}` → pending `vendor` correction (ingredients/diet/other) for the association; max 20 waiting per stall | vendor.ts |
| `POST /api/admin/login` `/logout`, `GET /admin/me`, `GET /admin/overview` | password / admin cookie | session 12 h; overview = `AdminOverview` (shared/api.ts): username, accounts, registrations, dashboard, all stalls (+`updatedAt`,`hasPin`)/dishes incl. unlisted, latestUpdates, corrections, bookings, outbox, threads, `tour`, `tourChecks`; also purges bookings (and their checks) older than 30 days | admin.ts |
| `POST /api/admin/stalls/:id/ask` | admin | message a vendor (simulated Zalo) | admin.ts |
| `POST /api/admin/corrections/:id`, `/bookings/:id` | admin | resolve (reject/pending, confirm/decline); a booking decision also queues `decisionNotices` (each stop's Zalo + the requester's SMS/e-mail) and bumps the version | admin.ts |
| `POST /api/admin/bookings/:id/ask-stalls` | admin | ask every stop of the tour about this group (`askStops`: a `tour_checks` row + a Zalo message per stop) | admin.ts |
| `PUT /api/admin/tour` | **manager** | validated `TourConfig` → `settings.tour`; bumps the version | admin.ts |
| `POST /api/admin/zalo-sim/messages` | admin | play a vendor message: `{stallId,text,channel?}`; `zalo` (default) through `receiveZaloEvent`, `sms` through `receiveSms` (reply without diacritics, outbox `sms` to `sms-sim-<stallId>`) | admin.ts |
| `PUT /api/admin/demo-clock` | admin | set/clear shared demo clock (ISO or null) | admin.ts |
| `POST /api/admin/reset` | **manager**, body `{confirm:'RESET'}` | `seedDatabase` (keeps accounts, PINs, uploads, audit log) | admin.ts |
| `POST /api/admin/stalls`, `PUT /admin/stalls/:id`, `POST /admin/dishes`, `PUT /admin/dishes/:id` | admin | validated create/update; update needs `expectedUpdatedAt` (409 on conflict); may `resolvesCorrectionId` | adminEdit.ts |
| `POST /api/hooks/zalo` | `X-ZEvent-Signature` = `mac=`sha256(app id + raw body + timestamp + OA secret), `app_id`, ±15 min | 404 until `ZALO_APP_ID`+`ZALO_OA_SECRET`; handles `user_send_text` only. Sender `zalo:<user id>`: `MA <số quán> <PIN>` links it (`checkVendorPin`, same lock-out); unknown → `LINK_HELP`; linked → `handleVendorMessage` with channel `zalo` and id `zalo:<msg_id>` (a repeat is ignored). Reply to the outbox, id `<message id>>…` | hooks.ts |
| `POST /api/hooks/sms` | `Authorization: Bearer <SMS_WEBHOOK_SECRET>` | 404 until the secret; `{from,text,id?}`, `from` → `+84…` (`normalisePhone`); same as Zalo with sender `sms:+84…`, channel `sms`; reply without diacritics, returned and queued to `sms:+84…` | hooks.ts |
| `GET /api/admin/audit` | admin | latest 200 `audit_log` rows, newest first | accounts.ts |
| `POST /api/admin/account/password` | admin | `{current,next}` own password (`passwordProblem`); a wrong current counts as a sign-in try; ends the account's other sessions | accounts.ts |
| `POST /api/admin/accounts`, `…/:username/password`, `…/:username/unlock`, `PUT …/:username/role`, `POST …/:username/remove` | **manager** | add (`{username,role}` → one-time `password`), new one-time password (ends its sessions), unlock, role, remove; never on yourself for password/remove; 409 when it would leave no manager | accounts.ts |
| `POST /api/admin/stalls/:id/pin` | admin | generate new 6-digit PIN (shown once; lifts lock, ends old sessions) | adminEdit.ts |
| `POST /api/admin/photos` | admin | raw image body (Content-Type image/jpeg|png|webp) + query `kind=thumb|large&width=&height=` → 201 `{id,url,kind,width,height}`; size caps per kind | photos.ts |
| `POST /api/admin/registrations/:id/approve` `/reject` | admin | approve creates an unlisted stall draft; both text the applicant (`notifyContact`, SMS or e-mail by the contact's form) | registrations.ts |

Client counterpart for every row: `src/api/client.ts` (named helpers like `vendorLogin`, `saveStall`, `sendBooking`). Add a type to `src/shared/api.ts` when both sides need it.

## DB schema (`migrations/`)
- `0001_init`: `stalls(id,number,doc JSON,updated_at)`, `dishes(id,stall_id,doc JSON,updated_at)` — **entities are stored as JSON `doc`**, mapped by `rowToStall/rowToDish` in `db.ts`; `status_updates`, `messages`, `corrections`, `bookings`, `outbox`, `vendor_access(pin_hash,pin_salt,failed_attempts,locked_until)`, `admins`, `sessions(token_hash,kind,stall_id,username,expires_at)`, `settings(key,value)`, `rate_limits`, `zalo_senders`.
- `0002_photos`: `uploads(id,kind,mime,bytes BLOB,width,height,created_at,created_by)`; `admins.last_sign_in`; `bookings.resolved_by`.
- `0003_registrations`: `registrations(...)`.
- `0004_card_views`: `card_views(day,stall_id,count)`.
- `0005_tour_checks`: `tour_checks(id,booking_id,stall_id,asked_at,answer NULL|0|1,answered_at)` — the association's question to each stop about one group.
- `0006_roles_audit`: `admins.role` (`manager`/`staff`, default staff; `hoi` → manager) and `audit_log(id,at,username,action,target,detail)`; `seedDatabase` keeps both.
- `corrections.source`: `visitor`, `vendor` (messages, change form, own price/hours edits logged as `approved` with `resolved_by='chủ quán'`), `regular` (old rows only). `messages.channel`: `web`, `zalo_sim`, `sms_sim`, `zalo`, `sms` (the last two from the real hooks). `zalo_senders.sender_id`: `zalo-sim-<stall>` (the stand-in; re-made by the seed), `zalo:<id>`, `sms:+84…` (real; kept by the seed, removed by a new PIN for the stall). `outbox.channel`: `zalo`, `sms`, `email`.
- `settings` keys: `data_version`, `demo_now`, `entrance` (lat/lng JSON), `tour` (JSON), `usd_rate`.
- New migration = new numbered file; update README's list and `migrations.test.ts` if it enumerates.

## Data versioning & sync
Any write that changes what visitors see must `bumpVersion(db)` (inside the same `db.batch`) so the snapshot ETag changes; clients poll every 10 s (`src/state/sync.ts`). Forgetting this = visitors never see the change.

## Seeding (`seed.ts`)
`ensureSeeded(env)` seeds on first request when `data_version` is missing: `datasetFor(env)` = `DEMO` (27 stalls `d01…d27`) or `FIXTURES` (8 stalls `s01…`). The 9 demo stalls in `DEMO_OPENED` (`demoStatus.ts`: d03 d04 d06 d08 d09 d10 d13 d14 d17) get a standing "open" vendor report whose `message_id` is `demo-standing@HH:MM`; `updateOf` in `db.ts` re-dates it to that time of the current (demo-clock) Vietnam day on every read, so they always read "Open · updated 07:40" until the vendor sends something. The other demo stalls read "Usually open · not confirmed today". `seedDatabase` wipes stalls/dishes/statuses/messages/corrections/bookings/tour_checks/registrations/outbox/zalo_senders/card_views/rate_limits, re-inserts, resets settings; **not** admins, vendor_access, sessions, uploads.

## Auth (`auth.ts`, `password.ts`)
- Cookies `__Host-sb_admin` / `__Host-sb_vendor`, HttpOnly; D1 stores only `sha256(token)`. Secrets hashed with WebCrypto (`hashSecret/verifySecret`); no imports in `password.ts` so Node scripts can reuse it.
- 5 failed attempts → locked 15 min (`MAX_FAILED_ATTEMPTS`, `LOCK_MS`). Sessions/locks/rate-limits use **real time**, never the demo clock. Service-visible times (statuses, messages) use `serviceNow()` (demo clock when set).
- `requireVendor(c)` → `{stallId}`; `requireAdmin(c)` → `{username, role}` (role read from `admins` on each request; a removed account gets 401); `requireManager(c)` → 403 `forbidden` for staff. Every back-office write adds `audit(db, username, action, target, detail)` (`server/audit.ts`) to its batch; never put a password or PIN in `detail`. Vietnamese user-facing error strings live in `auth.ts` constants.
- Create/change admin password: `npm run admin:password -- local|remote [user]` with env `SB_ADMIN_PASSWORD`.

## Other server modules
- `vendorMessage.ts` + `src/domain/status.ts` (`parseStatusMessage`, `replyFor`) — the only place vendor text becomes a status.
- `vendorMessage.ts` also has `dishesOf` and `vendorChange` (a pending vendor correction with `guessDish`/`guessCategory` from `domain/vendorEdit.ts`).
- `zalo.ts` — simulated Zalo OA: `simulatedEvent`, `receiveZaloEvent`, `sendZaloReply`, `notifyAssociation` (queues to `outbox`; run inside the batch of the write it announces); simulated SMS: `receiveSms`, `smsRecipient`. Simulator replies have ids `sim:…`, so `dispatch.ts` never sends them. `stallForSender` is shared with the real hooks.
- `src/domain/senderLink.ts` — `parseLink` ("MA 5 482913", "mã 5 482913"), `LINK_HELP`, `linkedReply`, `normalisePhone` (`0912…`/`84912…` → `+84912…`).
- `tourChecks.ts` — tour groups and stalls (review note A1): `askStops`, `answerCheck`, `openChecksFor`, `noticesFor`, `decisionNotices`, `notifyContact`, `vendorRecipient`.
- `tourSeats.ts` — `seatsTaken(db, fromDate)`: people per date in pending + confirmed requests.
- `photoStore.ts` — `PhotoStore` interface; swap `photoStoreOf` to move to R2; URLs stay `/api/photos/<id>`.
- `rateLimit.ts` — `hitLimit(db,key,limit,windowSec,nowMs)`, `clientKey(request)` (hashed IP).
- `settings.ts` — `readTour`, `readUsdRate` with defaults (`DEFAULT_TOUR` in `domain/tour.ts`, `DEFAULT_USD_RATE`=26000 in `domain/stallFacts.ts`).
- `testing.ts` — `makeTestEnv({seed})` (local D1 via wrangler/miniflare), `call(env,method,path,{...})` (adds Origin/JSON), `signInVendor/Admin`. Use these in every `server/*.test.ts`.

## Env / secrets
`.env` (repo root, git-ignored) holds `SB_ADMIN_PASSWORD[_LAN|_MINH|_THU]` and `SB_PIN_STALL_01…12` for the live site. No `.dev.vars`.
Real channels (Pages secrets, `wrangler pages secret put`; none set today, so the hooks answer 404 and nothing is sent): `ZALO_APP_ID`, `ZALO_OA_SECRET` (webhook check), `ZALO_OA_ACCESS_TOKEN` (sending; expires, renew it), `ZALO_ASSOCIATION_USER_ID` ("Zalo của Hội"), `SMS_WEBHOOK_SECRET`, `SMS_GATEWAY_URL`, `SMS_GATEWAY_TOKEN`. Steps in README "Deploy". `GET /api/vendor/me` returns `channels` (which are on) so `/vendor` shows how to link. Deploy: see README "Deploy" (`wrangler pages deploy dist --project-name streetbite --branch main`; migrations with `--remote`).
