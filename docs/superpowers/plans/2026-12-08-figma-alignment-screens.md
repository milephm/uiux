# Figma Alignment, Stage 2 (Screens) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the ten app screens to the Figma design "StreetBite – Thiết kế mới" (Page 1), using the data, endpoints and local state built in stage 1.

**Architecture:** One task per screen. Each task reads its Figma frame, writes tests that assert the frame's structure and static copy (taken verbatim from the lists below), reworks the existing screen and its UI components in `app/src/ui/`, then compares a rendered screenshot with the frame. Screens keep their routes except where a task says otherwise. Data-driven text (names, prices, times, owner names, fits) is produced from data in the shape of the Figma example.

**Tech Stack:** React 19, React Router, Tailwind (project tokens, no hard-coded colours), Zustand, Vitest + Testing Library, Playwright (axe) for e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-figma-alignment-design.md`; stage 1 plan `docs/superpowers/plans/2026-12-08-figma-alignment-data.md` (done). Figma file key `1sbylLiXkHcW1pX3c6j3tW`; frames (section node → screen): `1:8` Welcome, `1:62` Profile, `1:171` Home, `1:348` Stall, `1:501` Dish, `1:578` Order, `1:684` Order card, `1:737` Tour, `1:863` Vendor, `1:921` Admin.

## Global Constraints

- Branch `figma-alignment`. Run commands from `app/`. Checks: `npm test`, `npm run typecheck`, `npx tsc --noEmit -p tsconfig.server.json`, `npm run lint`, `npm run build`.
- **Fidelity rule:** layout, hierarchy, components and static copy follow Figma exactly. Visitor frames are 390 px wide, the admin frame 1280 px. Where Figma's example copy would be less accurate or less safe than what the app has, keep the app's copy and ledger a ruling: the allergy sentences ("CHÁU BỊ DỊ ỨNG … (ĐẬU PHỘNG)", "Xin đừng cho … vào món của cháu") and the card greeting that names the vendor's own address term ("Cô ơi, cho cháu:", not Figma's placeholder "Chào cô/chú").
- Both languages. English strings are Figma's. Vietnamese for visitor strings the frame gives only in English is the implementer's call (short, natural; no jargon). Vietnamese strings on the order card, vendor and admin frames are Figma's, verbatim. Add every new key to `src/i18n/en.ts` and `vi.ts` (a parity test exists).
- Use the project's design tokens and existing components (`src/ui/`: `ScreenHeader`, `Button`, `Chip`, `Photo`, `BusyChart`, `FactGrid`, `Stepper`, `VendorCard`, `OrderBar`, `BottomNav`, `SayButton`, `FitBadge`, `StatusLine`, `NotOpenBanner`, …); extend them rather than rewriting. No new dependencies.
- Dark mode, sun mode, the three text sizes and Vietnamese must keep working; every control keeps a 44 px target. The e2e specs `redesign.spec.ts` (axe in every mode, "Larger" text, fair order, no ranking) and `scenarios.spec.ts` stay green.
- Stage 1 symbols to use, not to rebuild: `busyChart`, `quietestHour`, `typicalPrice`, `toUsd`, `dishFacts`, `AREA_LABEL`, `areaNear`, `DEFAULT_USD_RATE` (`src/domain/stallFacts.ts`); `useTour`, `useUsdRate` (`src/state/catalog.ts`); `TourConfig`, `tourDates` (`src/domain/tour.ts`); `useOrder` with `notes`, `tip`, `toggleNote`, `setTip`, `TIP_CHOICES` (`src/state/stores.ts`); `buildOrderCard(..., notes)` with `noteLine`; `sendCardView`, `askVendor`, `AdminOverview.dashboard` (`src/api/client.ts`, `src/shared/api.ts`).
- Old tests and e2e specs that encode old copy or old routes are updated in the task that changes the screen. A test is never deleted to make a suite pass: its assertion is replaced by the new behaviour.
- **Ask before overwriting uncommitted work:** `app/src/screens/vendor/VendorPage.tsx` has an uncommitted edit by the product owner (it removes the hint line under each quick key, which Figma shows). Task 8 stops and asks before touching that file.
- Commit after each task with the `git-commit` skill; stage only the task's files; never `git add -A`; leave `StreetBite-tat-ca-man.html` out.

## Review Focus

- A visitor with no profile sees Home, Stall, Dish and Order with no diet badge, no fit lines and no crash. Task 2, 3, 4, 5.
- A stall with no `busyProfile` and no `busyHours` shows no chart and no empty frame. Task 3.
- A dish with no `facts` and a long description renders the four tiles from the fallbacks and truncates the subtitle. Task 4.
- An empty order page is reachable and "Show card to the vendor" is disabled; the card-view ping failing (offline, 429) never blocks opening the card. Task 5, 6.
- A tour with `stops: []` (fixtures, un-reset database) renders without a route list, and a request is still possible. Task 7.
- At the "Larger" text size nothing is clipped or scrolls sideways on any rebuilt screen. Every task, checked in Task 10.

## How every screen task is checked (the "visual check" step)

1. `npm run build`. Apply migrations to a fresh local database: `node node_modules/wrangler/bin/wrangler.js d1 migrations apply streetbite-preview --local --persist-to .wrangler/cmp2`. In `D:\hmp\hust\20261\ui ux\.claude\launch.json` the preview entry `streetbite-compare` runs `serve.mjs`; change its `--persist-to` argument in `serve.mjs` to `.wrangler/cmp2` once, then `preview_start` it (port 4180). The first request seeds the 27 demo places.
2. Set the browser pane to 390 × 844, colour scheme light (admin: 1280 × 800). Put the app in the state of the Figma frame (for example profile Vegetarian + avoid fish and fish sauce + peanut allergy; two dishes from Bún Chả Đắc Kim `d04` in the order).
3. Take a screenshot, read the Figma frame with `get_screenshot` (file key and node above), and list every visible difference in structure, copy, order, colour role and spacing rhythm. Fix each, or ledger it as a ruling when the difference is data (for example a different dish name).
4. Figma tool order: `create_session` once for this plan, then for each frame `get_design_context` with `skillNames: "figma-design-to-code"` (it also returns a screenshot). The returned code is a reference, never pasted: translate it to the project's components and tokens.

---

### Task 1: Welcome and Profile become two screens

**Files:**
- Modify: `app/src/screens/visitor/Welcome.tsx` (split), `app/src/routes.tsx`, `app/src/i18n/en.ts`, `app/src/i18n/vi.ts`
- Create: `app/src/screens/visitor/ProfileStep.tsx`
- Test: `app/src/screens/visitor/Welcome.test.tsx` (rewrite for the split), `app/e2e/scenarios.spec.ts` (selectors that use the old single screen)

**Interfaces:**
- Produces: route `/welcome` (intro) and `/welcome/profile` (profile step); `ProfileStep` default export. The `onboarded` setting is set by either "Skip for now" or "Save and find food". Settings keeps using the shared profile form pieces.

Figma copy. **Welcome (1:8):** `StreetBite`, language switch `EN` / `VI`, floating tags `Bún chả` and `from 40k` (the lowest price of the hero dish), `Hà Nội · 27 family stalls` (count of listed stalls), `Eat street food like you live here.`, `Know what is in every bowl, what it costs, and how to order without a shared language.`, link `Skip for now`, red button `Let's eat` with a circled arrow. **Profile (1:62):** back button, `One step · 30 seconds`, `What do you not eat?`, `We label every dish for you, and write it on your order card in Vietnamese.`, group `I eat` with three tiles with photos `Vegetarian`, `Vegan`, `Everything` (Everything = no preset), group `I avoid` with chips `meat, pork, fish, shellfish, bone broth, fish sauce, egg, milk` (checked ones show `✓`), group `Allergies` with chips `peanuts, tree nuts, shellfish, egg, gluten, soy, milk, sesame`, panel `Your order card will say` showing a live preview (red banner `CHÁU BỊ DỊ ỨNG LẠC` over `Một chút cũng nguy hiểm.`, then the diet line `Em không ăn: …` built by `dietLine`), small print `With a severe allergy, always confirm with the vendor. Saved only on this phone.`, red button `Save and find food`.

- [ ] **Step 1: Figma context** for `1:8` and `1:62` as described above.
- [ ] **Step 2: Write the failing tests** in `Welcome.test.tsx`: `/welcome` shows the headline, the subline, `Let's eat` and `Skip for now` and no profile chips; `Let's eat` goes to `/welcome/profile`; `Skip for now` sets `onboarded` and goes to Home; `/welcome/profile` shows `What do you not eat?`, the three "I eat" tiles, the avoid chips and the allergy chips; choosing `Vegetarian` ticks meat, fish, shellfish, bone broth and fish sauce; ticking `peanuts` adds the red `CHÁU BỊ DỊ ỨNG LẠC` preview with `Một chút cũng nguy hiểm.`; the preview line lists the avoided items in Vietnamese; `Save and find food` stores the profile, sets `onboarded` and goes to Home; the language switch changes the headline to Vietnamese; the welcome count line says `27` for the demo catalog and `8` for the fixtures.
- [ ] **Step 3: Run** `npx vitest run src/screens/visitor/Welcome.test.tsx` — expected FAIL.
- [ ] **Step 4: Implement** `Welcome.tsx` as the intro (hero image from the catalog's hero dish, with the two tags) and `ProfileStep.tsx` from the existing profile pieces; add the route; keep `/settings` working. First-run redirect logic (not onboarded → `/welcome`) stays.
- [ ] **Step 5: Run** the task's tests, then `npm test`, typecheck, lint. Update `scenarios.spec.ts` selectors for the split.
- [ ] **Step 6: Visual check** for both frames (see section above).
- [ ] **Step 7: Commit** — `feat: split the welcome screen and the safety profile`.

### Task 2: Home

**Files:** Modify `app/src/screens/visitor/Home.tsx`, `app/src/ui/StallRow.tsx`, `app/src/ui/FilterBar.tsx` (chips), `app/src/domain/catalog.ts` (kind order), `app/src/i18n/en.ts`, `vi.ts`. Test: `Home.test.tsx`, `Filters.test.tsx`, `ui.test.tsx`.

**Interfaces:** Consumes `areaNear`, `AREA_LABEL`, `typicalPrice`-free row data (price range per stall), `useOrder`, `OrderBar`. Produces: `FOOD_KINDS` order `noodles, banh_mi, rolls, porridge, drinks_sweets, rice, snacks`; labels `home.kind.rolls` = `Rolls`, `home.kind.snacks` = `Snacks`.

Figma copy (1:171): location line `Old Quarter, Hà Nội` (area of the nearest stall when the visitor's location is known, else `Hà Nội`); headline `Breakfast time. What's cooking?` with the period word following the hour (Breakfast, Lunch, Dinner) for every period; top-right diet badge showing the chosen preset (`Vegetarian`) or `Set my diet`; search field `Phở, bánh mì, a stall…`; filter button with the number of active filters; chips `Open now ×` and `Fits my diet ×` for active filters; round kinds `Noodle soup`, `Bánh mì`, `Rolls`, `Porridge`, `Sweets`; hero `GOOD RIGHT NOW` / dish name / `stall · 35–45k` / `✓ Fits you`; section `Open now · 9` with `Fair order, changes daily`; rows: round photo, stall name, `stall.kind` as subtitle, status line (`● Open · updated 07:40` or `○ Usually open · not confirmed today`), price range on the right (`40–70k`), no address line; floating `View order · 2 dishes` with the total (`75k`) in a white pill; bottom bar `Home Explore Order Tour Saved`.

- [ ] **Step 1: Figma context** for `1:171`.
- [ ] **Step 2: Failing tests:** the headline for 07:00, 12:00 and 19:00 Vietnam time reads `Breakfast time. What's cooking?`, `Lunch time. What's cooking?`, `Dinner time. What's cooking?`; the location line shows `Old Quarter, Hà Nội` with a position near stall d01 and `Hà Nội` without one; the round kinds appear in the order above; `Open now ×` and `Fits my diet ×` chips appear when those filters are on and remove their filter when tapped; a row shows the price range on the right and no street address; with a Vegetarian profile the badge reads `Vegetarian`; with none it reads `Set my diet`; the order bar reads `View order · 2 dishes` and `75k` for two dishes of 45k and 30k.
- [ ] **Step 3: Run** — expected FAIL. **Step 4: Implement.** The "27 stalls · saved offline" line shows only when the catalog is stale or the device is offline; the settings gear stays. **Step 5: Run** tests, `npm test`, typecheck, lint. **Step 6: Visual check.** **Step 7: Commit** — `feat: rework Home to the new design`.

### Task 3: Stall page

**Files:** Modify `app/src/screens/visitor/StallPage.tsx`, `app/src/ui/BusyChart.tsx`, `app/src/ui/MenuRow.tsx`, `app/src/ui/StatusLine.tsx` / `NotOpenBanner.tsx` as needed, i18n. Test: `StallBanner.test.tsx`, `StallDish.test.tsx`, `ui.test.tsx`.

**Interfaces:** Consumes `busyChart(stall)`, `quietestHour(chart, hour)`, `typicalPrice(dishes)`, `walkMinutes`/`distanceM`, `dietFit`, `latestUpdate`. Produces `BusyChart` taking `{ chart, quietest: number | null }`.

Figma copy (1:348): hero with back and bookmark buttons, dark pill `Since 1965` (only when `foundedYear` exists), white pill `Cash · ~45k` (`Cash · ` only when `cashOnly`; `~45k` is `typicalPrice`); title `Bún Chả Đắc Kim`; subtitle `1 Hàng Mành · 4 min walk · grilled pork over charcoal` (address, minutes only when the visitor's position is known, then `kind`); green status card `Open now · until 14:00`, `Owner confirmed at 07:40 today`, link `Wrong?` (opens the existing report sheet); `Busy hours today` with `Quietest 10:00` and bars for hours 7 to 15 (levels 1 to 3: grey, yellow, red; hidden when the stall has no busy data); `Menu` with `Prices checked 02 Dec`; rows `name`, `description · 50k`, fit line (`✕ Not for you · pork`, `✓ Fits you`, `? Ask first · fish sauce`), round `+` button; closing note `Ask before filming. The owner is happy with photos of the food, not of their face.` (when `allowOwnerPhotos` is false; the owner's name is used when `ownerName` is set). The existing "Good to know" text, the map and "Directions" stay, below the note, without the tab bar.

- [ ] **Step 1: Figma context** `1:348`. **Step 2: Failing tests:** pills (`Since 1965` appears for a stall with `foundedYear: 1965` and not otherwise; `Cash · ~40k` for a cash-only stall with dishes at 50, 45, 20 and 30, since `typicalPrice` of those is 40, and `~40k` without `Cash · ` for a stall that takes cards); title and subtitle; status card text and `Wrong?` opening the report sheet; the chart renders 9 bars for 7–15 with a `Quietest` caption when the stall has a profile and nothing when it has none; menu header with `Prices checked` and the newest price date; each row's fit line for a vegetarian profile (`Not for you · pork`, `Fits you`, `Ask first · fish sauce`); `+` adds the dish; the filming note; no `Menu / Good to know / Map` tab bar; Directions and the map are still reachable.
- [ ] **Step 3: Run** (FAIL). **Step 4: Implement.** **Step 5: Run** tests, suite, typecheck, lint. **Step 6: Visual check.** **Step 7: Commit** — `feat: rework the stall page to the new design`.

### Task 4: Dish page

**Files:** Modify `app/src/screens/visitor/DishPage.tsx`, `app/src/ui/FactGrid.tsx`, `app/src/ui/SayButton.tsx` (placement), `app/src/ui/Stepper.tsx` if needed, i18n. Test: `StallDish.test.tsx`, `ui.test.tsx`.

**Interfaces:** Consumes `dishFacts(dish)`, `toUsd`, `useUsdRate`, `dietFit`, `useOrder().add`.

Figma copy (1:501): back button; dark pill `Hear the name` with a speaker icon (plays `/api/say` for `sayIt`); round photo on yellow; title `Bún chả chay`; subtitle `“boon chah chai” · grilled tofu with rice noodles` (`sayIt` in quotes, then the first clause of the English description); green fit card `✓ Fits you` with the sentence `No meat, no fish sauce (the dip is soy), no peanut. Confirmed by the owner, 02 Dec.`; tiles `FISH SAUCE`, `BROTH`, `SPICE` (`Mild · chili on side`: level word plus the note), `CONTAINS` (`Soy, wheat`); price `40–45k`; `About $1.70 · price checked 02 Dec`; stepper `− 1 +`; red button `Add to order · 45k` with an arrow.

- [ ] **Step 1: Figma context** `1:501`. **Step 2: Failing tests:** the pill, title and subtitle; the four tiles for a dish with `facts` and for one with only fallbacks; `About $` line equals `toUsd(price, rate)` with the snapshot's rate; the stepper changes the quantity and the button text (`Add to order · 90k` at 2); adding goes to the order; for a dish not for the visitor the card says why and the button is replaced by the existing "Find another dish" path; a very long description is truncated in the subtitle.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check, commit — `feat: rework the dish page to the new design`.

### Task 5: Order page

**Files:** Modify `app/src/screens/visitor/OrderPage.tsx`, `app/src/ui/Stepper.tsx`, i18n. Test: `Order.test.tsx`; `app/e2e/scenarios.spec.ts` if it clicks old labels.

**Interfaces:** Consumes `useOrder` (`notes`, `toggleNote`, `tip`, `setTip`, `TIP_CHOICES`, `setQty`), `orderTotal`, `toUsd`, `useUsdRate`, `sendCardView`. Produces: the "Show card to the vendor" button calls `sendCardView(stallId)` without awaiting it (errors ignored) and navigates to `/order/card`.

Figma copy (1:578): back button, title `Your order`, subtitle `Bún Chả Đắc Kim · pay cash at the stall`; three step pills `1 Pick` (active), `2 Show card`, `3 Pay cash`; lines with round photo, name, short description, fit line, price (`45k`) and a quantity chip `× 1` (tap opens the stepper); `Note for the cook` chips `Less spicy`, `No herbs`, `Take away` (toggle); summary card `2 dishes 75k`, `Tip (optional) 0k` (tap cycles `TIP_CHOICES`), `Total, cash 75k ≈ $2.90`; yellow note `NO APP AT THE STALL` / `Show your phone. The card is in big Vietnamese, with your peanut allergy at the top.` (the allergy part only when the profile has allergies); red button `Show card to the vendor` with an arrow.

- [ ] **Step 1: Figma context** `1:578`. **Step 2: Failing tests:** header and step pills; one line per dish with fit lines; `× 2` after setting the quantity and the total updating; each note chip toggles and persists in the store; tip cycles 0k → 5k → 10k → 20k → 0k and is added to the total; total line shows `≈ $` from the rate; the yellow note mentions the allergy only with an allergy in the profile; the button calls the card-view endpoint once and navigates even when that call rejects; the empty order shows an empty state and a disabled button.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check, commit — `feat: rework the order page to the new design`.

### Task 6: Order card (what the vendor reads)

**Files:** Modify `app/src/screens/visitor/VendorCardPage.tsx`, `app/src/ui/VendorCard.tsx`, i18n. Test: `Order.test.tsx` (card section) and a new `app/src/screens/visitor/VendorCard.test.tsx`; `app/e2e/scenarios.spec.ts` card steps.

**Interfaces:** Consumes `buildOrderCard(stall, lines, dishes, profile, notes)` including `noteLine`. Local state only: the vendor's answer `'yes' | 'sold_out' | null` and a `flipped` boolean; nothing is sent.

Figma copy (1:684): dark top bar with `‹ Done`, centre `Turn phone to vendor`, pill `Flip ↻`; red banner with a `!` icon showing the allergy warning (the app's existing wording, one banner per allergen); `Cô ơi, cho cháu:` (the app's greeting for this vendor); items in very large type (`1 bún chả chay`, `1 cà phê trứng`); rule; diet block (`Cháu ăn chay` heading when the preset is vegetarian, then the `dietLine` and the `noteLine`, for example `Không thịt, không nước mắm. Ít cay ạ.`); question `Cô có làm được không ạ?` (address term of the vendor); two large buttons `✓ Có` (green) and `✕ Hết món` (outlined); grey line `For you: their answer will show here in English.` After an answer the line becomes `They can make it.` or `They are out of that dish.`; `Flip` rotates the whole card 180° for the vendor facing the other way; `Done` returns to the order.

- [ ] **Step 1: Figma context** `1:684`. **Step 2: Failing tests:** the top bar texts; a banner per allergen with the existing sentences; items in large type; the note line appears with notes and not without; the question uses the vendor's address term; `✓ Có` shows `They can make it.`; `✕ Hết món` shows `They are out of that dish.`; tapping the other button changes the answer; `Flip` toggles a rotated state (class or `data-flipped`) and back; `Done` navigates to `/order`; nothing is posted when answering.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check, commit — `feat: rework the order card to the new design`.

### Task 7: Tour page

**Files:** Modify `app/src/screens/visitor/TourPage.tsx` (rewrite), `app/src/screens/visitor/TourRequestPage.tsx` (copy), `app/src/state/useTourDraft.ts`, `app/src/api/client.ts` if the draft type changes, i18n. Test: `Tour.test.tsx` (rewrite); `app/e2e/mvp.spec.ts` and `scenarios.spec.ts` tour steps.

**Interfaces:** Consumes `useTour()`, `tourDates(tour, now)`, stalls (for stops), `sendBooking`. A request sends `slot = tour.startTime`, `date` = the chosen chip, `groupSize`, the contact fields and a `dietNote` made from the profile (`dietLine` text or empty). The old slot picker is removed from this screen.

Figma copy (1:737): red hero with back button, `WALKING TOUR · WITH A LOCAL`, `Eat the Old Quarter at dawn` (`tour.title`), `Led by Ms. Hoa from the ward food association` (`tour.guide`), round photos of three stops; white stats card `3 hours · 06:30 start`, `5 stalls · all family-run` (stop count), `2–8 · people`; `The route` with numbered stops (round photo, stall name, the stop's note); `Request a date` with four chips (weekday and day number, from `tourDates`, first selected); `People` with `− 2 +` inside `minGroup`–`maxGroup`; below it the contact name and email-or-phone fields (the app's addition, needed for a reply); small print `No payment now. Ms. Hoa replies by email within a day. Your diet profile goes with the request.`; dark button `Send request · 900k` (`tour.price`).

- [ ] **Step 1: Figma context** `1:737`. **Step 2: Failing tests:** hero texts from the default tour; stats card values from the tour; the route lists the stops in order with their notes and renders nothing for `stops: []`; four date chips equal `tourDates(...)` and the first is selected; people stepper stops at `minGroup` and `maxGroup`; sending posts `{ date, slot: '06:30', groupSize, contactName, contact, dietNote }` and goes to the request page; missing contact shows the existing field errors; the draft survives leaving and returning; the button text shows the tour price.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check, commit — `feat: rework the tour page to the new design`.

### Task 8: Vendor page

**Files:** Modify `app/src/screens/vendor/VendorPage.tsx`, `app/src/ui/…` as needed. Test: `VendorPage.test.tsx`; `app/e2e/mvp.spec.ts` vendor steps.

**Interfaces:** Consumes `vendorMe`, `vendorSend`, `Stall.ownerTerm`, `Stall.ownerName`, `displayStatus` / `latest`.

- [ ] **Step 0 (stop):** run `git diff app/src/screens/vendor/VendorPage.tsx`. It holds the product owner's uncommitted edit that removes the hint lines Figma shows. Ask the product owner whether to discard that edit in favour of Figma before changing the file; do not continue the task until answered. If they say keep it, ledger the three differences from Figma as a ruling.

Figma copy (1:863): yellow header with round photo, `Chào cô Kim` (address term, plus `ownerName` when set; `Chào cô` when not), `Hôm nay quán thế nào?`, white pill `● Khách đang thấy: Đang mở · cập nhật 07:40` (the stall's current visible status and time); `Bấm một nút. Xong.`; three large key cards: green `1 Mở bán` / `Quán đang bán bình thường`, red `2 Hết hàng` / `Đóng sớm hôm nay`, dark `3 Nghỉ hôm nay` / `Không mở cả ngày`; grey card `✎ Sửa giá, món` / `Hội phường sẽ duyệt giúp cô` that opens the existing free-text message box.

- [ ] **Step 1: Figma context** `1:863`. **Step 2: Failing tests:** greeting with and without `ownerName`; the status pill for open, sold out, closed and none yet; the three keys with their captions send `1`, `2`, `3`; after sending the pill updates; the edit card reveals the message box and sending a message works; sign-in and PIN lock states are unchanged.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check, commit — `feat: rework the vendor page to the new design`.

### Task 9: Admin overview and navigation

**Files:** Create `app/src/screens/admin/AdminOverview.tsx`. Modify `app/src/screens/admin/AdminShell.tsx`, `app/src/routes.tsx`, `app/src/screens/admin/AdminStalls.tsx` (moves to `/admin/stalls`), `app/src/screens/admin/AdminTools.tsx` (links), `app/src/state/admin.ts` if needed. Test: new `AdminOverview.test.tsx`; update `AdminStalls.test.tsx`, `AdminTools.test.tsx`; `app/e2e/mvp.spec.ts`, `redesign.spec.ts`, `scenarios.spec.ts` for every `/admin` link or label that moves.

**Interfaces:** Consumes `AdminOverview.dashboard` (`confirmedOpen`, `unconfirmed`, `closed`, `cardViews`, `freshness`), `askVendor`, `setCorrectionStatus`, corrections and bookings from the overview. Produces routes `/admin` (overview) and `/admin/stalls` (the stall list).

Figma copy (1:921, 1280 wide, Vietnamese): dark sidebar with logo `S`, `StreetBite`, `Hội ẩm thực phường`, items `Tổng quan` (active), `Quán` + badge (stall count), `Góp ý` + badge (pending corrections), `Tour` + badge (pending requests), `Cài đặt`; header `Chủ nhật, 6/12 · 08:10` (date and time of the service clock) over `Sáng nay, 27 quán` and a red `+ Thêm quán`; four cards: green `Đã xác nhận mở` / number / `trong 3 giờ qua`, white `Chưa xác nhận` / number / `khách thấy “thường mở”`, white `Nghỉ / hết hàng` / number / `hôm nay`, dark `Lượt xem thẻ gọi món` / total / `tuần này`; table `Độ mới thông tin` with `Cũ nhất lên đầu` and columns `Quán`, `Trạng thái khách thấy` (`○ Thường mở · chưa xác nhận`, `● Đang mở`, …), `Cập nhật` (`3 ngày`, `26 giờ`, `30 phút`, `1 giờ 15`), action `Gọi hỏi` for unconfirmed stalls and `Xem` for the others, five rows; card `Góp ý chờ duyệt · 3` with up to three items (`stall: text`, `Chủ quán gửi · 07:42` or `Du khách báo · hôm qua`) and buttons `Duyệt` (opens the editor with the correction, the app's "edit and approve") and `Bỏ qua` (rejects); yellow card `Yêu cầu tour · 2 mới` listing `CN 14/12 · 2 khách · ăn chay, dị ứng lạc`. The narrow layout keeps the current phone pattern with the same cards stacked. "Đăng ký quán" and "Zalo (giả lập)" move to links on the `Cài đặt` (`/admin/tools`) page.

- [ ] **Step 1: Figma context** `1:921`. **Step 2: Failing tests:** the sidebar items with badges; the header shows the service-clock date and `Sáng nay, N quán`; the four cards show the dashboard numbers; the freshness table lists stalls oldest first with relative ages (`30 phút`, `1 giờ 15`, `26 giờ`, `3 ngày`) and `Gọi hỏi` only on unconfirmed ones; `Gọi hỏi` calls `askVendor` and shows a confirmation; `Duyệt` opens the editor with the correction, `Bỏ qua` rejects it; the tour card lists pending requests; an empty overview (no stalls, no corrections, no requests) renders the cards with zero and no empty tables; `/admin/stalls` shows the old list; `/admin` links elsewhere in the back office still resolve; `Cài đặt` links to the registrations and the Zalo stand-in.
- [ ] **Step 3–7:** run (FAIL), implement, checks, visual check at 1280 × 800 and at 390 × 844 (no sideways scroll), commit — `feat: add the admin overview and its navigation`.

### Task 10: Whole-app check and documentation

**Files:** Modify `docs/requirements/03-information-architecture-and-screens.md` (routes and screens), `README.md` and `README.vi.md` (screens and routes lines), `docs/roadmap.md` (a short status entry), e2e specs as needed.

- [ ] **Step 1:** `npm test`, typecheck (app and server), lint, `npm run build` — expected all pass.
- [ ] **Step 2:** `npm run e2e` (it builds, then runs Playwright against `wrangler pages dev` with fixtures). If browsers or the server cannot start in this environment, record the exact error in the ledger and in the hand-over instead of skipping silently. Fix every failure by updating the spec to the new behaviour or the screen to the old guarantee (axe violations, "Larger" text clipping, fair order, no ranking); never by weakening an assertion.
- [ ] **Step 3:** with the preview from the visual-check section, walk the main path once at 390 × 844 in light, dark, sun and Vietnamese: Welcome → Profile → Home → Stall → Dish → Order → Card → Tour → Vendor → Admin; list any screen that still differs from Figma and why.
- [ ] **Step 4:** update the three documents; **commit** — `docs: describe the new screens and routes`.
