# StreetBite MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-device StreetBite prototype into an MVP for the course presentation: shared data on a server, a real vendor page, a signed-in back office that edits data, a Zalo stand-in, a real map with walking routes, and 12 real demo places.

**Architecture:** The React app stays a static Cloudflare Pages site. A Hono app, mounted as one catch-all Pages Function under `/api/*`, reads and writes a D1 database and imports the existing pure rules from `app/src/domain/`. The visitor app keeps the last server snapshot in `localStorage` and polls every 10 seconds; orders, saved stalls and the Safety Profile stay on the phone.

**Tech Stack:** Existing: Vite, React, TypeScript (strict), React Router, Zustand, `vite-plugin-pwa`, Vitest, Playwright + axe. New: Hono, Wrangler 4 (Pages Functions, D1), `@cloudflare/workers-types`, Leaflet.

**Spec:** `docs/superpowers/specs/2026-11-24-streetbite-mvp-design.md`. Demo-data research: `docs/demo-data/`. Read both before starting.

## Global Constraints

- Repository root is `streetbite/`; the app is in `streetbite/app/`. Paths below are relative to `streetbite/app/` unless they start with `docs/`. Run commands from `app/`.
- Work on git branch `mvp`. `main` and `https://streetbite.pages.dev` stay the prototype until the product owner says otherwise. Never run `wrangler pages deploy` with `--branch main`.
- Commit after every task with the message in its last step: short `type: summary` subject, no AI attribution lines, and add files by name (never `git add -A` or `git add .`). Do not commit `../.claude/` or `../package-lock.json`.
- `src/domain/` stays pure: no DOM, no `fetch`, no storage. The server imports it unchanged. Existing domain tests must keep passing untouched, except where a task names a change.
- **Two clocks on the server.** `serviceNow()` (the demo clock when set, else real time) stamps status updates, messages, corrections and bookings and is what booking validation uses. **Real time** (`Date.now()`) is used for sessions, lock-outs and rate limits. Never mix them.
- All clock and calendar logic uses `Asia/Ho_Chi_Minh` through `src/domain/time.ts`. Components use `useNow()`, never `new Date()`.
- Every write that changes what visitors see adds 1 to `settings.data_version` in the same `db.batch`.
- API bodies are JSON. Errors are `{ "error": { "code": string, "message": string } }`; `message` is Vietnamese for vendor and admin routes and English for public routes. Codes: `invalid` (400), `unauthorized` (401), `forbidden_origin` (403), `not_found` (404), `conflict` (409), `locked` (423), `rate_limited` (429), `too_many_pending` (429).
- Every non-GET request must carry `Content-Type: application/json` and an `Origin` equal to the request URL's origin, or it gets `forbidden_origin` / `invalid`. Every API response carries `Cache-Control: no-store`.
- Session cookies: `__Host-sb_admin` (12 h) and `__Host-sb_vendor` (30 days), `Path=/; HttpOnly; Secure; SameSite=Lax`. The database stores only the SHA-256 of the token.
- Visitor-facing strings come from the `t()` dictionaries in English and Vietnamese. Vendor and back-office screens are Vietnamese only, with `lang="vi"`.
- A demo dish never has `vendorConfirmedOn` or `associationVerifiedOn`. Do not change `dietFit` or `isConfirmed`.
- Menus are never invented: every demo place name, address, position, opening hour, dish name and price comes from `docs/demo-data/`. Ingredients follow the standard recipe (the product owner's decision).
- Touch targets ≥ 44 × 44 px; colours only through the existing CSS tokens; status always as icon plus words.
- TypeScript `strict`; no `any`.
- Server test files start with `// @vitest-environment node` and run against a real local D1 through the helper of Task 1, never a hand-written fake.

## Review Focus

1. **A phone with a wrong clock** (minutes slow, or another time zone): a status sent a moment ago must still show. (Task 4)
2. **The server is unreachable or answers garbage mid-session:** the app keeps its last snapshot, shows the staleness line and does not crash or wipe data. (Task 4)
3. **Saved things that no longer exist:** an order line or saved stall whose dish or stall was unlisted is dropped quietly, and the order page still renders. (Task 4)
4. **Hostile or sloppy input to the API:** missing `Origin`, a non-JSON body, wrong types, a 10,000-character text, an unknown stall id; each gets a 4xx with the error shape, never a 500, and writes nothing. (Tasks 5, 7, 9)
5. **A vendor reaching past their stall:** guessing PINs, or sending a `stallId` in the body while signed in for another stall. (Task 5)

---

## File Structure

```
app/
  wrangler.toml                     Pages config, D1 binding, SEED variable
  migrations/0001_init.sql          every table of spec §5.1 plus zalo_senders
  functions/api/[[route]].ts        three lines: export onRequest = handle(app)
  server/
    env.ts                          Env type (DB, SEED)
    app.ts                          builds the Hono app: guards, error shape, mounts routes
    http.ts                         ApiError, json helpers, origin and content-type guard
    clock.ts                        serviceNow, getDemoNow, setDemoNow
    db.ts                           row <-> domain mapping, bumpVersion, small queries
    seed.ts                         seedDatabase, ensureSeeded, dataset for SEED
    snapshot.ts                     buildSnapshot
    password.ts                     PBKDF2 hash and verify (no imports)
    auth.ts                         sessions, cookies, requireAdmin, requireVendor
    rateLimit.ts                    hitLimit, clientKey
    vendorMessage.ts                handleVendorMessage
    zalo.ts                         Zalo event shape, sender mapping, reply to outbox
    routes/public.ts                snapshot, corrections, bookings
    routes/vendor.ts                login, logout, me, messages
    routes/admin.ts                 everything under /api/admin
    testing.ts                      makeTestEnv, call (test helper only)
    *.test.ts                       next to the file they test
  scripts/set-admin-password.ts     hashes SB_ADMIN_PASSWORD, writes the admins row
  src/
    shared/api.ts                   DTO types used by server and client
    fixtures/stalls.ts, dishes.ts   the 8 fictional stalls (moved from src/data)
    demo/places.ts                  the 12 real places
    domain/validate.ts              validateStall, validateDish
    domain/geo.ts                   distanceM, straightLine, formatDistance
    api/client.ts                   fetch wrapper, typed calls
    state/catalog.ts                snapshot store, selectors, clock
    state/sync.ts                   polling
    state/admin.ts                  back-office store
    state/routes.ts                 last walking route per stall
    screens/vendor/VendorPage.tsx
    screens/admin/AdminLogin.tsx, AdminGuard.tsx, AdminStallEdit.tsx,
                  AdminDishEdit.tsx, AdminZalo.tsx, AdminTools.tsx
    ui/StallMap.tsx                 Leaflet map (lazy loaded)
    ui/StaleLine.tsx, DemoLine.tsx
```

Removed by the end: `src/data/stalls.ts`, `src/data/dishes.ts`, `src/screens/sim/VendorSim.tsx`, `src/ui/DistrictMap.tsx`, the `useService` store and `Stall.pos`.

---

### Task 1: Branch, Functions scaffold, schema, test harness

**Files:**
- Create: `wrangler.toml`, `migrations/0001_init.sql`, `functions/api/[[route]].ts`, `server/env.ts`, `server/app.ts`, `server/http.ts`, `server/testing.ts`, `server/app.test.ts`, `tsconfig.server.json`, `public/_routes.json`
- Modify: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`

**Interfaces:**
- Produces:
  - `interface Env { DB: D1Database; SEED: 'demo' | 'fixtures' }` in `server/env.ts`
  - `const app: Hono<{ Bindings: Env }>` in `server/app.ts`, base path `/api`
  - `class ApiError extends Error { constructor(status: number, code: string, message: string) }` and `function fail(status, code, message): never` in `server/http.ts`
  - `makeTestEnv(): Promise<{ env: Env; dispose(): Promise<void> }>`: a fresh local D1 with every migration applied
  - `call(env: Env, method: string, path: string, opts?: { body?: unknown; cookie?: string; origin?: string | null; contentType?: string | null; ip?: string }): Promise<Response>`: calls `app.request('http://test.local' + path, …, env)`; defaults `origin` to `http://test.local` and `contentType` to `application/json` for non-GET

- [ ] **Step 1: Branch and tag**

```bash
git tag prototype-v1 && git checkout -b mvp
npm i hono && npm i -D wrangler@^4.166.0 @cloudflare/workers-types
```

- [ ] **Step 2: Write `migrations/0001_init.sql`**

Tables, all `TEXT` unless noted: `stalls(id PK, number INTEGER UNIQUE, doc, updated_at)`, `dishes(id PK, stall_id, doc, updated_at)`, `status_updates(id INTEGER PK AUTOINCREMENT, stall_id, status, at, source, message_id)`, `messages(id PK, stall_id, channel, text, parsed_kind, reply, at)`, `corrections(id PK, stall_id, dish_id NULL, text, category NULL, source, status, created_at, resolved_at NULL, resolved_by NULL)`, `bookings(id PK, date, slot, group_size INTEGER, contact_name, contact, diet_note, status, created_at)`, `outbox(id PK, channel, recipient, text, created_at)`, `vendor_access(stall_id PK, pin_hash, pin_salt, failed_attempts INTEGER DEFAULT 0, locked_until NULL)`, `admins(username PK, password_hash, salt, failed_attempts INTEGER DEFAULT 0, locked_until NULL)`, `sessions(token_hash PK, kind, stall_id NULL, username NULL, expires_at)`, `settings(key PK, value)`, `rate_limits(key PK, window_start, count INTEGER)`, `zalo_senders(sender_id PK, stall_id)`. Indexes on `dishes(stall_id)`, `status_updates(stall_id, id)`, `messages(stall_id, at)`. The migration inserts no rows.

- [ ] **Step 3: Write `wrangler.toml`**

`name = "streetbite"`, `pages_build_output_dir = "dist"`, `compatibility_date = "2026-11-01"`, `[vars] SEED = "demo"`, one `[[d1_databases]]` with `binding = "DB"`, `database_name = "streetbite-preview"`, `migrations_dir = "migrations"` and a placeholder `database_id` that Task 15 fills. Add `public/_routes.json`: `{"version":1,"include":["/api/*"],"exclude":[]}`. Add `.wrangler/` and `.dev.vars` to `.gitignore`.

- [ ] **Step 4: Write the failing test `server/app.test.ts`**

```ts
// @vitest-environment node
test('GET /api/health answers ok with no-store', async () => {
  const res = await call(env, 'GET', '/api/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(res.headers.get('Cache-Control')).toBe('no-store');
});
test('an unknown API path gets the error shape', async () => {
  const res = await call(env, 'GET', '/api/nope');
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: { code: 'not_found', message: expect.any(String) } });
});
test('a POST without Origin is refused', async () => {
  const res = await call(env, 'POST', '/api/health', { body: {}, origin: null });
  expect(res.status).toBe(403);
  expect((await res.json()).error.code).toBe('forbidden_origin');
});
test('a POST that is not JSON is refused', async () => {
  const res = await call(env, 'POST', '/api/health', { body: 'x', contentType: 'text/plain' });
  expect((await res.json()).error.code).toBe('invalid');
});
test('the migration created every table', async () => {
  const rows = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all<{ name: string }>();
  expect(rows.results.map((r) => r.name)).toEqual(expect.arrayContaining(
    ['stalls', 'dishes', 'status_updates', 'messages', 'corrections', 'bookings', 'outbox', 'vendor_access', 'admins', 'sessions', 'settings', 'rate_limits', 'zalo_senders']));
});
```

- [ ] **Step 5: Run it to see it fail**

Run: `npx vitest run server/app.test.ts` · Expected: FAIL, `server/testing` not found.

- [ ] **Step 6: Implement**

`server/testing.ts`: `makeTestEnv` uses `getPlatformProxy<Env>({ configPath: 'wrangler.toml', persist: false })` from `wrangler`, then runs every statement of every file in `migrations/` in file-name order. `server/app.ts`: the guard of Global Constraints as middleware, an `onError` that turns `ApiError` into the error shape and anything else into `500 internal`, `notFound` → `not_found`, and `GET /health`. `functions/api/[[route]].ts`: `export const onRequest = handle(app)` with `handle` from `hono/cloudflare-pages`. `tsconfig.server.json` covers `server/`, `functions/`, `scripts/` with `types: ["@cloudflare/workers-types"]`; reference it from `tsconfig.json` so `tsc -b` checks it. In `vite.config.ts` add `navigateFallbackDenylist: [/^\/api\//]` to `workbox`.

- [ ] **Step 7: Run the checks**

Run: `npx vitest run server/app.test.ts && npm run typecheck && npm run build` · Expected: 5 tests pass; build succeeds.

- [ ] **Step 8: Commit**

```bash
git add wrangler.toml migrations functions server tsconfig.server.json tsconfig.json vite.config.ts public/_routes.json package.json package-lock.json .gitignore
git commit -m "chore: scaffold api functions and d1 schema"
```

---

### Task 2: Types, fixtures, validators

**Files:**
- Create: `src/fixtures/stalls.ts`, `src/fixtures/dishes.ts`, `src/fixtures/index.ts`, `src/domain/validate.ts`, `src/domain/validate.test.ts`, `src/shared/api.ts`
- Modify: `src/domain/types.ts`, `src/domain/orderCard.ts`, `src/domain/orderCard.test.ts`, `src/data/seed.test.ts` → move to `src/fixtures/fixtures.test.ts`
- Keep for now: `src/data/stalls.ts` and `src/data/dishes.ts` become one-line re-exports of the fixtures, so screens still compile until Task 4.

**Interfaces:**
- Produces, in `src/domain/types.ts`:
  - `OwnerTerm` gains `'anh/chị'`
  - `Stall` gains `demo?: boolean`
  - `Dish` gains `listed: boolean`; `Dish['price']` gains `source?: string`
  - `interface Dataset { stalls: Stall[]; dishes: Dish[] }`
- `FIXTURES: Dataset` in `src/fixtures/index.ts` (every fixture dish gets `listed: true`)
- `validateStall(input: unknown): { ok: true; value: Stall } | { ok: false; errors: Record<string, string> }` and `validateDish(input: unknown): …Dish…` in `src/domain/validate.ts`. Error messages are Vietnamese; keys are field paths such as `name`, `pattern.opens`, `geo.lat`, `price.min`.
- `src/shared/api.ts`:

```ts
export interface Snapshot {
  version: number; serverNow: string; demoNow: string | null;
  stalls: Stall[]; dishes: Dish[]; latestUpdates: StatusUpdate[];
  entrance: { lat: number; lng: number };
}
export interface ThreadMessage { id: string; stallId: string; channel: 'web' | 'zalo_sim'; text: string; reply: string; at: string }
export interface VendorMe { stall: Stall; thread: ThreadMessage[]; latest: StatusUpdate | null; serverNow: string; demoNow: string | null }
export type AdminStall = Stall & { updatedAt: string; hasPin: boolean };
export type AdminDish = Dish & { updatedAt: string };
export type AdminCorrection = Correction & { resolvedAt?: string; resolvedBy?: string };
export interface OutboxMessage { id: string; channel: 'zalo'; recipient: string; text: string; createdAt: string }
export interface AdminOverview {
  serverNow: string; demoNow: string | null; stalls: AdminStall[]; dishes: AdminDish[];
  latestUpdates: StatusUpdate[]; corrections: AdminCorrection[]; bookings: BookingRequest[];
  outbox: OutboxMessage[]; threads: ThreadMessage[];
}
export interface ApiErrorBody { error: { code: string; message: string } }
```

- [ ] **Step 1: Write the failing tests in `src/domain/validate.test.ts`**

```ts
test('every fixture stall and dish is valid', () => {
  for (const s of FIXTURES.stalls) expect(validateStall(s)).toEqual({ ok: true, value: s });
  for (const d of FIXTURES.dishes) expect(validateDish(d)).toEqual({ ok: true, value: d });
});
test('a stall with a bad time, a far-away position and no name is refused field by field', () => {
  const bad = { ...FIXTURES.stalls[0], name: ' ', pattern: { opens: '25:00', usuallyEndsBy: '11:30', untilSoldOut: true }, geo: { lat: 48.85, lng: 2.35 } };
  const r = validateStall(bad);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['geo.lat', 'geo.lng', 'name', 'pattern.opens']);
});
test('a dish with max below min, an unknown substance and spice 7 is refused', () => {
  const d = FIXTURES.dishes[0];
  const r = validateDish({ ...d, price: { ...d.price, min: 50, max: 40 }, contains: ['gold'], spice: 7 });
  expect(r.ok).toBe(false);
  if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['contains', 'price.max', 'spice']);
});
test('unknown keys are dropped and text is trimmed', () => {
  const r = validateStall({ ...FIXTURES.stalls[0], name: '  Phở Cô Hồng ', hack: 1 });
  expect(r.ok && r.value.name).toBe('Phở Cô Hồng');
  expect(r.ok && 'hack' in r.value).toBe(false);
});
test('null, a string and an array are refused, not thrown', () => {
  for (const v of [null, 'x', []]) expect(validateStall(v).ok).toBe(false);
});
```

Limits to enforce: names 1–80 characters, other texts ≤ 300, `number` an integer 1–999, times `HH:MM`, `lat` 20.9–21.2 and `lng` 105.7–106.0 (Hanoi), prices integers 1–2000 (thousands of đồng) with `min ≤ max`, `spice` 0–3, at most 30 ingredients, 12 options and 8 how-to-eat lines, dates `YYYY-MM-DD`.

- [ ] **Step 2: Add to `src/domain/orderCard.test.ts`**

```ts
test('a stall with the neutral owner term is addressed as "Anh/chị ơi" and the visitor is "em"', () => {
  const stall = { ...FIXTURES.stalls[0], ownerTerm: 'anh/chị' as const };
  expect(selfTerm('anh/chị')).toBe('em');
  expect(buildOrderCard(stall, [{ dishId: FIXTURES.dishes[0].id, qty: 1, optionIds: [] }], FIXTURES.dishes, { avoid: [], allergies: [] }).greeting)
    .toBe('Anh/chị ơi, cho em:');
});
```

(If `OrderCard` names the greeting field differently, assert on that field.)

- [ ] **Step 3: Run to see them fail** · `npx vitest run src/domain` · Expected: FAIL, `validate` and `fixtures` missing.

- [ ] **Step 4: Implement** the type changes, the move to `src/fixtures/`, the re-export shims in `src/data/`, `validate.ts`, `shared/api.ts` and the `'anh/chị'` case.

- [ ] **Step 5: Run everything** · `npm test && npm run typecheck` · Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/domain src/fixtures src/shared src/data
git commit -m "feat: add data validators and shared api types"
```

---

### Task 3: Seed, clock and `GET /api/snapshot`

**Files:**
- Create: `server/db.ts`, `server/clock.ts`, `server/seed.ts`, `server/snapshot.ts`, `server/routes/public.ts`, `server/snapshot.test.ts`
- Modify: `server/app.ts`

**Interfaces:**
- Consumes: `Env`, `call`, `makeTestEnv`, `FIXTURES`, `Snapshot`
- Produces:
  - `serviceNow(db: D1Database): Promise<Date>`, `getDemoNow(db): Promise<string | null>`, `setDemoNowStmt(db, iso: string | null): D1PreparedStatement` in `server/clock.ts`
  - `bumpVersion(db): D1PreparedStatement` (adds 1 to `data_version`) in `server/db.ts`; also `rowToStall`, `rowToDish`, `latestUpdates(db): Promise<StatusUpdate[]>` (the newest row per stall)
  - `seedDatabase(db, data: Dataset): Promise<void>`: empties `stalls`, `dishes`, `status_updates`, `messages`, `corrections`, `bookings`, `outbox`, `zalo_senders`; inserts the dataset; inserts one `zalo_senders` row per stall with `sender_id = 'zalo-sim-' + stall.id`; sets `data_version` to its old value + 1 (or 1), `demo_now` to empty and `entrance` to `{"lat":21.0318,"lng":105.8523}`. Keeps `admins`, `sessions`, `vendor_access`.
  - `datasetFor(env: Env): Dataset` (`FIXTURES` for `fixtures`; until Task 14, also for `demo`)
  - `ensureSeeded(env): Promise<void>`: seeds when `settings.data_version` does not exist
  - `buildSnapshot(db): Promise<Snapshot>`
  - Route `GET /api/snapshot`

- [ ] **Step 1: Write the failing tests `server/snapshot.test.ts`**

```ts
test('the first request seeds an empty database and returns the listed fixtures', async () => {
  const res = await call(env, 'GET', '/api/snapshot');
  const snap: Snapshot = await res.json();
  expect(res.status).toBe(200);
  expect(snap.version).toBe(1);
  expect(snap.stalls).toHaveLength(8);
  expect(snap.dishes.every((d) => d.listed)).toBe(true);
  expect(snap.demoNow).toBeNull();
  expect(Math.abs(Date.parse(snap.serverNow) - Date.now())).toBeLessThan(5000);
  expect(snap.entrance).toEqual({ lat: 21.0318, lng: 105.8523 });
  expect(res.headers.get('ETag')).toBe('"v1"');
});
test('a matching If-None-Match gets 304 with no body', async () => {
  const res = await app.request('http://test.local/api/snapshot', { headers: { 'If-None-Match': '"v1"' } }, env);
  expect(res.status).toBe(304);
  expect(await res.text()).toBe('');
});
test('an unlisted stall and its dishes are left out', async () => {
  // set listed:false in the doc of s02, bump the version
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.stalls.map((s) => s.id)).not.toContain('s02');
  expect(snap.dishes.some((d) => d.stallId === 's02')).toBe(false);
  expect(snap.version).toBe(2);
});
test('only the newest update per stall is sent', async () => {
  // insert open 01:00Z then sold_out 02:00Z for s01, and open for s03
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.latestUpdates.find((u) => u.stallId === 's01')?.status).toBe('sold_out');
  expect(snap.latestUpdates).toHaveLength(2);
});
test('with the demo clock set, serverNow is the demo instant', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T01:00:00.000Z'), bumpVersion(env.DB)]);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.demoNow).toBe('2026-11-23T01:00:00.000Z');
  expect(snap.serverNow).toBe('2026-11-23T01:00:00.000Z');
});
```

- [ ] **Step 2: Run to see them fail** · `npx vitest run server/snapshot.test.ts`

- [ ] **Step 3: Implement.** The handler reads `data_version` first (seeding if absent), answers `304` when the ETag matches, and only then reads the rest.

- [ ] **Step 4: Run** · `npx vitest run server && npm run typecheck` · Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add server
git commit -m "feat: serve the catalog snapshot from d1"
```

---

### Task 4: The visitor app reads the snapshot

**Files:**
- Create: `src/api/client.ts`, `src/state/catalog.ts`, `src/state/catalog.test.ts`, `src/state/sync.ts`, `src/state/sync.test.ts`, `src/ui/StaleLine.tsx`, `src/screens/visitor/FirstLoad.tsx`
- Modify: `src/main.tsx`, `src/App.tsx`, `src/state/useNow.ts`, `src/state/useNow.test.tsx`, `src/state/stores.ts`, `src/state/reset.ts`, `src/state/useFilters.ts`, `src/state/useOfflineReady.ts`, `src/test-utils.tsx`, `src/test-setup.ts`, `src/i18n/en.ts`, `src/i18n/vi.ts`, every file that imports `src/data/stalls` or `src/data/dishes` (15 files: the screens under `src/screens/`, `src/ui/DishArt.tsx`, `DishCard.tsx`, `StallRow.tsx`, `useFilters.ts`), `src/screens/visitor/SettingsPage.tsx`, every `*.test.tsx` that sets the demo clock
- Delete: `src/data/stalls.ts`, `src/data/dishes.ts`

**Interfaces:**
- Consumes: `Snapshot`, `ApiErrorBody`, `FIXTURES`
- Produces:
  - `src/api/client.ts`: `class ApiFailure extends Error { status: number; code: string }`; `api<T>(method: string, path: string, body?: unknown): Promise<T>` (throws `ApiFailure`; code `network` when `fetch` rejects or the body is not JSON); `fetchSnapshot(etag: string | null): Promise<{ snapshot: Snapshot; etag: string } | 'unchanged'>`
  - `src/state/catalog.ts`: `useCatalog` store with `{ snapshot: Snapshot | null; etag: string | null; lastSyncAt: number | null; clockOffsetMs: number }`, `applySnapshot(s: Snapshot, etag: string, receivedAtMs: number): void`, `markSynced(atMs: number): void`; persisted under `streetbite.v2.catalog`; selectors `useStalls(): Stall[]`, `useDishes(): Dish[]`, `useStall(id): Stall | undefined`, `useDish(id): Dish | undefined`, `useDishesOfStall(stallId): Dish[]`, `useLatestUpdate(stallId): StatusUpdate | undefined`; plain getters `getStalls()`, `getDishes()` for non-hook code
  - `isStale(lastSyncAt: number | null, online: boolean, nowMs: number): boolean` — true when offline or `nowMs - lastSyncAt > 120_000`
  - `src/state/sync.ts`: `syncOnce(): Promise<'ok' | 'unchanged' | 'failed'>`, `startSync(): () => void` (first call at once, then every 10 000 ms while `document.visibilityState === 'visible'`, and on `visibilitychange`, `online` and `focus`)
  - `useNow()`: `demoNow` from the snapshot when set, otherwise `new Date(Date.now() + clockOffsetMs)`, refreshed every 30 s
  - `src/test-utils.tsx`: `seedCatalog(opts?: { demoNow?: string; updates?: StatusUpdate[]; data?: Dataset }): void` fills `useCatalog` with `FIXTURES`; `renderApp` unchanged
  - `useSettings` loses `demoNow` and `setDemoNow`; settings key becomes `streetbite.v2.settings`
- Copy: `stale.line` en "Offline · showing what we knew at {t}", vi "Không có mạng · đang hiện dữ liệu lúc {t}"; `firstLoad.loading` en "Loading the stalls…", vi "Đang tải danh sách quán…"; `firstLoad.failed` en "Could not load the stalls. Check your connection.", vi "Chưa tải được danh sách quán. Hãy kiểm tra kết nối."; `firstLoad.retry` en "Try again", vi "Thử lại"

- [ ] **Step 1: Write the failing tests `src/state/catalog.test.ts`**

```ts
test('applySnapshot stores the data and the offset between server and device clocks', () => {
  useCatalog.getState().applySnapshot({ ...snap, serverNow: '2026-11-23T03:40:00.000Z' }, '"v1"', Date.parse('2026-11-23T03:38:30.000Z'));
  expect(useCatalog.getState().clockOffsetMs).toBe(90_000);
  expect(getStalls()).toHaveLength(8);
});
test('Review Focus 1: a phone 90 s slow still shows a status stamped by the server just now', () => {
  vi.setSystemTime(new Date('2026-11-23T03:38:30.000Z'));              // device clock
  seedCatalogRaw({ serverNow: '2026-11-23T03:40:00.000Z', updates: [{ stallId: 's05', status: 'open', at: '2026-11-23T03:39:50.000Z', source: 'vendor' }] });
  const { result } = renderHook(() => useNow());
  const d = displayStatus(FIXTURES.stalls[4], useCatalog.getState().snapshot!.latestUpdates[0], result.current);
  expect(d).toMatchObject({ state: 'open', confirmed: true, updatedAt: '10:39' });
});
test('the demo clock from the server wins over the device clock', () => {
  seedCatalog({ demoNow: '2026-11-23T01:00:00.000Z' });
  expect(renderHook(() => useNow()).result.current.toISOString()).toBe('2026-11-23T01:00:00.000Z');
});
test('isStale: offline, or more than two minutes since the last sync', () => {
  expect(isStale(1_000_000, true, 1_000_000 + 119_000)).toBe(false);
  expect(isStale(1_000_000, true, 1_000_000 + 121_000)).toBe(true);
  expect(isStale(1_000_000, false, 1_000_000)).toBe(true);
  expect(isStale(null, true, 0)).toBe(true);
});
test('Review Focus 3: a snapshot without a dish drops its order line and a saved stall that is gone', () => {
  useOrder.setState({ stallId: 's05', lines: [{ dishId: 'com-chay', qty: 1, optionIds: [] }, { dishId: 'gone', qty: 2, optionIds: [] }] });
  useSaved.setState({ ids: ['s05', 's99'] });
  seedCatalog();
  expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['com-chay']);
  expect(useSaved.getState().ids).toEqual(['s05']);
});
test('a corrupt saved catalog falls back to "no snapshot"', () => {
  localStorage.setItem('streetbite.v2.catalog', '{"snapshot":{"stalls":"nope"}}');
  expect(readCatalogFromStorage().snapshot).toBeNull();
});
```

(Use a dish id that exists in the fixtures for stall `s05` in place of `com-chay` if it differs.)

- [ ] **Step 2: Write the failing tests `src/state/sync.test.ts`** (mock `fetch` with `vi.stubGlobal`)

```ts
test('a 200 stores the snapshot and sends the ETag next time', async () => {
  expect(await syncOnce()).toBe('ok');
  await syncOnce();
  expect(fetchMock.mock.calls[1][1].headers['If-None-Match']).toBe('"v1"');
});
test('a 304 keeps the data and refreshes lastSyncAt', async () => { /* expect 'unchanged', lastSyncAt moved */ });
test('Review Focus 2: a network error, a 500 and a body that is not a snapshot all return "failed" and keep the old snapshot', async () => {
  for (const bad of [() => Promise.reject(new TypeError('offline')), () => new Response('oops', { status: 500 }), () => new Response('{"stalls":1}', { status: 200 })]) {
    fetchMock.mockImplementationOnce(bad);
    expect(await syncOnce()).toBe('failed');
    expect(getStalls()).toHaveLength(8);
  }
});
```

- [ ] **Step 3: Write the failing screen tests** (add to `src/screens/visitor/Home.test.tsx`)

```ts
test('with no snapshot the app shows the loading state, then the retry button when the load fails', async () => {
  fetchMock.mockRejectedValue(new TypeError('offline'));
  renderApp('/');
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
test('a stale catalog shows the staleness line with the Vietnam time of the last sync', () => {
  seedCatalog(); useCatalog.setState({ lastSyncAt: Date.parse('2026-11-23T03:42:00Z') }); setOnline(false);
  renderApp('/');
  expect(screen.getByText('Offline · showing what we knew at 10:42')).toBeInTheDocument();
});
```

- [ ] **Step 4: Run to see them fail** · `npx vitest run src/state src/screens/visitor/Home.test.tsx`

- [ ] **Step 5: Implement the stores, the client, sync and `useNow`.** `applySnapshot` validates the shape (arrays of objects with string ids) before storing, sets `clockOffsetMs = Date.parse(serverNow) - receivedAtMs` only when `demoNow` is null, and then prunes `useOrder` and `useSaved`. `main.tsx` calls `startSync()`. `App.tsx` renders `<FirstLoad />` in place of the routes while `snapshot` is null, except on `/vendor` and `/admin` paths.

- [ ] **Step 6: Move every screen and component from `src/data/*` to the catalog selectors**, delete the two data files, show `<StaleLine />` on Home, Explore and the stall page, and make `useOfflineReady` also require a snapshot. In `SettingsPage.tsx` remove the demo-clock field and the simulator link; the section becomes the two links "For vendors" (`/vendor`) and "For the association" (`/admin`) and the button "Clear this phone's data" (the old reset, which now also clears the catalog and then calls `syncOnce()`). Copy: `settings.vendors` en "For vendors", vi "Dành cho chủ quán"; `settings.association` en "For the association", vi "Dành cho Hội"; `settings.clear` en "Clear this phone's data", vi "Xoá dữ liệu trên máy này".

- [ ] **Step 7: Update the existing tests**: each `beforeEach` calls `seedCatalog()`; every `useSettings.setState({ demoNow })` becomes `seedCatalog({ demoNow })`; tests that used `useService.getState().receiveMessage` to stage a status pass `updates` to `seedCatalog`. `useService` itself stays until Task 13.

- [ ] **Step 8: Run everything** · `npm test && npm run typecheck && npm run lint` · Expected: all pass.

- [ ] **Step 9: Try it** · `npm run build && npx wrangler d1 migrations apply streetbite-preview --local && npx wrangler pages dev dist --port 8788 --binding SEED=fixtures`, open `http://127.0.0.1:8788`: Home lists the 8 stalls; stopping the server and waiting two minutes shows the staleness line.

- [ ] **Step 10: Commit**

```bash
git add src
git commit -m "feat: load stalls and dishes from the server"
```

---

### Task 5: Sign-in building blocks and the vendor API

**Files:**
- Create: `server/password.ts`, `server/auth.ts`, `server/rateLimit.ts`, `server/vendorMessage.ts`, `server/routes/vendor.ts`, `server/vendor.test.ts`, `server/password.test.ts`
- Modify: `server/app.ts`, `server/testing.ts`

**Interfaces:**
- Produces:
  - `hashSecret(secret: string, saltB64?: string): Promise<{ hash: string; salt: string }>` and `verifySecret(secret, hash, salt): Promise<boolean>` — PBKDF2-SHA256, 100 000 iterations, 16-byte salt, 32-byte key, base64; constant-time compare. No imports, so the script of Task 8 can use it.
  - `createSession(db, s: { kind: 'admin' | 'vendor'; stallId?: string; username?: string }, nowMs: number): Promise<{ cookie: string }>`; `endSession(db, request): Promise<{ cookie: string }>`; `endVendorSessions(db, stallId): D1PreparedStatement`; `requireVendor(c): Promise<{ stallId: string }>`; `requireAdmin(c): Promise<{ username: string }>` — both throw `unauthorized` for a missing, unknown or expired session
  - `hitLimit(db, key: string, limit: number, windowSec: number, nowMs: number): Promise<boolean>` (true when the call is still within the limit) and `clientKey(request: Request): Promise<string>` (SHA-256 of `CF-Connecting-IP`, or of `local`)
  - `handleVendorMessage(db, input: { stallId: string; text: string; channel: 'web' | 'zalo_sim' }): Promise<{ reply: string; message: ThreadMessage }>` — trims; refuses empty text or more than 500 characters with `invalid`; parses with `parseStatusMessage`; in one batch writes the `messages` row, plus a `status_updates` row and `bumpVersion` for a status, or a pending `corrections` row (`source: 'regular'`) for a correction; stamps with `serviceNow`; reply from `replyFor`
  - `setPin(db, stallId: string, pin: string): Promise<void>` in `server/auth.ts` (hash, reset `failed_attempts`, clear `locked_until`)
  - Routes: `POST /api/vendor/login` `{ stallNumber: number, pin: string }` → `{ stall: Stall }` + cookie; `POST /api/vendor/logout`; `GET /api/vendor/me` → `VendorMe` (thread = this stall's messages of the current Vietnam day by `serviceNow`, oldest first, at most 50); `POST /api/vendor/messages` `{ text }` → `{ reply: string; message: ThreadMessage; latest: StatusUpdate | null }`
  - `server/testing.ts` gains `signInVendor(env, stallId, pin?): Promise<string>` (sets the PIN, logs in, returns the cookie header value)
- Messages (Vietnamese): wrong number or PIN → `unauthorized` "Số quán hoặc mã PIN chưa đúng."; locked → `locked` "Nhập sai quá nhiều lần. Thử lại sau 15 phút."; no session → `unauthorized` "Cô chú vui lòng đăng nhập lại."

- [ ] **Step 1: Write the failing tests `server/password.test.ts`**

```ts
test('a hash verifies with the right secret and not with another', async () => {
  const { hash, salt } = await hashSecret('482913');
  expect(await verifySecret('482913', hash, salt)).toBe(true);
  expect(await verifySecret('482914', hash, salt)).toBe(false);
});
test('two hashes of one secret differ (random salt)', async () => {
  expect((await hashSecret('x')).hash).not.toBe((await hashSecret('x')).hash);
});
```

- [ ] **Step 2: Write the failing tests `server/vendor.test.ts`**

```ts
test('the right stall number and PIN sign in and set an HttpOnly, Secure, SameSite=Lax __Host- cookie', async () => {
  await setPin(env.DB, 's05', '482913');
  const res = await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '482913' } });
  expect(res.status).toBe(200);
  const cookie = res.headers.get('Set-Cookie')!;
  expect(cookie).toMatch(/^__Host-sb_vendor=[\w-]{20,}; /);
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000']) expect(cookie).toContain(part);
});
test('the stored session is a hash, not the token', async () => { /* SELECT token_hash; expect it not to equal the cookie value, length 64 */ });
test('Review Focus 5: five wrong PINs lock the stall for 15 minutes, even for the right PIN', async () => {
  for (let i = 0; i < 5; i++) expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '000000' } })).status).toBe(401);
  const res = await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '482913' } });
  expect(res.status).toBe(423);
  expect((await res.json()).error.code).toBe('locked');
});
test('a stall with no PIN, an unknown stall number and a non-numeric body all get 401 or 400, never 500', async () => { /* three calls */ });
test('"2" records sold out for the session\'s stall, bumps the version and replies as the prototype did', async () => {
  const cookie = await signInVendor(env, 's05');
  const res = await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '2' } });
  const body = await res.json();
  expect(body.reply).toMatch(/^Đã ghi: HẾT HÀNG lúc \d\d:\d\d\. Nhắn nhầm\? Nhắn 1 để mở lại\.$/);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.latestUpdates).toEqual([expect.objectContaining({ stallId: 's05', status: 'sold_out', source: 'vendor' })]);
  expect(snap.version).toBe(2);
});
test('Review Focus 5: a stallId in the body is ignored', async () => {
  const cookie = await signInVendor(env, 's05');
  await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '3', stallId: 's01' } });
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.latestUpdates.map((u) => u.stallId)).toEqual(['s05']);
});
test('"Sửa: phở chay giá 45 nghìn" creates a pending correction from a regular and does not bump the version', async () => { /* corrections row: source 'regular', status 'pending', text 'phở chay giá 45 nghìn'; version still 1 */ });
test('an unknown message changes nothing and gets the help reply', async () => { /* reply starts 'Chưa hiểu tin nhắn, trạng thái chưa đổi.' ; no status_updates row; message logged */ });
test('an empty message and a 501-character message are refused with invalid', async () => { /* 400 twice, no rows */ });
test('with the demo clock at 07:40 Vietnam time the reply and the stamp use it', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T00:40:00.000Z')]);
  const cookie = await signInVendor(env, 's05');
  const body = await (await call(env, 'POST', '/api/vendor/messages', { cookie, body: { text: '1' } })).json();
  expect(body.reply).toBe('Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3.');
  expect(body.latest.at).toBe('2026-11-23T00:40:00.000Z');
});
test('no cookie, a made-up cookie and an expired session get 401 on /me and /messages', async () => { /* expire by setting expires_at in the past */ });
test('GET /me returns the stall, today\'s thread oldest first and the latest status', async () => { /* after '1' then '2': thread length 2, latest.status 'sold_out' */ });
test('logout ends the session', async () => { /* /me → 401 afterwards */ });
```

- [ ] **Step 3: Run to see them fail** · `npx vitest run server/password.test.ts server/vendor.test.ts`

- [ ] **Step 4: Implement.** Lock-out and session expiry use `Date.now()`; a failed login adds 1 to `failed_attempts` and sets `locked_until` at 5; a success resets both.

- [ ] **Step 5: Run** · `npx vitest run server && npm run typecheck` · Expected: pass.

- [ ] **Step 6: Commit**

```bash
git add server
git commit -m "feat: add vendor sign-in and message api"
```

---

### Task 6: The vendor page

**Files:**
- Create: `src/screens/vendor/VendorPage.tsx`, `src/screens/vendor/VendorPage.test.tsx`, `src/screens/vendor/vendor.css`
- Modify: `src/routes.tsx`, `src/routes` tests if any assert the route list, `src/api/client.ts`

**Interfaces:**
- Consumes: `api`, `ApiFailure`, `VendorMe`, `ThreadMessage`, `statusLine`, `displayStatus`
- Produces: route `/vendor` (no bottom bar: add `inArea('/vendor')` to the `null` branch of `bottomBarFor`); client calls `vendorMe()`, `vendorLogin(stallNumber, pin)`, `vendorSend(text)`, `vendorLogout()`
- Screen (Vietnamese, `lang="vi"`, base text at least 18 px): signed out — heading "Dành cho chủ quán", fields "Số quán" (`inputMode="numeric"`, prefilled from `?stall=`) and "Mã PIN" (`type="password"`, `inputMode="numeric"`, `autoComplete="one-time-code"`), button "Vào", line "Chưa có mã? Hỏi Hội."; signed in — header "#5 Cơm chay Chị Mai" with button "Thoát", "Khách đang thấy:" and the status line, the thread as `role="log"`, the three buttons "1" / "2" / "3" with captions "Mở hàng" / "Hết hàng" / "Nghỉ", the field "Soạn tin nhắn" with button "Gửi". While offline the send controls are disabled and the line "Không có mạng. Tin nhắn chưa gửi được." shows.

- [ ] **Step 1: Write the failing tests `VendorPage.test.tsx`** (mock `fetch`)

```ts
test('?stall=5 fills the stall number; a wrong PIN shows the server message', async () => {
  mockApi('GET /api/vendor/me', 401, { error: { code: 'unauthorized', message: 'x' } });
  mockApi('POST /api/vendor/login', 401, { error: { code: 'unauthorized', message: 'Số quán hoặc mã PIN chưa đúng.' } });
  renderApp('/vendor?stall=5');
  expect(await screen.findByLabelText('Số quán')).toHaveValue('5');
  await user.type(screen.getByLabelText('Mã PIN'), '000000');
  await user.click(screen.getByRole('button', { name: 'Vào' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Số quán hoặc mã PIN chưa đúng.');
});
test('signed in: tapping 2 sends "2", shows the reply and the new status line', async () => {
  // /me returns stall s05 with an empty thread; POST /messages returns the sold-out reply and latest
  await user.click(await screen.findByRole('button', { name: '2' }));
  expect(await screen.findByText(/Đã ghi: HẾT HÀNG lúc/)).toBeInTheDocument();
  expect(screen.getByText(/^Hết hàng · cập nhật/)).toBeInTheDocument();
  expect(lastBody('POST /api/vendor/messages')).toEqual({ text: '2' });
});
test('a 401 while sending returns to the sign-in form and keeps the typed text', async () => { /* … */ });
test('the page has no bottom bar and does not need a catalog snapshot', async () => { /* useCatalog empty; no navigation landmark named 'Main' */ });
```

- [ ] **Step 2: Run to see them fail** · `npx vitest run src/screens/vendor`

- [ ] **Step 3: Implement.** The page loads `vendorMe()` on mount and after every send; the status line is computed with `displayStatus(stall, latest, now)` where `now` is `demoNow` or `serverNow` from the response.

- [ ] **Step 4: Run** · `npm test && npm run typecheck`

- [ ] **Step 5: Note on manual checking.** No PIN can be created through the app until Task 9, so this task is verified by its tests only. The two-window check is in Task 10, Step 5.

- [ ] **Step 6: Commit**

```bash
git add src/screens/vendor src/routes.tsx src/api/client.ts
git commit -m "feat: add the vendor page"
```

---

### Task 7: Corrections and tour requests on the server

**Files:**
- Create: `server/public.test.ts`
- Modify: `server/routes/public.ts`, `server/zalo.ts` (create with `notifyAssociation` only), `src/api/client.ts`, `src/state/stores.ts`, `src/state/useTourDraft.ts`, `src/screens/visitor/ReportSheet.tsx`, `TourPage.tsx`, `TourRequestPage.tsx`, their tests, `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Produces (server):
  - `POST /api/corrections` `{ stallId: string; dishId?: string; text: string; category?: 'price' | 'hours' | 'ingredients' | 'other' }` → `201 { id }`. Text trimmed, 1–280 characters; the stall must exist and be listed; a `dishId` must belong to that stall.
  - `POST /api/bookings` (a `BookingInput`) → `201 BookingRequest`; validated by `validateBooking(input, await serviceNow(db))`, field errors returned as `invalid` with `message` = the first error; also inserts the outbox row
  - `GET /api/bookings/:id` → `BookingRequest` or `not_found`
  - Both POSTs: `hitLimit(db, 'pub:' + clientKey, 10, 3600, Date.now())` shared between them → `rate_limited`; more than 200 pending rows in the target table → `too_many_pending`
  - `notifyAssociation(db, text: string, at: Date): D1PreparedStatement` in `server/zalo.ts` writes `outbox` with `channel 'zalo'`, `recipient 'association'`. Text: `Yêu cầu tour mới: ${dd}/${mm}, ${slot}, ${groupSize} người — ${contactName}`.
- Produces (client): `sendCorrection(input): Promise<void>`, `sendBooking(input: BookingInput): Promise<BookingRequest>`, `fetchBooking(id): Promise<BookingRequest | null>`; a persisted store `useMyBookings` `{ ids: string[]; add(id): void }` under `streetbite.v2.myBookings`
- Copy: `net.needed` en "This needs a connection. What you typed is kept.", vi "Cần có mạng để gửi. Nội dung bạn nhập vẫn được giữ."; `send.failed` en "Could not send. Try again.", vi "Chưa gửi được. Hãy thử lại."; `send.tooMany` en "Too many requests from this phone. Try again in an hour.", vi "Máy này gửi quá nhiều lần. Hãy thử lại sau một giờ."

- [ ] **Step 1: Write the failing tests `server/public.test.ts`**

```ts
test('a visitor report becomes a pending correction and does not change the snapshot version', async () => {
  const res = await call(env, 'POST', '/api/corrections', { body: { stallId: 's01', dishId: 'pho-bo', text: ' Giá nay 55k ', category: 'price' } });
  expect(res.status).toBe(201);
  const row = await env.DB.prepare('SELECT * FROM corrections').first();
  expect(row).toMatchObject({ stall_id: 's01', dish_id: 'pho-bo', text: 'Giá nay 55k', category: 'price', source: 'visitor', status: 'pending' });
});
test('Review Focus 4: bad input is a 400 that writes nothing', async () => {
  const bad = [{}, { stallId: 's01', text: '' }, { stallId: 's01', text: 'x'.repeat(281) }, { stallId: 'nope', text: 'x' },
    { stallId: 's01', dishId: 'dish-of-another-stall', text: 'x' }, { stallId: 's01', text: 'x', category: 'spam' }, { stallId: 1, text: ['x'] }];
  for (const body of bad) expect((await call(env, 'POST', '/api/corrections', { body })).status).toBe(400);
  expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM corrections').first<{ n: number }>())!.n).toBe(0);
});
test('Review Focus 4: a body that is not JSON at all is a 400', async () => {
  const res = await app.request('http://test.local/api/corrections', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://test.local' }, body: '{oops' }, env);
  expect(res.status).toBe(400);
});
test('the eleventh public write in an hour from one address is rate limited; another address is not', async () => {
  for (let i = 0; i < 10; i++) await call(env, 'POST', '/api/corrections', { ip: '1.1.1.1', body: { stallId: 's01', text: 'x' } });
  expect((await call(env, 'POST', '/api/corrections', { ip: '1.1.1.1', body: { stallId: 's01', text: 'x' } })).status).toBe(429);
  expect((await call(env, 'POST', '/api/corrections', { ip: '2.2.2.2', body: { stallId: 's01', text: 'x' } })).status).toBe(201);
});
test('with 200 pending corrections a new one is refused with too_many_pending', async () => { /* insert 200 rows directly */ });
test('a valid tour request is stored as pending, stamped with the service clock, and announced in the outbox', async () => {
  await env.DB.batch([setDemoNowStmt(env.DB, '2026-11-23T03:40:00.000Z')]);
  const res = await call(env, 'POST', '/api/bookings', { body: { date: '2026-11-26', slot: '08:30', groupSize: 4, contactName: 'Alex', contact: 'alex@example.com', dietNote: '' } });
  const b: BookingRequest = await res.json();
  expect(b).toMatchObject({ status: 'pending', createdAt: '2026-11-23T03:40:00.000Z' });
  expect(b.id).toMatch(/^[0-9a-f-]{36}$/);
  expect((await env.DB.prepare('SELECT text, recipient FROM outbox').first())).toEqual({ text: 'Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex', recipient: 'association' });
});
test('a tour date in the past by the service clock is refused', async () => { /* demo clock 2026-11-23, date 2026-11-22 → 400 */ });
test('a booking is readable by its id and by nothing else', async () => {
  expect((await call(env, 'GET', `/api/bookings/${id}`)).status).toBe(200);
  expect((await call(env, 'GET', '/api/bookings/00000000-0000-4000-8000-000000000000')).status).toBe(404);
  expect((await call(env, 'GET', '/api/bookings')).status).toBe(404);
});
```

- [ ] **Step 2: Write the failing screen tests**

```ts
// ReportSheet
test('sending a report posts it and closes the sheet; offline the button is disabled with the connection line', async () => { /* … expect lastBody('POST /api/corrections') toEqual({ stallId, dishId, text, category }) */ });
test('a 429 shows "Too many requests from this phone. Try again in an hour." and keeps the text', async () => { /* … */ });
// Tour
test('a sent request is added to My requests and opens its page showing Pending', async () => { /* useMyBookings.ids toEqual([id]) */ });
test('My requests reads each state from the server: a confirmed request shows Confirmed', async () => { /* mock GET /api/bookings/:id */ });
test('offline, Send request is disabled, the connection line shows and the draft survives leaving the page', async () => { /* … */ });
```

- [ ] **Step 3: Run to see them fail** · `npx vitest run server/public.test.ts src/screens/visitor`

- [ ] **Step 4: Implement** the routes and the client wiring. `TourRequestPage` and "My requests" fetch with `fetchBooking` on mount and every 10 s while visible; an id the server no longer knows is removed from `useMyBookings`. Remove `reportWrongInfo`, `submitBooking` from `useService` callers in visitor screens (the store itself goes in Task 13).

- [ ] **Step 5: Run** · `npm test && npm run typecheck`

- [ ] **Step 6: Commit**

```bash
git add server src
git commit -m "feat: store corrections and tour requests on the server"
```

---

### Task 8: Admin sign-in, overview, corrections and tour requests

**Files:**
- Create: `server/routes/admin.ts`, `server/admin.test.ts`, `scripts/set-admin-password.ts`, `src/state/admin.ts`, `src/screens/admin/AdminLogin.tsx`, `src/screens/admin/AdminGuard.tsx`, `src/screens/admin/AdminLogin.test.tsx`
- Modify: `server/app.ts`, `server/testing.ts`, `src/routes.tsx`, `src/screens/admin/AdminStalls.tsx`, `AdminCorrections.tsx`, `AdminBookings.tsx`, `AdminNav.tsx`, `Service.test.tsx`, `src/api/client.ts`, `package.json`

**Interfaces:**
- Produces (server):
  - `POST /api/admin/login` `{ username, password }` → `{ username }` + cookie; five wrong passwords lock that account 15 minutes (`locked`)
  - `POST /api/admin/logout`; `GET /api/admin/me` → `{ username }`
  - `GET /api/admin/overview` → `AdminOverview` (threads: the last 200 messages; outbox: the last 100). Before answering it deletes bookings whose `date` is more than 30 days before the Vietnam date of `serviceNow`.
  - `POST /api/admin/corrections/:id` `{ status: 'rejected' | 'pending' }` → the `AdminCorrection`; `pending` is refused with `conflict` when the item is `approved`; sets or clears `resolved_at` (service clock) and `resolved_by`
  - `POST /api/admin/bookings/:id` `{ status: 'confirmed' | 'declined' | 'pending' }` → `BookingRequest`
  - Every `/api/admin/*` route except `login` calls `requireAdmin`
  - `server/testing.ts` gains `signInAdmin(env): Promise<string>` (inserts admin `hoi` with password `test-password`, logs in, returns the cookie)
- `scripts/set-admin-password.ts <local|remote>`: reads `SB_ADMIN_PASSWORD` (refuses fewer than 10 characters), hashes with `hashSecret`, and runs `wrangler d1 execute streetbite-preview --local|--remote --command "INSERT OR REPLACE INTO admins (username, password_hash, salt, failed_attempts, locked_until) VALUES ('hoi', …, 0, NULL)"`. Run with `node scripts/set-admin-password.ts local` (Node strips the types). npm script: `"admin:password": "node scripts/set-admin-password.ts"`.
- Produces (client): `useAdmin` store `{ status: 'unknown' | 'in' | 'out'; overview: AdminOverview | null; refresh(): Promise<void>; login(u, p): Promise<void>; logout(): Promise<void> }`; `<AdminGuard>` wraps every `/admin` page except `/admin/login`, redirects there when `out`, and refreshes the overview every 10 s while visible; route `/admin/login`
- Messages: wrong login "Tên đăng nhập hoặc mật khẩu chưa đúng."; locked "Nhập sai quá nhiều lần. Thử lại sau 15 phút."; no session "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại."
- Screen changes: `AdminCorrections` shows "Sửa và duyệt" (a link to `/admin/dishes/:dishId?correction=:id`, or `/admin/stalls/:stallId?correction=:id` when there is no dish; the target pages arrive in Task 10) and "Từ chối"; a rejected item keeps "Hoàn tác"; an approved item shows "Đã duyệt" with no undo. `AdminNav` gains "Zalo (giả lập)", "Công cụ" and a "Đăng xuất" button.

- [ ] **Step 1: Write the failing tests `server/admin.test.ts`**

```ts
test('every admin route refuses a visitor and a vendor session', async () => {
  const vendor = await signInVendor(env, 's05');
  for (const [m, p] of [['GET', '/api/admin/overview'], ['GET', '/api/admin/me'], ['POST', '/api/admin/corrections/x'], ['POST', '/api/admin/bookings/x']] as const) {
    expect((await call(env, m, p, { body: {} })).status).toBe(401);
    expect((await call(env, m, p, { body: {}, cookie: vendor })).status).toBe(401);
  }
});
test('the right password signs in for 12 hours; five wrong ones lock the account', async () => { /* Max-Age=43200; then 423 */ });
test('the overview holds unlisted stalls, all corrections, bookings, outbox and threads', async () => { /* seed one of each; s02 unlisted is present; hasPin true only for a stall with a PIN */ });
test('rejecting stamps who and when; undo clears it; an approved item cannot go back to pending', async () => {
  // reject → { status: 'rejected', resolvedBy: 'hoi', resolvedAt: <service clock> }; pending → cleared
  // set status 'approved' directly, then POST { status: 'pending' } → 409 conflict
});
test('confirming a tour request shows in the visitor\'s GET /api/bookings/:id', async () => { /* … status 'confirmed' */ });
test('loading the overview deletes tour requests more than 30 days past their date', async () => {
  // demo clock 2026-11-23; bookings dated 2026-10-23 (kept: exactly 31 days is deleted, so use 2026-10-24 kept, 2026-10-23 deleted)
});
test('an unknown id is 404 and a bad status is 400', async () => { /* … */ });
```

- [ ] **Step 2: Write the failing screen tests**

```ts
test('/admin while signed out goes to the sign-in page; a wrong password shows the message', async () => { /* … */ });
test('after sign-in the stalls table comes from the overview', async () => { /* 8 rows */ });
test('a pending correction offers "Sửa và duyệt" linking to the dish editor with ?correction=', async () => {
  expect(screen.getByRole('link', { name: 'Sửa và duyệt' })).toHaveAttribute('href', '/admin/dishes/pho-bo?correction=c1');
});
test('"Từ chối" posts rejected and shows "Đã từ chối" with "Hoàn tác"; an approved item has no "Hoàn tác"', async () => { /* … */ });
test('"Xác nhận" on a tour request posts confirmed', async () => { /* … */ });
```

- [ ] **Step 3: Run to see them fail** · `npx vitest run server/admin.test.ts src/screens/admin`

- [ ] **Step 4: Implement.** Rewrite the three admin screens to read `useAdmin().overview` in place of `useService` and the data files.

- [ ] **Step 5: Run** · `npm test && npm run typecheck`

- [ ] **Step 6: Try it** · `SB_ADMIN_PASSWORD=local-password-1 npm run admin:password -- local`, then with `wrangler pages dev` running: sign in at `/admin/login` as `hoi`; send a report from a stall page in another window; it appears under "Góp ý sửa" within 10 seconds.

- [ ] **Step 7: Commit**

```bash
git add server scripts src package.json
git commit -m "feat: add back-office sign-in and server-backed review screens"
```

---

### Task 9: Editing stalls and dishes, PINs

**Files:**
- Create: `server/adminEdit.test.ts`
- Modify: `server/routes/admin.ts`, `server/db.ts`

**Interfaces:**
- Produces:
  - `POST /api/admin/stalls` `{ stall }` → `201 { stall: AdminStall }`. The id is `'s' + number` padded to 2 digits; a taken number is `conflict` "Số quán này đã có."; also inserts the `zalo_senders` row.
  - `PUT /api/admin/stalls/:id` `{ stall, expectedUpdatedAt, resolvesCorrectionId? }` → `{ stall: AdminStall }`. The body's `id` is overwritten by the path id; `number` may change unless taken.
  - `POST /api/admin/dishes` `{ dish }` → `201 { dish: AdminDish }`. The id is `dishSlug(nameVi)` (`normalise`, spaces to `-`, only `[a-z0-9-]`), with `-2`, `-3`… when taken; the stall must exist.
  - `PUT /api/admin/dishes/:id` `{ dish, expectedUpdatedAt, resolvesCorrectionId? }` → `{ dish: AdminDish }`; `stallId` cannot change.
  - All four validate with `validateStall` / `validateDish`; failure is `invalid` with `message` = the first error and an extra `fields: Record<string, string>` inside `error`.
  - A PUT whose `expectedUpdatedAt` differs from the row's `updated_at` is `conflict` "Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp."
  - `resolvesCorrectionId`: in the same batch the correction becomes `approved` with `resolved_at` and `resolved_by`; it must be `pending` and belong to that stall (and dish), else `invalid` and nothing is written.
  - Every successful write sets `updated_at` to real time (ISO) and bumps the version.
  - `POST /api/admin/stalls/:id/pin` → `{ pin: string }`: 6 random digits from `crypto.getRandomValues`, stored through `setPin`, and `endVendorSessions` for that stall.
  - `dishSlug(nameVi: string): string` exported from `server/db.ts`

- [ ] **Step 1: Write the failing tests `server/adminEdit.test.ts`**

```ts
test('saving a dish price changes what the snapshot gives visitors', async () => {
  const before = (await overview()).dishes.find((d) => d.id === 'pho-bo')!;
  const res = await put(`/api/admin/dishes/pho-bo`, { dish: { ...strip(before), price: { ...before.price, min: 55, max: 55 } }, expectedUpdatedAt: before.updatedAt });
  expect(res.status).toBe(200);
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.dishes.find((d) => d.id === 'pho-bo')!.price).toMatchObject({ min: 55, max: 55 });
  expect(snap.version).toBe(2);
});
test('saving with resolvesCorrectionId approves the correction in the same step', async () => { /* correction c1 pending for pho-bo → approved, resolvedBy 'hoi' */ });
test('a correction of another stall, or one already decided, makes the whole save fail and writes nothing', async () => { /* 400; price unchanged; version unchanged */ });
test('Review Focus 4: an invalid dish is refused with field errors and nothing is written', async () => {
  const res = await put('/api/admin/dishes/pho-bo', { dish: { ...strip(before), price: { ...before.price, min: 60, max: 50 } }, expectedUpdatedAt: before.updatedAt });
  expect(res.status).toBe(400);
  expect((await res.json()).error.fields).toHaveProperty(['price.max']);
});
test('a stale expectedUpdatedAt is a conflict', async () => { /* save once, save again with the old value → 409 */ });
test('a dish cannot be moved to another stall, and the path id wins over the body id', async () => { /* … */ });
test('a new stall gets id s09, a Zalo sender row and appears in the snapshot; a taken number is a conflict', async () => { /* … */ });
test('two new dishes named "Bún chả" get ids bun-cha and bun-cha-2', async () => { /* … */ });
test('unlisting a stall removes it and its dishes from the snapshot but keeps them in the overview', async () => { /* … */ });
test('a new PIN is 6 digits, signs the vendor in, replaces the old PIN and ends the stall\'s sessions', async () => {
  const old = await signInVendor(env, 's05', '111111');
  const { pin } = await (await call(env, 'POST', '/api/admin/stalls/s05/pin', { cookie: admin, body: {} })).json();
  expect(pin).toMatch(/^\d{6}$/);
  expect((await call(env, 'GET', '/api/vendor/me', { cookie: old })).status).toBe(401);
  expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin: '111111' } })).status).toBe(401);
  expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin } })).status).toBe(200);
});
test('none of these routes work without an admin session', async () => { /* 401 for each */ });
```

- [ ] **Step 2: Run to see them fail** · `npx vitest run server/adminEdit.test.ts`

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run** · `npx vitest run server && npm run typecheck`

- [ ] **Step 5: Commit**

```bash
git add server
git commit -m "feat: add stall and dish editing api"
```

---

### Task 10: Stall and dish editor screens

**Files:**
- Create: `src/screens/admin/AdminStallEdit.tsx`, `AdminDishEdit.tsx`, `AdminEdit.test.tsx`, `src/screens/admin/fields.tsx` (shared form fields)
- Modify: `src/routes.tsx`, `src/screens/admin/AdminStalls.tsx`, `admin.css`, `src/api/client.ts`

**Interfaces:**
- Consumes: the routes of Task 9, `validateStall`, `validateDish`, `useAdmin`
- Produces: routes `/admin/stalls/new`, `/admin/stalls/:stallId`, `/admin/dishes/new?stall=:stallId`, `/admin/dishes/:dishId`; client calls `saveStall`, `createStall`, `saveDish`, `createDish`, `newPin`
- Stall editor fields: Số quán, Tên quán, Cách xưng hô (cô / chú / bác / bà / anh / chị / anh/chị), Loại món (EN, VI), Hình minh hoạ, Mốc tìm quán (EN, VI), Vĩ độ, Kinh độ, Giờ mở, Thường hết lúc, "Bán đến khi hết", Giờ đông khách (0–23, comma-separated), "Chỉ nhận tiền mặt", Phụ thu (list of EN + VI), "Cho phép ảnh chủ quán", "Đang hiển thị cho khách", "Dữ liệu trình diễn", Ngày xác nhận with button "Xác nhận hôm nay" (sets the Vietnam date of `useNow()`); then the stall's dishes each with "Sửa", a link "Thêm món", and the block "Mã PIN cho chủ quán" with button "Tạo mã PIN mới".
- Dish editor fields: Tên món (VI), Cách đọc, Mô tả (EN, VI), Giá từ / đến (nghìn đồng), Ngày ghi giá, Nguồn giá, Độ cay (0–3), Nguyên liệu (list of VI + EN), three groups of 13 checkboxes "Có chứa" / "Có thể có" / "Bỏ ra được" (labels from the existing substance names in Vietnamese), Tuỳ chọn khi gọi (list of VI + EN), Bán khi nào (Hằng ngày / Mùng 1 và rằm / Khi khách hỏi), Ngày quán xác nhận, Ngày Hội kiểm tra, Cách ăn (list of EN + VI), "Đang hiển thị cho khách".
- Behaviour: "Lưu" validates on the client with the same validator and shows each error under its field with `aria-describedby`; a server `conflict` shows its message with a "Tải lại" button; with `?correction=:id` the page shows the correction's text, source and date above the form and sends `resolvesCorrectionId`, then returns to `/admin/corrections`; "Tạo mã PIN mới" asks "Mã cũ sẽ hết hiệu lực. Tạo mã mới?" and then shows the PIN and the link `{origin}/vendor?stall={number}` once, with the line "Hãy ghi lại ngay. Mã này sẽ không hiện lại."

- [ ] **Step 1: Write the failing tests `AdminEdit.test.tsx`**

```ts
test('the dish editor is filled from the overview; changing the price and saving sends the whole dish with expectedUpdatedAt', async () => {
  renderApp('/admin/dishes/pho-bo');
  await user.clear(await screen.findByLabelText('Giá từ (nghìn đồng)')); await user.type(screen.getByLabelText('Giá từ (nghìn đồng)'), '55');
  await user.clear(screen.getByLabelText('Giá đến (nghìn đồng)')); await user.type(screen.getByLabelText('Giá đến (nghìn đồng)'), '55');
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  const body = lastBody('PUT /api/admin/dishes/pho-bo');
  expect(body.dish.price).toMatchObject({ min: 55, max: 55 });
  expect(body.expectedUpdatedAt).toBe(overview.dishes[0].updatedAt);
  expect(body.dish).not.toHaveProperty('updatedAt');
});
test('opened from a correction it shows the correction text and sends resolvesCorrectionId, then returns to the list', async () => { /* /admin/dishes/pho-bo?correction=c1 */ });
test('a price "đến" below "từ" shows the error under the field and sends nothing', async () => { /* … */ });
test('a 409 shows "Có người vừa sửa mục này. Tải lại trang rồi sửa tiếp." and a "Tải lại" button', async () => { /* … */ });
test('"Xác nhận hôm nay" sets the confirmation date to the Vietnam date of the service clock', async () => { /* demoNow 2026-11-23T17:30Z → 2026-11-24 */ });
test('"Tạo mã PIN mới" asks first, then shows the PIN and the vendor link once', async () => {
  // after confirming: text '482913' and 'http://localhost:3000/vendor?stall=5' are on screen
});
test('"Thêm quán" creates a stall with the defaults: listed off, photos off', async () => { /* lastBody('POST /api/admin/stalls').stall toMatchObject({ listed: false, allowOwnerPhotos: false }) */ });
test('ticking "Có chứa: Đậu phộng" adds peanut to contains', async () => { /* … */ });
```

- [ ] **Step 2: Run to see them fail** · `npx vitest run src/screens/admin/AdminEdit.test.tsx`

- [ ] **Step 3: Implement.** `AdminStalls` gets an "Sửa" link per row, a column "Hiển thị" (Có / Không) and the link "Thêm quán".

- [ ] **Step 4: Run** · `npm test && npm run typecheck && npm run lint`

- [ ] **Step 5: Try it** with `wrangler pages dev`: create a PIN for stall 5, sign in at `/vendor?stall=5` in a second window, send "2"; the first window's stall page shows "Sold out" within 10 seconds. Edit a price; the dish page shows the new price within 10 seconds.

- [ ] **Step 6: Commit**

```bash
git add src
git commit -m "feat: add stall and dish editors to the back office"
```

---

### Task 11: The Zalo stand-in

**Files:**
- Create: `server/zalo.test.ts`, `src/screens/admin/AdminZalo.tsx`, `src/screens/admin/AdminZalo.test.tsx`
- Modify: `server/zalo.ts`, `server/routes/admin.ts`, `src/routes.tsx`, `src/api/client.ts`

**Interfaces:**
- Produces in `server/zalo.ts`:

```ts
export const OA_ID = 'streetbite-oa';
export interface ZaloTextEvent {
  app_id: string; event_name: 'user_send_text'; timestamp: string;
  sender: { id: string }; recipient: { id: string };
  message: { msg_id: string; text: string };
}
export function simulatedEvent(stallId: string, text: string, at: Date): ZaloTextEvent;       // sender.id = 'zalo-sim-' + stallId
export function stallForSender(db: D1Database, senderId: string): Promise<string | null>;
export function sendZaloReply(db: D1Database, recipient: string, text: string, at: Date): D1PreparedStatement;   // outbox row
export function receiveZaloEvent(db: D1Database, event: ZaloTextEvent): Promise<{ reply: string; message: ThreadMessage }>;
```

  `receiveZaloEvent` refuses an event whose `event_name` is not `user_send_text` (`invalid`), looks the sender up (`not_found` "Số Zalo này chưa đăng ký cho quán nào." when unknown), calls `handleVendorMessage` with channel `zalo_sim`, and writes the reply to the outbox addressed to the sender id.
- Route `POST /api/admin/zalo-sim/messages` `{ stallId, text }` → `{ reply, message }`: builds `simulatedEvent` and calls `receiveZaloEvent`.
- Screen `/admin/zalo`, title "Zalo (giả lập)", two sections: "Chủ quán nhắn Hội" (the stall select, thread, 1 / 2 / 3 buttons, compose field and "Khách đang thấy:" from the old `VendorSim`, fed by `overview.threads` filtered to that stall and `zalo_sim`) and "Zalo của Hội" (`overview.outbox` where `recipient === 'association'`, newest first, each with its Vietnam time; empty text "Chưa có tin nào.").

- [ ] **Step 1: Write the failing tests `server/zalo.test.ts`**

```ts
test('a simulated "1" for stall s03 updates s03 exactly as the vendor page would and logs the reply to the outbox', async () => {
  const res = await call(env, 'POST', '/api/admin/zalo-sim/messages', { cookie: admin, body: { stallId: 's03', text: 'mở hàng' } });
  expect((await res.json()).reply).toMatch(/^Đã ghi: MỞ HÀNG lúc/);
  expect(await env.DB.prepare("SELECT recipient, text FROM outbox").first()).toMatchObject({ recipient: 'zalo-sim-s03' });
  expect(await env.DB.prepare("SELECT channel FROM messages").first()).toEqual({ channel: 'zalo_sim' });
});
test('an event from an unregistered sender changes nothing', async () => {
  await expect(receiveZaloEvent(env.DB, { ...simulatedEvent('s03', '2', new Date()), sender: { id: 'stranger' } })).rejects.toMatchObject({ status: 404 });
  expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM status_updates').first<{ n: number }>())!.n).toBe(0);
});
test('an event that is not user_send_text is refused', async () => { /* … */ });
test('the simulator route needs an admin session; there is no public webhook route', async () => {
  expect((await call(env, 'POST', '/api/admin/zalo-sim/messages', { body: { stallId: 's03', text: '1' } })).status).toBe(401);
  expect((await call(env, 'POST', '/api/zalo/webhook', { body: {} })).status).toBe(404);
});
```

- [ ] **Step 2: Write the failing screen tests**

```ts
test('choosing a stall and tapping 2 posts { stallId, text: "2" } and shows the reply', async () => { /* … */ });
test('"Zalo của Hội" lists association messages newest first and hides replies to vendors', async () => {
  // outbox: association 'Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex' and one addressed to zalo-sim-s03
  expect(within(screen.getByRole('region', { name: 'Zalo của Hội' })).getAllByRole('listitem')).toHaveLength(1);
});
```

- [ ] **Step 3: Run to see them fail** · `npx vitest run server/zalo.test.ts src/screens/admin/AdminZalo.test.tsx`

- [ ] **Step 4: Implement.**

- [ ] **Step 5: Run** · `npm test && npm run typecheck`

- [ ] **Step 6: Commit**

```bash
git add server src
git commit -m "feat: add the zalo stand-in"
```

---

### Task 12: Demo tools and removal of the prototype's local service

**Files:**
- Create: `src/screens/admin/AdminTools.tsx`, `AdminTools.test.tsx`, `server/tools.test.ts`
- Modify: `server/routes/admin.ts`, `src/routes.tsx`, `src/state/stores.ts`, `src/state/stores.test.ts`, `src/state/reset.ts`, `src/api/client.ts`
- Delete: `src/screens/sim/VendorSim.tsx`, the `/sim/vendor` route, `useService` and its storage keys, `src/screens/admin/Service.test.tsx` (its cases now live in Tasks 5, 8 and 11)

**Interfaces:**
- Produces:
  - `PUT /api/admin/demo-clock` `{ demoNow: string | null }` → `{ demoNow }`; the string must parse as a date (stored as ISO UTC); bumps the version
  - `POST /api/admin/reset` `{ confirm: 'RESET' }` → `{ ok: true }`: `seedDatabase(db, datasetFor(env))`; anything else in `confirm` is `invalid`
  - Screen `/admin/tools`, title "Công cụ trình diễn": a `datetime-local` field "Đồng hồ trình diễn (giờ Việt Nam)" with buttons "Đặt giờ" and "Dùng giờ thật", the line "Áp dụng cho mọi máy đang mở StreetBite." and the current value; the button "Đặt lại dữ liệu mẫu" with the confirmation "Xoá mọi trạng thái, tin nhắn, góp ý và yêu cầu tour, và đưa dữ liệu quán về ban đầu. Tiếp tục?"
  - The `datetime-local` value is read as Vietnam time: `2026-11-23T08:00` → `2026-11-23T01:00:00.000Z`

- [ ] **Step 1: Write the failing tests `server/tools.test.ts`**

```ts
test('setting the demo clock changes serverNow for everyone and bumps the version; null returns to real time', async () => { /* … */ });
test('a demo clock that is not a date is refused', async () => { /* 'tomorrow' → 400 */ });
test('reset restores the seed and clears activity but keeps the admin and the PINs', async () => {
  // before: unlist s02, send a status, a correction, a booking; set a PIN for s05
  await call(env, 'POST', '/api/admin/reset', { cookie: admin, body: { confirm: 'RESET' } });
  const snap: Snapshot = await (await call(env, 'GET', '/api/snapshot')).json();
  expect(snap.stalls).toHaveLength(8); expect(snap.latestUpdates).toEqual([]); expect(snap.demoNow).toBeNull();
  for (const t of ['corrections', 'bookings', 'messages', 'outbox']) expect(await count(t)).toBe(0);
  expect((await call(env, 'GET', '/api/admin/me', { cookie: admin })).status).toBe(200);
  expect((await call(env, 'POST', '/api/vendor/login', { body: { stallNumber: 5, pin } })).status).toBe(200);
  expect(snap.version).toBeGreaterThan(versionBefore);
});
test('reset without the confirm word, or without an admin session, does nothing', async () => { /* 400, 401 */ });
```

- [ ] **Step 2: Write the failing screen tests**

```ts
test('"Đặt giờ" sends the field as Vietnam time', async () => {
  // type 2026-11-23T08:00 → lastBody('PUT /api/admin/demo-clock') toEqual({ demoNow: '2026-11-23T01:00:00.000Z' })
});
test('"Đặt lại dữ liệu mẫu" asks first; cancelling sends nothing', async () => { /* … */ });
test('/sim/vendor is gone: it shows the Not-found page', async () => { /* … */ });
```

- [ ] **Step 3: Run to see them fail**, **Step 4: implement**, **Step 5: run** `npm test && npm run typecheck && npm run lint` (no reference to `useService` or `VendorSim` may remain: `grep -rn "useService\|VendorSim" src` prints nothing).

- [ ] **Step 6: Commit**

```bash
git add -u src server && git add src/screens/admin/AdminTools.tsx src/screens/admin/AdminTools.test.tsx server/tools.test.ts
git commit -m "feat: add demo clock and reset, drop the local service store"
```

---

### Task 13: Map and walking routes

**Files:**
- Create: `src/domain/geo.ts`, `src/domain/geo.test.ts`, `src/ui/StallMap.tsx`, `src/ui/StallMap.css`, `src/ui/MapPicker.tsx`, `src/state/routes.ts`, `src/state/routes.test.ts`, `src/screens/visitor/Route.test.tsx`
- Modify: `src/domain/types.ts` (remove `Stall.pos`), `src/domain/validate.ts`, `src/fixtures/stalls.ts`, `src/screens/visitor/Explore.tsx`, `StallPage.tsx`, `src/screens/admin/AdminStallEdit.tsx`, `vite.config.ts`, `src/i18n/en.ts`, `vi.ts`, `package.json`
- Delete: `src/ui/DistrictMap.tsx`

**Interfaces:**
- Produces:
  - `distanceM(a: LatLng, b: LatLng): number` (haversine), `formatDistance(m: number): string` ("about 350 m" rounded to 50 m; "about 1.2 km" from 1000 m), `walkMinutes(m: number): number` (4.5 km/h, rounded up, at least 1), `type LatLng = { lat: number; lng: number }` in `src/domain/geo.ts`
  - `routeStart(here: LatLng | null, stall: LatLng, entrance: LatLng): { from: LatLng; kind: 'here' | 'entrance' }` — `entrance` when `here` is null or more than 3000 m from the stall
  - `src/state/routes.ts`: `interface WalkRoute { stallId: string; from: LatLng; fromKind: 'here' | 'entrance'; distanceM: number; minutes: number; line: [number, number][]; fetchedAt: number }`; `fetchWalkRoute(stall: Stall, from: LatLng, fromKind): Promise<WalkRoute>`; `useRoutes` store `{ byStall: Record<string, WalkRoute>; save(r): void }` persisted under `streetbite.v2.routes`
  - Routing request: `GET https://routing.openstreetmap.de/routed-foot/route/v1/foot/{from.lng},{from.lat};{to.lng},{to.lat}?overview=full&geometries=geojson`, 8-second timeout; uses `routes[0].distance`, `routes[0].duration` (minutes = ceil(duration / 60)) and `routes[0].geometry.coordinates`
  - `<StallMap stalls selectedId onSelect route? picker? />`: default export, loaded with `React.lazy`; Leaflet with `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, `crossOrigin: 'anonymous'`, attribution "© OpenStreetMap contributors", `maxZoom: 19`; pins are `divIcon`s carrying the stall number and the status icon and colour of `statusLook`; fits its bounds to the stalls
  - `<MapPicker value onChange />` for the stall editor: tapping the map sets lat/lng
- Service worker: add to `workbox.runtimeCaching` one entry — `urlPattern: /^https:\/\/tile\.openstreetmap\.org\//`, handler `CacheFirst`, `cacheName: 'osm-tiles'`, `expiration: { maxEntries: 400, maxAgeSeconds: 2592000 }`, `cacheableResponse: { statuses: [200] }`. No tile is ever requested by code other than Leaflet showing it.
- Copy: `route.show` en "Show walking route", vi "Xem đường đi bộ"; `route.privacy` en "Your location is sent to a routing service to draw the route.", vi "Vị trí của bạn được gửi tới dịch vụ tìm đường để vẽ lộ trình."; `route.result` en "{d} · about {m} min on foot", vi "{d} · đi bộ khoảng {m} phút"; `route.fromEntrance` en "From Hoàn Kiếm Lake, because your location is off or far away.", vi "Tính từ Hồ Hoàn Kiếm, vì chưa có vị trí của bạn hoặc bạn ở xa."; `route.fallback` en "Straight line: {d}. The street route needs a connection.", vi "Đường chim bay: {d}. Cần có mạng để xem đường phố."; `route.saved` en "Route saved at {t}", vi "Lộ trình lưu lúc {t}"; `map.offline` en "The street map needs a connection. Pins and distances still work.", vi "Cần có mạng để xem bản đồ đường phố. Ghim và khoảng cách vẫn dùng được."

- [ ] **Step 1: Install and verify the outside services** · `npm i leaflet && npm i -D @types/leaflet`. Then check, with one `curl` each, that a tile URL answers `200` with `access-control-allow-origin`, and that the routing URL above answers JSON with `routes[0].geometry.coordinates` for `105.8523,21.0318;105.8473,21.0310`. Read the OpenStreetMap tile usage policy and the routing server's usage note. If the routing host or path differs, use the current one and note it in the commit body. Open the entrance point `21.0318, 105.8523` on the map and move it to the pavement at the north end of Hoàn Kiếm Lake if it is not there; update the constant in `server/seed.ts` and its test.

- [ ] **Step 2: Write the failing tests `src/domain/geo.test.ts`**

```ts
test('distance between two Old Quarter points is within 2% of 536 m', () => {
  expect(distanceM({ lat: 21.0318, lng: 105.8523 }, { lat: 21.0310, lng: 105.8472 })).toBeGreaterThan(520);
  expect(distanceM({ lat: 21.0318, lng: 105.8523 }, { lat: 21.0310, lng: 105.8472 })).toBeLessThan(550);
});
test('formatDistance rounds to 50 m and switches to km', () => {
  expect(formatDistance(337)).toBe('about 350 m'); expect(formatDistance(20)).toBe('about 50 m'); expect(formatDistance(1240)).toBe('about 1.2 km');
});
test('walkMinutes: 4.5 km/h, rounded up, never 0', () => { expect(walkMinutes(337)).toBe(5); expect(walkMinutes(10)).toBe(1); });
test('routeStart uses the entrance with no location or beyond 3 km', () => {
  const stall = { lat: 21.031, lng: 105.8472 }, entrance = { lat: 21.0318, lng: 105.8523 };
  expect(routeStart(null, stall, entrance).kind).toBe('entrance');
  expect(routeStart({ lat: 21.07, lng: 105.80 }, stall, entrance).kind).toBe('entrance');
  expect(routeStart({ lat: 21.033, lng: 105.85 }, stall, entrance)).toEqual({ from: { lat: 21.033, lng: 105.85 }, kind: 'here' });
});
```

(`formatDistance` returns the English form; the Vietnamese screen uses `t('distance.m' | 'distance.km')` built on the same rounding — export `roundDistance(m): { value: number; unit: 'm' | 'km' }` and test that too.)

- [ ] **Step 3: Write the failing tests `src/state/routes.test.ts` and `Route.test.tsx`** (mock `fetch`, `navigator.geolocation`, and `vi.mock('../../ui/StallMap')` with a stub that renders `data-testid="map"` and the number of route points)

```ts
test('fetchWalkRoute asks for lng,lat order and maps the answer', async () => {
  expect(fetchMock.mock.calls[0][0]).toContain('/foot/105.8523,21.0318;105.8472,21.031?');
  expect(route).toMatchObject({ distanceM: 612, minutes: 8, fromKind: 'here' }); expect(route.line[0]).toEqual([21.0318, 105.8523]);
});
test('the stall page does not ask for location until "Show walking route" is tapped', async () => {
  renderApp('/stall/s05'); expect(geo.getCurrentPosition).not.toHaveBeenCalled();
});
test('tapping it shows distance and minutes and stores the route', async () => { /* 'about 600 m · about 8 min on foot' */ });
test('location refused: the route starts from the entrance and says so', async () => { /* 'From Hoàn Kiếm Lake, because …' */ });
test('routing server down or timing out: the straight-line fallback shows and nothing is stored', async () => {
  fetchMock.mockRejectedValue(new TypeError('x'));
  expect(await screen.findByText(/^Straight line: about \d+ m\. The street route needs a connection\.$/)).toBeInTheDocument();
});
test('a malformed routing answer is treated as down', async () => { /* { routes: [] } and 'not json' */ });
test('offline with a saved route: the saved route shows with its time', async () => { /* 'Route saved at 10:42' */ });
test('Explore → Map shows one pin per listed stall and selecting a pin shows its stall row', async () => { /* via the stub's onSelect */ });
```

- [ ] **Step 4: Run to see them fail**, **Step 5: implement.** `StallPage`: the mini map shows the one stall; under it the button, the privacy line, then the result. `Explore` map view replaces `DistrictMap`. Both show `map.offline` when `navigator.onLine` is false. Remove `pos` from the type, the validator, the fixtures and any test that uses it. The stall editor gets `<MapPicker>` above the lat/lng fields.

- [ ] **Step 6: Run** · `npm test && npm run typecheck && npm run lint && npm run build`

- [ ] **Step 7: Look at it** with `wrangler pages dev`: pan and zoom Explore → Map; open a stall, tap "Show walking route"; switch the browser to offline and reload: viewed tiles and the saved route remain.

- [ ] **Step 8: Commit**

```bash
git add -u src && git add src/domain/geo.ts src/domain/geo.test.ts src/ui/StallMap.tsx src/ui/StallMap.css src/ui/MapPicker.tsx src/state/routes.ts src/state/routes.test.ts src/screens/visitor/Route.test.tsx vite.config.ts package.json package-lock.json
git commit -m "feat: add real map and walking routes"
```

---

### Task 14: Demo data, the demo line and price sources

**Files:**
- Create: `src/demo/places.ts`, `src/demo/places.test.ts`, `src/ui/DemoLine.tsx`, `docs/demo-data/README.md`
- Modify: `server/seed.ts`, `server/snapshot.test.ts`, `src/screens/visitor/StallPage.tsx`, `DishPage.tsx`, `SettingsPage.tsx`, `src/ui/BusyChart.tsx` or its caller, `src/i18n/en.ts`, `vi.ts`, the stall and dish page tests

**Interfaces:**
- Consumes: `docs/demo-data/research-a.json` … `research-d.json`, `docs/demo-data/befood/*.json`, `validateStall`, `validateDish`
- Produces: `DEMO: Dataset` in `src/demo/places.ts`; `datasetFor(env)` returns `DEMO` for `SEED = 'demo'`
- The 12 places, with ids `d01`–`d12` and numbers 1–12, in this order: Bún Chả Ta (21 Nguyễn Hữu Huân), Cà Phê Giảng (39 Nguyễn Hữu Huân), Bánh Cuốn Thanh Vân (14 Hàng Gà), Bún Chả Đắc Kim (67 Đường Thành), Bách Phương – Bún Bò Nam Bộ (75 Hàng Điếu), Bánh Mì Bami Bread (98 Hàng Bạc), Chè Hương Hải (85 Hàng Bạc), Bún Riêu Hàng Bạc (11 Hàng Bạc), Bà Thìn – Xôi Chè (1 Bát Đàn), Cháo Sườn Cô Là (2A Lý Quốc Sư), Bún Đậu Gốc Đa (4 Ngõ Gạch), Bánh Rán Cổ Truyền (52 Hàng Chiếu).
- Rules for each record (spec §5.3):
  - From the research files only: `name`, address (as `landmark.vi`; `landmark.en` is the same address written for an English reader, e.g. "21 Nguyễn Hữu Huân street"), `geo`, `pattern.opens` / `usuallyEndsBy` from the newest dated source (for split hours use the first opening and the last closing), dish `nameVi` and `price`. Up to 6 dishes per place, the ones it is known for; skip combos, drinks at food places, items sold by the kilogram and inactive items.
  - `price`: thousands of đồng, `confirmedOn` = the date the price was observed (`2026-11-24` for beFood, the research date for the others), `source` one of "beFood", "shop menu", "press".
  - `ingredients`, `contains`, `mayContain`, `removable`: the standard recipe of the dish plus anything the research states for that place (for example peanuts on bún bò Nam Bộ; fish sauce and bone broth in the bánh cuốn dipping sauce; egg in every Giảng egg drink). Put a substance in `mayContain`, not nowhere, when recipes commonly vary (fish sauce in broths and dips, peanut garnish, MSG is not a tracked substance).
  - No `vendorConfirmedOn`, no `associationVerifiedOn`. `demo: true`, `listed: true`, `allowOwnerPhotos: false`, `busyHours: []`, `extras: []`, `cashOnly` true only where a research file says so, `untilSoldOut: false`.
  - `ownerTerm`: `'cô'` for Cô Là, `'bà'` for Bà Thìn, `'anh/chị'` for the rest. `kind`, `desc`, `sayIt` and `art` are written by us (description of the dish, not claims about the place).
  - `howToEat` only where a research file describes it (mix bún bò Nam Bộ before eating; egg coffee arrives in a bowl of hot water); otherwise `[]`.
- Screens: `<DemoLine />` on the stall page and the dish page when the stall has `demo: true`. Copy `demo.line` en "Demo data · ingredients follow the usual recipe and are not confirmed by this stall", vi "Dữ liệu trình diễn · nguyên liệu theo công thức thông thường, quán chưa xác nhận". When `price.source` is set, the dish page shows `price.from` en "Price from {source}, {date} · may differ at the stall", vi "Giá theo {source}, {date} · tại quán có thể khác" in place of "confirmed {date}". The busy-hours chart and its heading are hidden when `busyHours` is empty. Settings gets an "About the data" block: `about.data` en "Map and place data © OpenStreetMap contributors. Menus and prices from the stalls' own pages, beFood and the press, collected in November 2026.", vi "Bản đồ và dữ liệu địa điểm © những người đóng góp OpenStreetMap. Thực đơn và giá lấy từ trang của quán, beFood và báo chí, thu thập tháng 11/2026."
- `docs/demo-data/README.md`: what each file is, how it was collected (public pages, beFood's sitemap pages only, no search API), the date, and the rules above.

- [ ] **Step 1: Write the failing tests `src/demo/places.test.ts`**

```ts
test('there are 12 valid places numbered 1 to 12, all demo, none confirmed', () => {
  expect(DEMO.stalls.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const s of DEMO.stalls) { expect(validateStall(s).ok).toBe(true); expect(s.demo).toBe(true); expect(s.allowOwnerPhotos).toBe(false); }
  for (const d of DEMO.dishes) {
    expect(validateDish(d).ok).toBe(true);
    expect(d.vendorConfirmedOn).toBeUndefined(); expect(d.associationVerifiedOn).toBeUndefined();
    expect(d.price.source).toMatch(/^(beFood|shop menu|press)$/);
  }
});
test('every place has 1 to 6 dishes and every dish belongs to a place', () => { /* … */ });
test('every place is inside the Old Quarter box', () => {
  for (const s of DEMO.stalls) { expect(s.geo.lat).toBeGreaterThan(21.028); expect(s.geo.lat).toBeLessThan(21.040); expect(s.geo.lng).toBeGreaterThan(105.844); expect(s.geo.lng).toBeLessThan(105.857); }
});
test('every beFood price matches the saved beFood extract', () => {
  // for each dish with source 'beFood': find the extract of its place in docs/demo-data/befood/, find the item by name, expect price.min*1000 === item.price
});
test('spot checks against the research', () => {
  expect(dish('Bún chả Ta').price).toMatchObject({ min: 80, max: 80, source: 'shop menu' });
  expect(dish('Cafe trứng').contains).toContain('egg');
  expect(dish('Bún bò Nam Bộ').contains).toContain('peanut');
  expect(dish('Bánh cuốn nhân thịt lợn').price).toMatchObject({ min: 45, max: 45, source: 'press' });
});
test('no demo dish can be shown as "Fits": a vegan profile gets ask_first or not_for_you for every dish', () => {
  const vegan = { preset: 'vegan' as const, avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy'] as Substance[], allergies: [] };
  for (const d of DEMO.dishes) expect(dietFit(d, vegan).fit).not.toBe('fits');
  for (const d of DEMO.dishes) expect(dietFit(d, { avoid: [], allergies: ['sesame'] }).fit).not.toBe('fits');
});
```

- [ ] **Step 2: Write the failing screen tests**

```ts
test('a demo stall and its dish page show the demo line; a fixture stall does not', () => { /* seedCatalog({ data: DEMO }) */ });
test('a dish with a price source shows "Price from beFood, 24 Nov 2026 · may differ at the stall"', () => { /* … */ });
test('a stall with no busy hours hides the chart heading', () => { /* … */ });
test('the vendor card of a place with the neutral owner term opens with "Anh/chị ơi, cho em:"', () => { /* … */ });
```

- [ ] **Step 3: Run to see them fail**, **Step 4: write `places.ts` and the screen changes**, **Step 5: run** `npm test && npm run typecheck && npm run lint`. Add to `server/snapshot.test.ts`: with `SEED = 'demo'` the first snapshot has 12 stalls.

- [ ] **Step 6: Commit**

```bash
git add src/demo src/ui/DemoLine.tsx src/screens src/ui src/i18n server docs/demo-data/README.md
git commit -m "feat: add twelve real demo places"
```

---

### Task 15: End-to-end tests, preview deploy, documents

**Files:**
- Create: `e2e/setup.ts`, `e2e/mvp.spec.ts`, `docs/presentation-script.md`
- Modify: `e2e/scenarios.spec.ts`, `playwright.config.ts`, `package.json`, `wrangler.toml`, `../README.md`, `docs/roadmap.md`, `docs/requirements/01-product-requirements.md` (phase column of FR-24, FR-34, FR-35, FR-43, FR-44, FR-45), `docs/requirements/03-information-architecture-and-screens.md` (sitemap: `/vendor`, `/admin/login`, editors, `/admin/zalo`, `/admin/tools`; `/sim/vendor` removed)

**Interfaces:**
- npm scripts: `"e2e:serve": "node e2e/setup.ts && wrangler pages dev dist --port 4173 --binding SEED=fixtures --persist-to .wrangler/e2e"`, `"e2e": "npm run build && playwright test"`. `e2e/setup.ts` deletes `.wrangler/e2e`, applies the migrations with `--local --persist-to .wrangler/e2e`, and inserts admin `hoi` / `e2e-password-1` using `hashSecret`.
- `playwright.config.ts`: `webServer.command: 'npm run e2e:serve'`, `fullyParallel: false`, `workers: 1` (one shared database).
- Helpers in `e2e/mvp.spec.ts`: `adminApi(request)` signs in through `/api/admin/login` and returns a context with the cookie; `resetServer(request)` posts the reset; `setClock(request, '2026-11-23T08:00')` puts the demo clock (Vietnam time); `pinFor(request, stallId)` returns a new PIN. Every test starts with `resetServer` and `setClock`.

- [ ] **Step 1: Update `e2e/scenarios.spec.ts`**: `setDemoClock` uses `setClock`; statuses are staged with the vendor API instead of `/sim/vendor`; the S5 and S10 scenarios sign in to the back office. All existing visitor scenarios must pass unchanged in what they assert.

- [ ] **Step 2: Write `e2e/mvp.spec.ts`**

```ts
test('a vendor sends 2 and a visitor\'s open stall page turns to "Sold out" without a reload', async ({ browser, request }) => {
  const pin = await pinFor(request, 's05');
  const visitor = await (await browser.newContext()).newPage(); await onboard(visitor); await visitor.goto('/stall/s05');
  const vendor = await (await browser.newContext()).newPage(); await vendor.goto('/vendor?stall=5');
  await vendor.getByLabel('Mã PIN').fill(pin); await vendor.getByRole('button', { name: 'Vào' }).click();
  await vendor.getByRole('button', { name: '2' }).click();
  await expect(visitor.getByText('Sold out · updated 08:00')).toBeVisible({ timeout: 15_000 });
});
test('a visitor report is approved by editing the price, and the visitor sees the new price', async ({ browser, request }) => { /* report → admin "Sửa và duyệt" → price 55 → visitor dish page shows 55k within 15 s */ });
test('a tour request reaches "Zalo của Hội", is confirmed, and the visitor sees Confirmed', async ({ browser, request }) => { /* … */ });
test('the demo clock set in the back office changes "Open now" on a visitor phone', async ({ browser, request }) => { /* 08:00 → usually open; 23:00 → usually closed */ });
test('offline: the app opens with its last data and shows the staleness line', async ({ browser }) => { /* context.setOffline(true); reload; 'Offline · showing what we knew at' */ });
test('a second vendor cannot use the first stall: wrong PIN five times locks sign-in', async ({ page, request }) => { /* … "Nhập sai quá nhiều lần. Thử lại sau 15 phút." */ });
test('accessibility: /vendor (both states), /admin/login, /admin, a stall editor, a dish editor, /admin/zalo, /admin/tools and Explore → Map have no axe violations', async ({ page, request }) => { /* AxeBuilder per page; exclude the Leaflet tile pane */ });
```

- [ ] **Step 3: Run** · `npm run e2e` · Expected: every scenario passes. Fix what fails in the app, not by loosening an assertion.

- [ ] **Step 4: Create the preview database and deploy the branch**

```bash
npx wrangler d1 create streetbite-preview            # put the printed id in wrangler.toml
npx wrangler d1 migrations apply streetbite-preview --remote
SB_ADMIN_PASSWORD='<ask the product owner>' npm run admin:password -- remote
npm run build && npx wrangler pages deploy dist --project-name streetbite --branch mvp
```

Ask the product owner for the admin password before the third line; never invent or commit it. Expected address: `https://mvp.streetbite.pages.dev`. Then check, with `curl`, that `https://streetbite.pages.dev/api/snapshot` is **not** served by a Function (the prototype is untouched) and that `https://mvp.streetbite.pages.dev/api/snapshot` returns 12 stalls. If the preview deployment cannot reach its database through `wrangler.toml`, stop and report: the fallback in the spec (§10, risk 1) is a separate Pages project, which is the product owner's call.

- [ ] **Step 5: Check on the deployed preview** with two phones and a laptop: the three two-device flows of Step 2, the map and one route, airplane mode after one visit.

- [ ] **Step 6: Write the documents.** `README.md`: what the MVP is, local run (`wrangler pages dev`, migrations, admin password), tests, deploy to preview, how to move it to production later. `docs/roadmap.md`: version 0.3, phases 3–5 restated as done / mocked / left (real Zalo, vendor-confirmed data, offline map). `docs/presentation-script.md`: before the talk (reset, demo clock 08:00 on 23 Nov 2026 or the day's date, open the map and one route on each phone, PINs for two stalls), then the live sequence — visitor sets a diet and finds a dish; vendor sends 2; visitor reports a price and the association fixes it; tour request to "Zalo của Hội" and confirmation; walking route; airplane mode — with what to say if the room's network fails.

- [ ] **Step 7: Final checks** · `npm test && npm run typecheck && npm run lint && npm run e2e` · Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add e2e playwright.config.ts package.json wrangler.toml ../README.md ../docs/roadmap.md ../docs/presentation-script.md ../docs/requirements
git commit -m "test: add two-device scenarios and document the mvp"
```

---

## Requirement coverage

| Spec section | Task |
|---|---|
| §4 architecture, §5.1 tables | 1 |
| §5.2 fixtures, validators, type changes | 2 |
| §5.3 demo data, demo line, price source, owner term | 2 (types), 14 |
| §5.4 personal data: read by id, 30-day deletion | 7, 8 |
| §6 time: service clock, clock correction, shared demo clock | 3, 4, 12 |
| §7 public API | 3, 7 |
| §7 vendor API | 5 |
| §7 admin API | 8, 9, 11, 12 |
| §8.1 visitor: snapshot, first launch, offline line, pruning, online-only writes, Settings | 4, 7 |
| §8.2 vendor page | 6 |
| §8.3 back office: sign-in, editors, corrections, PINs, tools | 8, 9, 10, 12 |
| §8.4 Zalo stand-in | 7 (outbox), 11 |
| §8.5 map and routes | 13 |
| §9 delivery: branch, tag, preview, tests, secrets | 1, 15 |
| §10 risks 1–5 | 1 (spike already done), 13 (step 1), 15 (steps 4–5) |
