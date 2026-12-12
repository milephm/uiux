# 04 — Recipes, testing, pitfalls

## "To change X, edit Y"
| Task | Touch |
|---|---|
| Add/rename a visitor UI string | `src/i18n/en.ts` + `vi.ts` (same key; `tsc` fails if `vi` lacks it), use `useT()`. Admin/vendor screens: edit the inline Vietnamese in the TSX |
| New visitor screen | `src/screens/visitor/Foo.tsx` (+ `Foo.test.tsx` via `renderApp('/foo')`), register in `routes.tsx`, decide `bottomBarFor`/`showsOrderBar`/`isWideArea`; update doc 03 screen inventory |
| New admin page | `screens/admin/AdminFoo.tsx` inside `<AdminGuard>` in `routes.tsx`, nav entry in `AdminShell.tsx`; data from `useAdmin` overview (add field to `AdminOverview` in `shared/api.ts` + `routes/admin.ts` overview) |
| New API endpoint | route in `server/routes/*.ts` (or new module mounted in `server/app.ts`), types in `src/shared/api.ts`, helper in `src/api/client.ts`, test in `server/*.test.ts` using `makeTestEnv`/`call` |
| Write that visitors must see | include `bumpVersion(db)` in the same `db.batch` (else snapshot ETag unchanged) |
| New/changed DB column or table | new `migrations/000N_*.sql` (never edit applied ones); apply `wrangler d1 migrations apply streetbite-preview --local|--remote`; update `seed.ts` `EMPTIED` if table is demo data; README migration list |
| New field on Stall/Dish | `domain/types.ts`, `domain/validate.ts` (+test), admin editor fields (`screens/admin/AdminStallEdit|AdminDishEdit`, `fields.tsx`), demo/fixture data if needed. Stored as JSON `doc`, so no migration; make it optional (old rows lack it) |
| Diet/allergy rule | `domain/diet.ts` (+`diet.test.ts`), copy in `domain/orderCard.ts`; spec doc 04 §5–6 |
| Order-card wording / form of address | `domain/orderCard.ts` (`buildOrderCard`, `addressTerms`) + test; spec doc 04 §6 |
| Opening-status text/rules | `domain/status.ts`; vendor words doc 04 §3–4. Which demo places start "open": `server/demoStatus.ts` `DEMO_OPENED` |
| Filters / ordering | `domain/catalog.ts`, state `state/useFilters.ts`, UI `ui/FilterBar.tsx` + the sheet in `screens/visitor/Explore.tsx` |
| Colours, dark/sun mode | `styles/theme.css` only (`theme.test.ts` checks 4.5:1 contrast per mode) |
| Demo place facts | `src/demo/places.ts` (+ sources in `docs/demo-data/`); photos via `npm run photos:*`; then **Công cụ → Đặt lại dữ liệu mẫu** on a live DB |
| Offline map area | `npm run map:build`, `docs/map-data.md`, `public/map/hanoi.{pmtiles,json}` |
| Vendor message words | `domain/status.ts` `parseStatusMessage` (+test), `server/vendorMessage.ts`; a new status also needs `statusLook.ts`, `notOpenBanner.ts`, `orderWarnings.ts`, `dashboard.ts`, the vendor keys in `VendorPage.tsx` and `AdminZalo.tsx`, doc 04 §3–4 |
| What a vendor may edit alone | `domain/vendorEdit.ts` (+test), `server/routes/vendor.ts`, `screens/vendor/VendorEdits.tsx`; FR-36 |
| The tour (defaults, rules, places) | `domain/tour.ts` `DEFAULT_TOUR`/`validateTourBooking`; the association edits it at `/admin/tour`; asking stalls in `server/tourChecks.ts` |
| Move photos to R2 | implement `PhotoStore` in `server/photoStore.ts`, switch `photoStoreOf` |

## Tests
- `npm test` — Vitest. Browser tests (jsdom): `renderApp(path)`, `seedCatalog()`, query by role/accessible name. Network is **blocked by default** (`fetch` rejects); use `stubFetch()`, `mockApi(route,status,body)`, `lastBody(route)`, `snapshotResponse()`, `setOnline(false)`. `StallMap` is globally mocked (`src/ui/__mocks__`). Server tests (`server/*.test.ts`, node env) run on a real local D1 via `makeTestEnv()`; timeout 15 s.
- `npm run e2e` — builds, starts wrangler on :4173 with fixtures + fresh DB (`.wrangler/e2e`), admin `hoi` / test password in `e2e/helpers.ts`; 3 specs (`scenarios`, `redesign`, `mvp`), serial; external services are stubbed. Port 4173 must be free. `SHOTS=1` writes screenshots.
- Run a single file: `npx vitest run src/domain/diet.test.ts`. Typecheck `npm run typecheck` (src only; server types come from `tsconfig.server.json` via `tsc -b` in `npm run build`).
- Order to verify a change: `npm test` → `npm run typecheck` → `npm run lint` → (UI/route changes) `npm run e2e`.

## Gotchas / known drift (verify before trusting)
- Docs were re-checked against the code on 2026-12-12 after the UI/UX review fixes (branch `uiux-note-fixes`); before that on 2026-12-10 (`.claude/agents/*` now point at `theme.css` and `src/demo/`). `docs/requirements/` §8 of doc 04 ("Seed data (prototype)") and §9's first paragraphs describe the prototype; their MVP paragraphs are current. `docs/superpowers/*` and `docs/copy-edit-report.md` are history: never update them, never trust them over code. Reality: tokens in `styles/theme.css`, Tailwind classes, seed in `src/demo/` + `src/fixtures/`, `src/data/` only has `guide.ts`.
- `npm run dev` (Vite, :5173) has no API → visitor app stalls at "Could not load the stalls". Use `npm run build` + `npx wrangler pages dev dist` (:8788); rebuild after each change.
- Sessions, lock-outs and rate limits use real time; statuses and the UI use the **demo clock** (`serviceNow`/`useNow`) — don't mix them.
- `app/scripts/*.ts`, `e2e/setup.ts` and `server/password.ts` run directly in Node: no enums/namespaces/parameter properties, imports end in `.ts`, no path alias.
- Demo places' facts come from published recipes, not from the stalls: `ConfirmBadge fromRecipe` and `DemoLine` say so, and an allergic visitor is always sent to ask the vendor there, until the owner confirms the dish on `/vendor`. In the demo data `withStallConfirmation` (`demo/places.ts`) marks every other dish of each stall (the 1st, 3rd, …) as confirmed by the stall, so both badges show; an already-seeded database keeps its old data until it is reseeded (`factsFromRecipe(stall, dish)` in `domain/diet.ts`: `demo && !stallConfirmedOn`). Use that helper, not `stall.demo`, for anything about a dish's facts.
- The visitor app starts "near me" and routes from Hoàn Kiếm Lake by default (`demoLocation`); screen tests that need the real browser position call `useSettings.getState().setDemoLocation(false)` in `beforeEach`.
- SMS, Zalo and e-mail are rows in `outbox`. On the live site nothing leaves the server, because no channel secret is set; once they are, `server/dispatch.ts` sends the rows each request writes (never e-mail, never `sim:` ids). A new outbox writer needs a recipient `destinations()` understands (`association`, `zalo-sim-<stall>`, `sms-sim-<stall>`, `zalo:<id>`, `sms:<phone>`, a visitor's phone); a simulator reply needs an id starting `sim:`. Test with `vi.stubGlobal('fetch', …)` and the `env.ZALO_*`/`env.SMS_*` fields set (`server/hooks.test.ts`, `dispatch.test.ts`).
- Vendor card/diet card text must never be truncated; touch targets ≥ 44 px; colour never the only signal (icons + words).
- Don't add a `404.html`; keep `public/_headers` (SW freshness).
- `dist/`, `.wrangler/`, `test-results/`, `node_modules/`, `e2e/screenshots/`, `public/photos/` are noise: exclude them from searches (`rg` respects `.gitignore` for the first three; pass `-g '!app/public/photos' -g '!app/e2e/screenshots'`).
- `.env` holds live secrets — never print or commit it.
- Back-office roles: a test or seed that inserts `admins` rows gets `role = 'staff'` by default. `signInAdmin`, `e2e/setup.ts` and `fixtureOverview()` use `hoi` as a **manager**; a test of staff limits sets `role: 'staff'`. The tour, the demo reset and account management are manager-only on the server.
- Home turns on "Open now" and "Fits my diet" once per session when a stall is open at the hour the page loads (`applyDefaults`). An e2e test that needs both groups or a given filter count must not assume either state: take the chip off, or open the sheet and `check()`.
- Playwright turns the HTTP cache off on any context with `route()` (`newDevice` stands in for OSM that way). The NFR-05 session test uses its own context and blocks the outside hosts over CDP instead, so the immutable `/assets/*` are not counted once per page.
- A report or tour request sent offline (or when `fetch` fails with `network`) goes to `state/outbox.ts` and is sent by `startOutbox()`; a test that sends offline should expect a saved item, not a disabled button. `resetAllStores()` empties it.

## Search tips (cheap)
- Find a screen by route: `routes.tsx`. Find who uses a store: `rg "useOrder\b" app/src -l`. Find an endpoint's client: `rg "'/api/<path>" app/src/api/client.ts`.
- Requirements by id: `rg "FR-34" docs/requirements`. Screen ids V0–V13/SIM1/A*: doc 03 §3.
- What changed recently: `git log --oneline -20`; design intent: latest files in `docs/superpowers/specs|plans/` (2026-12-08 figma-alignment).
