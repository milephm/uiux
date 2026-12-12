# 01 — Repo map

## Outer folder (`…/20261/ui ux/`, NOT a git repo)
Course workspace. Only `streetbite/` is the software project (own git repo, branch `main`, ~100 commits; PRs squash-merged).
- `Assignment/` — course deliverables (.docx/.pdf/.mp4): `User Requirements/` (personas, stories, empathy maps), `Task Analysis/` (user flows, scenarios, `Figures/*.py` generate HTA/flow diagrams, `_backup/`), `Prototyping/` (sitemap, wireframe, storyboard, journeys), `Stake holders meeting/` (client interview, minutes).
- `Slide/` — HCI lecture PDFs (L01–L12). `STREETBITE — First Draft.{html,pdf}`, `usability_requirements_document_template_v1-0.docx`.
- Binary/Office files: not useful to code agents. Requirements are already distilled in `streetbite/docs/requirements/`.

## `streetbite/` (the repo)
```
CLAUDE.md                 agent entry point (this guide's pointer)
README.md / README.vi.md  run, deploy, sign-in, data, photos, map (EN / VI, same content)
.env                      LIVE passwords/PINs — git-ignored, never read aloud/commit
.claude/agents/           5 sub-agent prompts: screen-builder, spec-auditor, design-system-reviewer,
                          vi-copy-reviewer, usability-test-planner (git-ignored; partly stale, see pitfalls)
.superpowers/             brainstorm + SDD task briefs/reports/diffs (history, git-ignored, ignore)
docs/                     see below
app/                      the whole application
```

## `app/` (run every npm command here)
```
package.json              scripts: dev build test typecheck lint e2e icons photos:* admin:password map:build
vite.config.ts            alias '@'→src, React, Tailwind, PWA/workbox runtime caches, vitest config (jsdom)
wrangler.toml             Pages project "streetbite", D1 binding DB = streetbite-preview, var SEED="demo"
tsconfig.{app,node,server}.json   app = src, server = server+functions
.oxlintrc.json            lint rules (hooks + only-export-components)
components.json           shadcn config
playwright.config.ts      e2e: webServer `npm run e2e:serve` on :4173, 1 worker, viewport 390×844
index.html                SPA shell (theme-color meta, root div)
functions/api/[[route]].ts  Pages Function: `handle(app)` from server/app.ts — the ONLY server entry
migrations/0001..0005.sql   D1 schema (see 02-backend.md)
public/                   _headers, _routes.json (/api/* only runs code), icons, map/hanoi.{pmtiles,json}, photos/ (~600 webp)
scripts/                  build-map.ts, pmtiles-writer.ts, fetch-photos.ts, make-fixture-photos.ts, make-icons.mjs, set-admin-password.ts
server/                   Hono API (see below)
src/                      React app (see below)
e2e/                      Playwright specs + helpers + setup + screenshots/ (png, ignore)
dist/, .wrangler/, node_modules/, test-results/   generated — never read
```

### `app/server/` (API; ~2k lines; details in 02-backend.md)
| File | Role |
|---|---|
| `app.ts` | Hono app, `basePath('/api')`, origin/content-type guard, error → JSON, mounts all route modules |
| `routes/public.ts` | `GET /snapshot`, `POST /corrections`, `/bookings`, `/card-views`, `GET /bookings/:id` |
| `routes/vendor.ts` | vendor login/logout/me/messages, tour-check answers, own price/hours edits, changes for review |
| `routes/admin.ts` | admin login/logout/me/overview, ask vendor, resolve correction/booking, ask the tour's stalls, save the tour, zalo/sms-sim, demo-clock, reset |
| `routes/adminEdit.ts` | create/update stall & dish (validated, optimistic concurrency), PIN generation |
| `routes/registrations.ts` | public vendor registration, admin approve/reject |
| `routes/accounts.ts` | the audit log, own password, accounts and roles (manager only) |
| `routes/hooks.ts` | real Zalo OA and SMS gateway webhooks (off until their secrets are set); linking a sender with `MA <số quán> <PIN>` |
| `routes/photos.ts` | upload (admin) + serve `/api/photos/:id` |
| `routes/translate.ts` | `GET /translate` visitor's cook note → Vietnamese (cached, rate-limited) |
| `routes/say.ts` | `GET /say` text-to-speech proxy (Google Translate TTS, cached, rate-limited) |
| `auth.ts` `password.ts` | sessions (cookie `__Host-sb_admin` / `__Host-sb_vendor`, sha256 token hash in D1), PBKDF-style hashing (WebCrypto only), lock-outs |
| `db.ts` `snapshot.ts` `seed.ts` `settings.ts` `clock.ts` `cardViews.ts` `demoStatus.ts` | row↔domain mapping (`updateOf` dates standing demo reports), snapshot builder, seeding, settings (tour, usd rate), demo clock, daily card-view counter, the 9 demo places with a standing "open" report (`DEMO_OPENED`, `standingAt`) |
| `vendorMessage.ts` `zalo.ts` | vendor message handling (shared by web, the Zalo/SMS stand-in and the real hooks), vendor changes for review, outbox |
| `dispatch.ts` `audit.ts` | sends what a request queued in the outbox through the real channels once set (middleware); the back-office audit row |
| `tourChecks.ts` `tourSeats.ts` | asking each tour stop about a group, answers, decision notices to stops and requester, vendor notices; people per date |
| `rateLimit.ts` `http.ts` `env.ts` `photoStore.ts` `testing.ts` | limits, `ApiError`/`fail`/`readBody`, `Env {DB, SEED, optional ZALO_*/SMS_* secrets}`, photo storage interface (D1 now, R2 later), test harness (`makeTestEnv`, `call`, `signInVendor/Admin`) |
| `*.test.ts` | server tests on a real local D1 (miniflare) |

### `app/src/` (client; ~12k lines incl. tests; details in 03-frontend.md)
| Dir/file | Role |
|---|---|
| `main.tsx`, `App.tsx` | bootstrap (`main.tsx` renders `DeviceFrame` instead of the app on a wide window); global effects (lang, dark, sun, text size, `--bottom-space`), onboarding redirect, FirstLoad gate, layout (phone column vs wide) |
| `routes.tsx` | route table + `bottomBarFor`, `showsOrderBar`, `isWideArea`, `normalizePath` |
| `screens/visitor/` | Welcome, ProfileStep, FirstLoad, LanguageSwitch, Home, Explore, StallPage, DishPage, SavedPage, OrderPage, VendorCardPage, DietCardPage, TourPage, TourRequestPage, SettingsPage, GuideSheet/Redirect, NotFound + sheets (AddWarning, ReplaceOrder, Report) + hooks (`useAddToOrder`, `share.ts`) |
| `screens/vendor/` | VendorPage (login + status keys 1–4 + tour questions + notices + message thread), VendorEdits (own prices/hours, confirm each dish's facts, changes for review), VendorRegister |
| `screens/admin/` | AdminShell/Guard/Login, Overview, Stalls, StallEdit, DishEdit, Corrections, Bookings, Tour (tour editor), Registrations, Zalo (Zalo + SMS), Tools + form helpers (`correctionSource` labels, `fields`, `EditParts`, `PhotoFields`, `useSave`, `useWide`, `resizePhoto`, `fieldErrors`, `pendingFirst`, `adminFormat`) |
| `domain/` | pure rules (diet, status, catalog filters, order card, booking, tour, geo, time, validate…) + `types.ts` entities |
| `state/` | zustand stores + sync (`catalog`, `sync`, `stores`, `useFilters`, `location`, `routes`, `offlineMap`, `admin`, `bookingSync`, `bookingNotices`, `outbox`, hooks `useNow/useOnline/…`) |
| `api/client.ts` | typed `fetch` wrappers for every endpoint (`api()` + named helpers) |
| `shared/api.ts` | request/response types used by BOTH client and server |
| `ui/` | StreetBite components (Photo, StallRow, DishCard/Tile, HeroDish, Sheet, FilterBar, VendorCard, StallMap, OfflineMap, SayButton, BottomNav + `NavIcons`, OrderBar…) + `format.ts`, `statusLook.ts`, `stallPins.ts`; `DeviceFrame.tsx` + `phoneModels.ts` (phone frame on wide screens); `__mocks__/StallMap.tsx` |
| `components/ui/` | shadcn base: accordion badge button checkbox dialog input label select switch table tabs textarea toggle(-group) |
| `i18n/` | `en.ts` (~460 keys, source of `TKey`), `vi.ts`, `index.ts` (`t`, `useT`, `tParts`); visitor-side only |
| `styles/theme.css` | all design tokens + Tailwind theme; `theme.test.ts` guards it |
| `demo/` | `places.ts` (27 real stalls + dishes, `DEMO`), `photos.ts` (generated photo manifest) |
| `fixtures/` | 8 fictional test stalls/dishes (`FIXTURES`), ids `s01…` |
| `map/` | PMTiles archive sources (saved-first, blob), tile-box maths, map flavor |
| `data/guide.ts` | static "at the stall / good guest" tips (bilingual) |
| `lib/utils.ts` | `cn` |
| `test-setup.ts`, `test-utils.tsx` | vitest globals; `renderApp`, `seedCatalog`, `stubFetch`, `mockApi`, `fixtureSnapshot`… |

## `docs/`
```
agent-guide/              this guide
requirements/01..05       product requirements, flows, IA/screens, data model, design system
roadmap.md  map-data.md  presentation-script.md  copy-edit-report.md
demo-data/                README.md + research-*.json, recipes.json, photos.json, befood/*.json (raw sources — bulky, only open if verifying a demo fact)
usability-test/           plan, moderator script, forms, vendor keyword card, report template, CSV templates
superpowers/specs|plans   dated design specs & implementation plans
```
