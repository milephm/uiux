# 03 — Frontend (`app/src/`)

## Bootstrap & layout
- `main.tsx` imports `styles/theme.css`, calls `startSync()` (`state/sync.ts`), mounts `<StrictMode><BrowserRouter><App/>`. The service worker is registered by vite-plugin-pwa (`registerType: 'autoUpdate'`, generates `registerSW.js`), not by app code; `lib/reloadOnUpdate.ts` (called first in `main.tsx`) reloads the page once when a newer worker takes over, so returning visitors don't see the cached build.
- **Phone frame**: on a window ≥ 700 px wide (not `/admin`, not `?frame=off`, not already in an iframe) `main.tsx` renders `ui/DeviceFrame.tsx` instead of the app: a bezel + status bar around an `<iframe>` of the same URL, with a phone model picker and Fit/100/75/50% zoom (saved in `streetbite.v1.frame`). The inner app reports its path and colours via `postMessage` (`reportToFrame` in `ui/phoneModels.ts`, called from `App.tsx`); the frame mirrors the path into the address bar. Models, scale and `shouldFrame` live in `ui/phoneModels.ts` (named so it doesn't clash with `DeviceFrame.tsx` on case-insensitive disks).
- `App.tsx`: applies `lang`, `.dark`, `data-sun`, `data-text` (115%/130%) and `meta theme-color` to `<html>`; sets CSS var `--bottom-space`; redirects `/`→`/welcome` until `onboarded`; shows `FirstLoad` until the first snapshot (except `/vendor*`, `/admin*`); phone column `max-w-[30rem]` vs full width (`isWideArea`); renders `OrderBar`, `BottomNav`, `GuideSheet`, and on visitor paths `BookingNotice` (a one-time notice when the association decided one of this phone's tour requests).

## Routes (`routes.tsx`; paths follow doc 03 §1)
| Path | Screen (`screens/…`) | Notes |
|---|---|---|
| `/welcome`, `/welcome/profile` | visitor `Welcome`, `ProfileStep` | onboarding + Safety Profile |
| `/` | `Home` | place + meal greeting, profile chip, search + `FilterBar`, kind circles, `HeroDish`, stall groups, "More to try" tiles, quiet rows (guide, tour); settings is a round button in the header; turns on Open now / Fits my diet once per session (`useFilters.applyDefaults`) |
| `/explore` | `Explore` | list/map, `FilterBar` + filter sheet |
| `/stall/:stallId`, `/dish/:dishId` | `StallPage`, `DishPage` | add-to-order via `useAddToOrder` (warning/replace sheets) |
| `/saved`, `/order`, `/order/card`, `/diet-card/:dishId` | `SavedPage`, `OrderPage`, `VendorCardPage`, `DietCardPage` | cards are large Vietnamese text, no clamping |
| `/tour`, `/tour/requests/:requestId` | `TourPage`, `TourRequestPage` | booking form + status polling |
| `/settings`, `/guide` | `SettingsPage`, `GuideRedirect` (opens `GuideSheet` on Home) | |
| `/admin/log` | `AdminLog` (A9 "Nhật ký thay đổi") | `AdminTools` holds `AdminAccounts` (own password, accounts; manager actions behind `useIsManager()`) |
| `/vendor`, `/vendor/register` | vendor `VendorPage` (+ `VendorEdits`: own prices/hours, "Khách đang thấy món có gì" with Đúng / Sai, báo Hội, changes for review), `VendorRegister` | |
| `/admin/login`; guarded: `/admin`, `/stalls`, `/corrections`, `/bookings`, `/registrations`, `/stalls/new|:id`, `/dishes/new|:id`, `/tour`, `/zalo`, `/tools` | admin `*` wrapped in `AdminGuard` | `AdminGuard` polls overview every 10 s |
| `*` | `NotFound` | |
Helpers: `TAB_PATHS = ['/','/explore','/order','/tour','/saved']`; `bottomBarFor(path, onboarded, cameFrom)`; `showsOrderBar(path)`; `isWideArea(path)`; `normalizePath`. Add a route = add to `screens` map + decide bottom bar/order bar/wide behaviour here.

## State (`state/`, zustand; persisted via `storage.ts` `readJson/writeJson`)
| Store / hook | Holds | localStorage key |
|---|---|---|
| `useSettings` (`stores.ts`) | `lang textSize sunMode onboarded appearance demoLocation` (an old saved `address` key is dropped; `demoLocation`: start "near me" and routes at `DEMO_HERE` in `state/location.ts`, default on) | `streetbite.v2.settings` |
| `useProfile` | Safety Profile (`avoid`, `allergies`, `preset`, typed others) | `streetbite.v1.profile` |
| `useSaved` | saved stall ids | `streetbite.v1.saved` |
| `useOrder` | one-stall order: `stallId, lines[], notes[], custom {text, vi?}`; `setCustomText`, `setCustomVi(forText, vi)`; `count()` | `streetbite.v1.order` |
| `useMyBookings` | ids of tour requests made on this phone | `streetbite.v2.myBookings` |
| `useBookingTold` (`bookingNotices.ts`) | requests whose decision was already shown by `BookingNotice`; `untold()` | `streetbite.v2.bookingTold` |
| `useCatalog` (`catalog.ts`) | last `Snapshot` + `lastSyncAt` + etag; selectors `useStalls/useDishes/useStall/useDish/useDishesOfStall/useLatestUpdate(s)/useTour/useTourTaken/useUsdRate`, `getStalls/getDishes` (non-hook) | `streetbite.v2.catalog` |
| `useRoutes` (`routes.ts`) | last walking route per stall (OSRM) + `fetchWalkRoute` | `streetbite.v2.routes` |
| `useOfflineMap` | save/remove the pmtiles in Cache `streetbite-map` | Cache API |
| `useFilters` (`useFilters.ts`) | filters, order (`fair`/`nearest`), location request, `defaulted`/`applyDefaults` (Home's starting filters); hooks `useFilteredDishes/Stalls`, `useOrderedStalls`, `useDistances`, `useSortedForNow`, `useListedStalls/Dishes`, `useActiveFilters` | memory |
| `useAdmin` (`admin.ts`) | admin session/overview, `useAdminNow` | memory |
| `useBookingCache`/`useBookingSync` | polled status of my bookings | memory |
| `useOutbox` (`outbox.ts`) | reports (`correction`) and tour requests (`booking`) saved while offline, at most 10 (`domain/outbox.ts`); `flushOutbox()` sends them oldest first, `startOutbox()` (from `main.tsx`) on start, on `online` and every 30 s while visible; a refused one keeps a `stopped` reason (`full`/`tooMany`/`refused`) until the visitor removes it (`OutboxRow`, shown on V8 and in V12 "Waiting to send") | `streetbite.v1.outbox` |
| `useTourDraft`, `useGuideSheet`, `useNow`, `useOnline`, `useOfflineReady`, `useAppearance` | small UI/time/network hooks | memory |
| `location.ts` | `DEMO_HERE`, `usesDemoLocation()`, `currentPosition()` (demo point or the browser's position); `useFilters.locate`/`forgetLocation` use it | — |
| `reset.ts: resetAllStores()` | clears everything (Settings "reset") | |
`sync.ts`: `syncOnce()` (conditional GET with ETag) and `startSync()` (open + every 10 s + on focus). Staleness (`isStale`) drives `StaleLine` ("Offline · showing what we knew at …"). `useNow()` = device time, or the server's demo clock offset when set.

## Domain (`domain/`, pure, unit-tested next to each file; shared with server)
| File | Key exports / what it decides |
|---|---|
| `types.ts` | `Stall`, `Dish`, `Profile`, `Substance` (13), `StatusUpdate`, `OrderLine`, `Correction`, `BookingRequest`, `Dataset`, `Photo`, `Bilingual`, `Lang`, `OwnerTerm`, `FoodKind`, `Area`, `BusyLevel` |
| `diet.ts` | `dietFit(dish, profile)` → `{fit: fits|ask_first|not_for_you, reason: contains|removable|may_contain|unconfirmed}`; `isConfirmed`, `isSoldToday` (lunar-day availability), `avoided`, `others` |
| `status.ts` | `parseStatusMessage` (vendor text → open/few_left/sold_out/closed, tour_answer yes/no, correction, unknown), `replyFor`, `displayStatus(stall, update, now)` → state, `statusLine`, `shortStatusLine`, `patternSentence`, `latestUpdate` |
| `catalog.ts` | search (`searchDishes`, diacritic-folded), `rotateStalls` (daily fair order), `Filters`/`NO_FILTERS`, `filterDishes/Stalls`, `orderStalls`, `sortForNow`, `splitByOpen`, price caps `[30,50,100]`k, distances `[500,1000]`m, photo pickers `stallPhoto/platePhoto/heroDish` |
| `orderCard.ts` | `buildOrderCard(stall, lines, dishes, profile, notes, custom?)` (Vietnamese card: greeting, items, allergy panels, `dietHeading` "Cháu ăn chay", diet line, note line, `customLine` for the typed note, question, English mirror), `addressTerms` (the stall's own term, `selfTerm` cháu/em), `buildDietQuestions`, `allergyWarnings`, `dietLine`, `orderTotal`, `ORDER_NOTES`/`NOTE_TEXT` (11 ready-made notes, translated in advance so they work offline; `OPPOSITE_NOTE`: "no herbs" and "extra herbs" clear each other), `CUSTOM_NOTE_MAX`, `customNoteLine` |
| `orderWarnings.ts` | warnings before adding a dish (doesn't fit / not sold today / few left / stall sold out or closed) |
| `vendorEdit.ts` | what a vendor may change alone: `vendorPriceEdit`, `vendorHoursEdit`, `parsePriceInput`/`priceInputText`, change texts for the log; `guessDish`, `guessCategory` for free-text changes |
| `booking.ts`, `tour.ts` | `calendarDay`, `validContact`; `TourConfig`/`DEFAULT_TOUR` (08:30, 1–8 people, 8 places a day, 900k per person), `tourDates`, `seatsPerDay`, `seatsLeft`, `tourTotal`, `validateTourBooking` (incl. `err.full`) |
| `validate.ts` | `validateStall`, `validateDish` → `Validated<T>` with per-field `errors` (used by admin forms AND server) |
| `dashboard.ts`, `stallFacts.ts`, `notOpenBanner.ts`, `foodKinds.ts`, `substances.ts` | admin dashboard maths; busy chart/typical price/USD/area; banner for not-open stalls; kind→art/labels; substance labels/presets |
| `geo.ts`, `time.ts`, `lunar.ts`, `text.ts` | distance/walk minutes; **Asia/Ho_Chi_Minh** date/time helpers (`vnDate`, `vnTime`, `vnMinutes`); lunar 1st/15th (`isChayDay`; `lunar.ts` holds a table of mùng 1 dates for Nov 2025–Dec 2029 and uses the browser's Chinese calendar only outside it — add the next years before 2029 ends); `normalise` (fold diacritics), `unaccent` (drop marks, keep case: SMS replies) |

## UI kit
- `components/ui/*` — shadcn primitives (don't hand-edit unless restyling globally; `cn` from `lib/utils`).
- `ui/*` — StreetBite components; reuse before creating (`BottomNav` uses its own icons from `NavIcons.tsx`, not Lucide): `Photo` (thumb/large/logo fallback → `DishArt`), `StallRow`, `StallGroups` (open vs rest), `DishCard/DishTile/HeroDish/MenuRow`, `FitBadge`, `StatusLine`, `NotOpenBanner` (also "few left"), `ConfirmBadge` (`fromRecipe` for demo places), `DemoLine`, `BookingNotice`, `FactGrid`, `BusyChart`, `FilterBar`+`Chip`, `Sheet`, `Stepper`, `RadioPill`, `Button/ButtonLink`, `ScreenHeader`, `BottomNav` (`BAR_HEIGHT` 4.375rem), `OrderBar` (`ORDER_BAR_SPACE` 4.75rem), `VendorCard`, `SayButton`, `Phrasebook` ("Useful phrases": `data/phrases.ts`, shown in `GuideSheet` and in a sheet on the card page `VendorCardPage`, next to "Listen to your order"; `OrderPage` has neither; opening it online has `lib/keepSay.ts` fetch every recording once so the service worker keeps it for offline), `StaleLine`, `StallMap` (Leaflet; lazy via `LazyStallMap`; **mocked in tests**), `MapPicker` (admin), `OfflineMap`, plus `format.ts`, `statusLook.ts`, `stallPins.ts`.

## i18n
`i18n/en.ts` defines keys (`TKey = keyof typeof en`); `vi.ts` is typed `Record<TKey,string>`, so a missing key is a **type error** (parity is enforced by `tsc`, not a test). `useT()` → `t(key, vars)` with `{name}` placeholders; `tParts` splits around a placeholder to embed an element. **Only visitor screens/`ui/` use i18n.** `screens/admin/*` and `screens/vendor/*` are Vietnamese-only and contain their Vietnamese strings inline in the TSX (no `useT`); follow that pattern there.

## Theme / design
`styles/theme.css` (`theme.test.ts` asserts ≥4.5:1 contrast for text/ground pairs in each mode): Be Vietnam Pro fonts, Tailwind 4 `@theme inline`, variables in `:root` (light), `.dark`, `[data-sun="true"]` (high-contrast outdoor), `[data-text]` scaling, `.sb-btn`, `.ink-panel`. Variants available in classes: `dark:` and `sun:`. Redesign-v2 tokens: `chili`/`chili-soft`/`chili-strong` (buttons), `nav`/`cream`/`nav-active-foreground` (red tab bar), `night`/`amber` ("View order" bar), `ink`, `pop`. `components/ui/button.tsx` variants: `primary` (chili), `dark`, `soft`, `secondary` (outline), `ok`, `danger-outline` (soft look), `ghost`, `link`; sizes L 56px / S 44px. Tokens/components spec: `docs/requirements/05-design-system.md`. PWA manifest `theme_color` `#CE221B`; the `theme-color` meta follows the page ground (`App.tsx`).

## PWA / offline (`vite.config.ts`)
Precache < 2 MB (js/css/html/woff2/png/svg + `photos/*-thumb.webp`; map chunk excluded). Runtime CacheFirst caches: map code, `/photos/*-large.webp`, `/api/say`, `/api/photos/<id>`, remote images, OSM tiles. `navigateFallback` excludes `/api/`. e2e asserts the 2 MB budget — don't import Leaflet outside `LazyStallMap`/`StallMap`.

## Demo/test data
`demo/places.ts` (`DEMO`: stalls `d01…d27`, dishes, `SIMILAR`) + `demo/photos.ts` (generated by `npm run photos:fetch`, don't hand-edit). `fixtures/` (`FIXTURES`: stalls `s01…s05, s07, s11, s15`) are what tests/e2e use; `fixtures/lookup.ts` helpers. Unit/UI tests get data via `test-utils.tsx` (`seedCatalog`, `fixtureSnapshot`).
