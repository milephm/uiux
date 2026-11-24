# StreetBite Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild StreetBite's interface on Tailwind CSS and shadcn/ui as a photo-first food-ordering app, with real photos, grouped stalls, short status lines, dark mode and a responsive back office, without changing what the product does.

**Architecture:** One theme file holds every colour, radius and type token as CSS variables for light, dark and sun mode; Tailwind utilities read them. shadcn/ui primitives live in `app/src/components/ui/`; StreetBite's own components in `app/src/ui/` are rebuilt on them and keep their names. Photos are optional fields on the stall and dish JSON documents, served as static files from `app/public/photos/`. Legacy CSS files are deleted as their last user moves over.

**Tech Stack:** React 19, Vite 8, TypeScript 7, Tailwind CSS 4 (`@tailwindcss/vite`), shadcn/ui (Radix), lucide-react, Zustand, vite-plugin-pwa (Workbox), sharp (dev only, photo script), Vitest, Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-11-24-streetbite-redesign-design.md`. Mockups: `docs/superpowers/specs/2026-11-24-streetbite-redesign-mockups/` (`02-visitor-screens.png`, `03-back-office.png`, and their `.fragment.html` sources). Read both before any task.

## Global Constraints

- Run every command from `app/`. Node 22.18 or newer.
- Work on branch `redesign`, created from `main`. Never deploy, never merge into `main`, never call the back office's reset against the deployed site: each needs the product owner's go-ahead.
- Commits: one per task at least, subject `type: summary` (short, lower case, no scope, no AI attribution lines). Stage files by name; never `git add -A` or `git add .`.
- Before installing Tailwind or shadcn/ui, read their current install docs for Vite and check them against React 19, Vite 8 and TypeScript 7. If the shadcn CLI does not fit, copy the component sources by hand.
- Text contrast at least 4.5:1 in light, dark and sun mode. Touch targets at least 44 × 44 CSS px.
- Colour never carries meaning alone: every status and fit label pairs an icon with a word.
- Font: Be Vietnam Pro from `@fontsource/be-vietnam-pro`, bundled. No font or script from a CDN.
- Sizes in `rem`. `data-text="large"` sets the root to 115%, `data-text="larger"` to 130%. `data-sun="true"` on the root is sun mode. Dark mode is the class `dark` on the root.
- Vietnamese fragments inside English screens keep `lang="vi"`.
- No ratings, stars, promotions, "popular" labels or any ranking of stalls. Stall order inside a group is always the order the caller passes in.
- A status never promises: only the strings in Task 3.
- Show only what the app knows: no distance without the visitor's location, no busy hours when `busyHours` is empty, no photo that is not that dish at that shop.
- A demo dish is never "Fits you"; the demo line stays on demo Stall and Dish pages.
- Offline use keeps working. One online session stays at or under 2 MB transferred (NFR-05).
- Every new interface string exists in `src/i18n/en.ts` and `src/i18n/vi.ts`. Back-office and vendor text is Vietnamese only, as today.
- The API, the database schema, sign-in, the Zalo stand-in and the rules in `src/domain/` do not change, except the photo field (Task 4) and the short status lines (Task 3).
- `npm test`, `npm run typecheck` and `npm run lint` pass at the end of every task. `npm run e2e` passes at the end of Tasks 1, 7, 12, 13, 15 and 16; between them, a task may leave e2e selectors of screens it did not touch untouched.

## Review Focus

1. **A phone with settings saved before this change** (no `appearance` in `streetbite.v2.settings`): language, text size, sun mode and `onboarded` are kept and appearance is `system`. A reset here sends a returning visitor back to the welcome screen. Test in Task 1.
2. **A photo that does not load** (offline and never opened, a 404, a bad address typed in the back office): the thumbnail is shown, and if that fails too the drawing; never a broken-image icon, never a collapsed box. Test in Task 5.
3. **Long names at the "larger" text size** ("Bách Phương – Bún Bò Nam Bộ" in the hero, the Stall summary and a stall row; Vietnamese tab labels): text wraps, nothing is clipped, nothing overlaps the buttons on a photo. Test in Task 16.
4. **A stall with no listed dishes, or dishes without photos**: no price range is shown, the cover falls back to the drawing, Home has no hero for it, nothing crashes. Tests in Tasks 3 and 8.
5. **A photo address typed in the back office that is not a picture address** (`http://…`, `javascript:…`, a path outside `/photos/`, 3 000 characters): refused with a message on that field; the stall or dish is not saved. Test in Task 4.

## File Structure

Created:

- `src/styles/theme.css` — Tailwind import, tokens for light / `.dark` / `[data-sun="true"]`, text-size rules, base element styles.
- `src/lib/utils.ts` — `cn()`.
- `src/components/ui/*` — shadcn/ui primitives, added as tasks need them.
- `src/state/useAppearance.ts` — resolves System / Light / Dark.
- `src/ui/Photo.tsx`, `HeroDish.tsx`, `StallSummary.tsx`, `MenuRow.tsx`, `FactGrid.tsx`, `OrderBar.tsx`, `StallGroups.tsx`, `DishTile.tsx`.
- `src/screens/admin/AdminShell.tsx`, `PhotoFields.tsx`.
- `src/demo/photos.json` — photo records for the demo places, written by the script.
- `scripts/fetch-photos.ts`, `scripts/make-fixture-photos.ts`.
- `docs/demo-data/photos.json` — the manifest of photo sources.
- `public/photos/*.webp`.

Deleted by the end: `src/styles/tokens.css`, `src/styles/base.css`, `src/ui/ui.css`, `src/ui/BottomNav.css`, `src/ui/VendorCard.css`, `src/screens/visitor/visitor.css`, `src/screens/admin/admin.css`, `src/screens/vendor/vendor.css`, `src/screens/admin/AdminNav.tsx`. `src/ui/StallMap.css` may stay.

---

### Task 1: Tailwind, shadcn/ui, the theme and Appearance

**Files:**
- Create: `src/styles/theme.css`, `src/lib/utils.ts`, `src/state/useAppearance.ts`, `src/styles/theme.test.ts`, `components.json`
- Modify: `package.json`, `vite.config.ts`, `tsconfig.app.json`, `src/main.tsx`, `src/App.tsx`, `src/state/stores.ts`, `src/state/stores.test.ts`, `index.html`

**Interfaces:**
- Produces: the alias `@/` → `src/`; `cn(...inputs): string` from `@/lib/utils`; the Tailwind colour names `background`, `foreground`, `card`, `muted`, `muted-foreground`, `border`, `primary`, `primary-foreground`, `ok`, `ok-tint`, `warn`, `warn-tint`, `danger-tint`, `band` (the pale section band), `overlay` (the dark panel behind text on photos);
  `type Appearance = 'system' | 'light' | 'dark'`; `useSettings` gains `appearance: Appearance` and `setAppearance(a: Appearance): void`; `useResolvedDark(): boolean` from `src/state/useAppearance.ts`.

- [ ] **Step 1: Create the branch and commit the spec and plan**

```bash
git checkout -b redesign
git add ../docs/superpowers/specs/2026-11-24-streetbite-redesign-design.md ../docs/superpowers/specs/2026-11-24-streetbite-redesign-mockups ../docs/superpowers/plans/2026-11-24-streetbite-redesign.md
git commit -m "docs: add redesign design and plan"
```

- [ ] **Step 2: Write the failing settings tests** in `src/state/stores.test.ts`

```ts
it('keeps settings saved before appearance existed and starts on system', () => {
  localStorage.setItem('streetbite.v2.settings',
    JSON.stringify({ lang: 'vi', textSize: 'large', sunMode: true, onboarded: true }));
  const s = readSettingsFromStorage();
  expect(s).toEqual({ lang: 'vi', textSize: 'large', sunMode: true, onboarded: true, appearance: 'system' });
});
it('falls back to the defaults when appearance is not a known value', () => {
  localStorage.setItem('streetbite.v2.settings',
    JSON.stringify({ lang: 'vi', textSize: 'large', sunMode: false, onboarded: true, appearance: 'neon' }));
  expect(readSettingsFromStorage()).toEqual(defaultSettings);
});
```

- [ ] **Step 3: Run** `npx vitest run src/state/stores.test.ts` — expected: FAIL, `readSettingsFromStorage` is not exported.

- [ ] **Step 4: Implement in `src/state/stores.ts`**: add `appearance` to `SettingsData` and `defaultSettings` (`'system'`), add `setAppearance`, and export `readSettingsFromStorage(): SettingsData`, which accepts a stored object without `appearance` and fills in `'system'`. The store's initial state uses it. The storage key stays `streetbite.v2.settings`.

- [ ] **Step 5: Run** the same test — expected: PASS.

- [ ] **Step 6: Install and configure Tailwind and shadcn/ui.** Add `tailwindcss` and `@tailwindcss/vite`; add the plugin and the `@` alias in `vite.config.ts` (the alias must also apply under Vitest); add `baseUrl`/`paths` for `@/*` in `tsconfig.app.json`; run the shadcn init for Vite so `components.json` points components at `src/components/ui` and utilities at `src/lib/utils`, with CSS variables on and `src/styles/theme.css` as the stylesheet.

- [ ] **Step 7: Write the failing contrast test** `src/styles/theme.test.ts`. It reads `src/styles/theme.css` as text, collects the custom properties of the three blocks `:root`, `.dark` and `[data-sun="true"]` (sun and dark inherit what they do not override from `:root`), and for each mode asserts a WCAG contrast ratio of at least 4.5 for these pairs:

```ts
const PAIRS = [
  ['--foreground', '--background'], ['--muted-foreground', '--background'],
  ['--foreground', '--card'], ['--muted-foreground', '--card'],
  ['--foreground', '--band'], ['--muted-foreground', '--band'],
  ['--primary-foreground', '--primary'], ['--primary', '--background'],
  ['--ok', '--background'], ['--ok', '--ok-tint'],
  ['--foreground', '--warn-tint'], ['--foreground', '--warn'],
  ['--primary', '--danger-tint'], ['--overlay-foreground', '--overlay'],
] as const;
```

Token values in the file are written as 6-digit hex so the test can parse them.

- [ ] **Step 8: Run** `npx vitest run src/styles/theme.test.ts` — expected: FAIL, file not found.

- [ ] **Step 9: Write `src/styles/theme.css`.** Import Tailwind; map the variables to Tailwind colours with `@theme inline`; define the three blocks. Light starts from the mockup values: background `#FFFFFF`, foreground `#1C1C1A`, muted-foreground `#73726C`, band `#F4F3EF`, border `#ECEBE6`, primary `#CE221B`, ok `#1F5F27`, ok-tint `#E3F0E4`, warn `#F0A800`, warn-tint `#FBEFD0`, danger-tint `#FBE9E7`; adjust any value the test rejects. Sun: background and card `#FFFFFF`, foreground `#000000`, muted-foreground `#333333`, primary `#B01C15`, ok `#1F5F27`, every tint `#FFFFFF`, border `#000000`, plus a variable `--outline-w: 2px` (0 in the other modes) that cards, chips and inputs use for their border. Dark: a near-black background, card one step lighter, light foreground; values are the implementer's, within the test. Add the font family, the root font-size rules for `data-text`, a visible focus ring, and `prefers-reduced-motion` handling. Import the three `@fontsource/be-vietnam-pro` weights the app uses.

- [ ] **Step 10: Run** the contrast test — expected: PASS.

- [ ] **Step 11: Wire it up.** `src/main.tsx` imports `theme.css` after the legacy `tokens.css` and `base.css` (they stay until Task 15). `src/state/useAppearance.ts` exports `useResolvedDark()`: `appearance === 'dark'`, or `appearance === 'system'` and `prefers-color-scheme: dark` matches (it follows changes to the media query). `src/App.tsx` sets `document.documentElement.classList.toggle('dark', resolvedDark && !sunMode)` in its existing effect, and sets the `theme-color` meta to the background colour of the active mode. Add a component test in `src/App.test.tsx`: with `appearance: 'dark'` and `sunMode: true` the root has no `dark` class; with `sunMode: false` it has.

- [ ] **Step 12: Verify.** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: all pass. Legacy CSS is unlayered and wins over Tailwind's base layer; fix any legacy screen the e2e layout checks now reject.

- [ ] **Step 13: Commit** — `feat: add tailwind, shadcn and the theme with appearance setting`.

---

### Task 2: Shared primitives

**Files:**
- Create: `src/components/ui/` — button, input, textarea, label, badge, tabs, drawer (or sheet), dialog, accordion, switch, checkbox, select, toggle-group, table
- Modify: `src/ui/Button.tsx`, `ButtonLink.tsx`, `Chip.tsx`, `RadioPill.tsx`, `Stepper.tsx`, `Sheet.tsx`, `ScreenHeader.tsx`, `FitBadge.tsx`, `ConfirmBadge.tsx`, `DemoLine.tsx`, `StaleLine.tsx`, `BusyChart.tsx`, `FilterChips.tsx`, `src/ui/ui.test.tsx`

**Interfaces:**
- Consumes: Task 1's colour names and `cn`.
- Produces: the same exports and props these files have today, so every screen still compiles. Changes: `Button` variants are `'primary' | 'secondary' | 'ok' | 'danger-outline' | 'ghost' | 'link'`; `ScreenHeader` gains `overPhoto?: boolean` (round white buttons for use on a cover); `FitBadge` gains `onPhoto?: boolean` (white pill for use over an image).

- [ ] **Step 1: Add the shadcn components** listed above and restyle them to the theme (radius 12–16px, fully rounded chips and badges, minimum height 44px on anything tappable, border width `var(--outline-w)`).
- [ ] **Step 2: Extend `src/ui/ui.test.tsx`** with: `Button` renders each variant as a `<button>` with its text; `Chip` exposes `aria-pressed`; `Sheet` traps focus, closes on Escape and returns focus to its opener; `Stepper` stops at 1 and 9; `FitBadge` renders an icon plus one of "Fits you", "Ask first", "Not for you" for each fit. Keep every existing assertion that still describes behaviour.
- [ ] **Step 3: Run** `npx vitest run src/ui/ui.test.tsx` — expected: the new cases FAIL.
- [ ] **Step 4: Rebuild each file in the list on the primitives**, with Tailwind classes only (no import of `ui.css`). `Sheet` is built on the drawer or dialog primitive and keeps its grab handle and its place above the bottom bar.
- [ ] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 6: Commit** — `feat: rebuild shared components on shadcn primitives`.

---

### Task 3: Short status lines, open groups, price range

**Files:**
- Modify: `src/domain/status.ts`, `src/domain/status.test.ts`, `src/domain/catalog.ts`, `src/domain/catalog.test.ts`, `src/ui/StatusLine.tsx`

**Interfaces:**
- Produces:
  - `shortStatusLine(lang: Lang, stall: Stall, d: ReturnType<typeof displayStatus>, now: Date): string`
  - `splitByOpen(stalls: Stall[], updates: StatusUpdate[], now: Date): { open: Stall[]; rest: Stall[] }` — `open` holds stalls whose state passes `isOpenCandidate`; both keep the input order.
  - `stallPriceRange(dishes: Dish[]): { min: number; max: number } | null` — over listed dishes; `null` when there are none.
  - `<StatusLine stall={stall} />` now shows the short line. The long `statusLine` stays exported for the back office.

- [ ] **Step 1: Write the failing tests.** In `status.test.ts`, one case per row, for a stall with `pattern { opens: '09:00', usuallyEndsBy: '20:15', untilSoldOut: false }`:

| State and time | `en` | `vi` |
|---|---|---|
| open, update at 12:10 | `Open · updated 12:10` | `Đang mở · cập nhật 12:10` |
| sold_out, update at 11:40 | `Sold out · 11:40` | `Hết hàng · 11:40` |
| closed | `Closed today` | `Hôm nay nghỉ` |
| may_be_sold_out | `May be sold out` | `Có thể đã hết` |
| usually_open at 10:00 | `Usually open until 20:15` | `Thường mở đến 20:15` |
| usually_open, `untilSoldOut: true` | `Usually open · until sold out` | `Thường mở · bán đến khi hết` |
| usually_closed at 07:00 | `Usually opens about 09:00` | `Thường mở khoảng 09:00` |
| usually_closed at 21:00 | `Usually closed now` | `Thường nghỉ giờ này` |

In `catalog.test.ts`: `splitByOpen` keeps input order in both halves and puts a sold-out stall in `rest`; `stallPriceRange([])` is `null`; with dishes priced 25–25, 70–80 and one unlisted at 10–10 it is `{ min: 25, max: 80 }`.

- [ ] **Step 2: Run** `npx vitest run src/domain` — expected: FAIL, functions not defined.
- [ ] **Step 3: Implement** the three functions and switch `StatusLine` to `shortStatusLine`. "Before opening" means the Vietnam time of `now` is earlier than `pattern.opens`.
- [ ] **Step 4: Update** component and e2e assertions that expect the old long line on visitor screens to the new strings.
- [ ] **Step 5: Run** `npm test && npm run typecheck` — expected: PASS.
- [ ] **Step 6: Commit** — `feat: add short status lines, open groups and stall price range`.

---

### Task 4: The photo field

**Files:**
- Modify: `src/domain/types.ts`, `src/domain/validate.ts`, `src/domain/validate.test.ts`, `src/domain/catalog.ts`, `src/domain/catalog.test.ts`, `server/adminEdit.test.ts`

**Interfaces:**
- Produces:

```ts
export interface Photo {
  src: string; thumb?: string; width?: number; kind?: 'photo' | 'logo';
  source: string; sourceUrl?: string; fetchedOn: string;
}
// Stall.photo?: Photo;  Dish.photo?: Photo
export function stallPhoto(stall: Stall, dishes: Dish[]): Photo | undefined; // stall.photo, else the first listed dish of that stall with a photo
export function heroDish(dishes: Dish[]): Dish | undefined;                  // first dish whose photo has width >= 640
```

- [ ] **Step 1: Write the failing tests** in `validate.test.ts`, for both `validateStall` and `validateDish`:
  - a document without `photo` validates and the result has no `photo` key;
  - `photo: { src: '/photos/d04-large.webp', thumb: '/photos/d04-thumb.webp', width: 800, kind: 'logo', source: 'beFood', sourceUrl: 'https://food.be.com.vn/ha-noi/x', fetchedOn: '2026-11-24' }` round-trips unchanged;
  - `src: 'https://example.com/a.jpg'` is accepted;
  - each of `src: 'http://example.com/a.jpg'`, `'javascript:alert(1)'`, `'/assets/a.webp'`, `'//evil.example/a.jpg'`, a 3 000-character `https://` string, and `src: ''` fails with an error under `photo.src`;
  - a missing `source` fails under `photo.source`; `fetchedOn: '2026-13-01'` fails under `photo.fetchedOn`; `kind: 'banner'` fails under `photo.kind`; `width: 0` fails under `photo.width`.
  In `catalog.test.ts`: `stallPhoto` prefers the stall's own photo, falls back to the first listed dish with one, and is `undefined` when neither exists; `heroDish` skips a dish whose photo has `width: 512` or no width.
  In `server/adminEdit.test.ts`: a PUT of a stall with a valid photo is stored and comes back in `/api/snapshot`; one with `src: 'http://x'` answers 400 with `photo.src` in the errors.
- [ ] **Step 2: Run** `npx vitest run src/domain server/adminEdit.test.ts` — expected: FAIL.
- [ ] **Step 3: Implement.** A photo address is valid when it starts with `/photos/` and contains no `..`, or starts with `https://`; maximum 500 characters. `thumb` and `sourceUrl` follow the same rule (`sourceUrl` https only). `source` is required, maximum 80 characters. `width` is an integer from 1 to 10 000. Error messages are Vietnamese, in the style of the existing ones.
- [ ] **Step 4: Run** the same tests — expected: PASS.
- [ ] **Step 5: Commit** — `feat: add optional photo field to stalls and dishes`.

---

### Task 5: The Photo component, fixture photos and offline rules

**Files:**
- Create: `src/ui/Photo.tsx`, `scripts/make-fixture-photos.ts`, `public/photos/fx-*.webp`
- Modify: `src/ui/ui.test.tsx`, `src/ui/DishArt.tsx`, `src/fixtures/stalls.ts`, `src/fixtures/dishes.ts`, `src/fixtures/fixtures.test.ts`, `vite.config.ts`, `public/_headers`, `package.json`, `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Consumes: `Photo` type (Task 4).
- Produces:

```tsx
<Photo photo={photo /* Photo | undefined */} alt={name} size="thumb" | "large"
       fallback={<DishArt … />} credit={false} className="…" />
```

  `size="thumb"` loads `photo.thumb ?? photo.src`. `size="large"` shows the thumbnail at once and swaps to `photo.src` when it has loaded. `kind: 'logo'` is drawn whole (`object-contain`) on the `band` colour; anything else fills its box (`object-cover`). `credit` renders "Photo: {source}" (`photo.credit`: en `Photo: {source}`, vi `Ảnh: {source}`) in a dark pill at the bottom right. The box's size comes from `className`; the component never changes size while loading. `DishArt` gains a `StallArt`-only form, `<DishArt art="bowl" />`, for stalls.
  File naming for every photo: `/photos/{id}-thumb.webp` and `/photos/{id}-large.webp`.

- [ ] **Step 1: Write the failing tests** in `ui.test.tsx`:
  - no `photo` → the fallback is rendered and there is no `<img>`;
  - with a photo, `size="thumb"` → an `<img>` with the thumb address and `alt`;
  - firing `error` on the image at `size="large"` falls back to the thumb; firing `error` on the thumb too renders the fallback and removes the `<img>`;
  - `kind: 'logo'` → the image has the contain class; `credit` → the text "Photo: beFood" is present.
- [ ] **Step 2: Run** `npx vitest run src/ui/ui.test.tsx` — expected: FAIL.
- [ ] **Step 3: Implement `Photo`.**
- [ ] **Step 4: Make fixture photos.** Add `sharp` as a dev dependency. `scripts/make-fixture-photos.ts` (script `npm run photos:fixtures`) draws flat-colour WebP images with the stall or dish id written on them, a thumb at 240px and a large at 800px, for three fixture stalls and four fixture dishes. Run it and commit the output. Give those fixtures a `photo` with `source: 'test image'`, `fetchedOn: '2026-11-24'`, `width: 800`; leave the other fixtures without one. Add to `fixtures.test.ts`: every `/photos/…` path named in the fixtures exists under `public/`.
- [ ] **Step 5: Offline rules in `vite.config.ts`.** Precache `photos/*-thumb.webp` (add the pattern to `globPatterns`; large files are not precached). Add a runtime rule: same-origin `/photos/*-large.webp`, `CacheFirst`, cache name `photos`, 200 entries, 30 days. Add a second rule for `https` image requests to other origins: `CacheFirst`, cache name `photos-remote`, 60 entries, statuses 0 and 200. In `public/_headers`, give `/photos/*` `Cache-Control: public, max-age=604800`.
- [ ] **Step 6: Run** `npm test && npm run typecheck && npm run lint && npm run build` — expected: PASS, and the build's precache list includes the thumbs and no `-large` file.
- [ ] **Step 7: Commit** — `feat: add photo component, fixture photos and offline photo caching`.

---

### Task 6: Demo photos from beFood and the shops' own channels

**Files:**
- Create: `scripts/fetch-photos.ts`, `../docs/demo-data/photos.json`, `src/demo/photos.json`, `public/photos/d*.webp`
- Modify: `src/demo/places.ts`, `src/demo/places.test.ts`, `package.json`, `../docs/demo-data/README.md`

**Interfaces:**
- Consumes: `Photo`, the file naming of Task 5.
- Produces: `docs/demo-data/photos.json`, the manifest:

```json
{ "fetched": "2026-11-24",
  "photos": [
    { "id": "d04", "type": "stall", "kind": "logo", "source": "beFood",
      "page": "https://food.be.com.vn/ha-noi/bun-cha-dac-kim-duong-thanh-1286", "image": "https://…" },
    { "id": "<dish id>", "type": "dish", "item": "Bún chả", "source": "beFood", "page": "https://…", "image": "https://…" }
  ],
  "notFound": [ { "id": "d01", "lookedFor": "…", "where": ["https://…"] } ] }
```

  `src/demo/photos.json`: an object from stall or dish id to `Photo`. `places.ts` attaches `photos[id]` to each stall and dish that has one.

- [ ] **Step 1: Write the failing tests** in `places.test.ts`:
  - every `src` and `thumb` in `src/demo/photos.json` is a `/photos/` path whose file exists under `public/`;
  - every id in it is the id of a demo stall or dish;
  - for each manifest entry of type `dish` with source `beFood`, `item` equals the `nameVi` of that dish under the same trimmed, case-folded comparison the price test uses, and the item exists in that place's `docs/demo-data/befood/*.json` extract;
  - the thumbs in `public/photos/` total under 700 KB and no `-large.webp` is over 80 KB;
  - every demo stall and dish is either in `photos.json` or listed in the manifest's `notFound`.
- [ ] **Step 2: Run** `npx vitest run src/demo` — expected: FAIL.
- [ ] **Step 3: Write `scripts/fetch-photos.ts`** (script `npm run photos:fetch`). It reads the manifest, downloads each `image` once with a pause of at least one second between requests to the same host, and with sharp writes the thumb (240px on the long side) and the large (800px on the long side, never enlarged; lower the quality until it is under 80 KB) as WebP. It writes `src/demo/photos.json` with `src`, `thumb`, `width` (the large file's real width), `kind`, `source`, `sourceUrl` (the manifest's `page`) and `fetchedOn`. It never runs during `build` or `test`.
- [ ] **Step 4: Build the manifest.** For each of the nine places with a file in `docs/demo-data/befood/`, fetch its public restaurant page once (the address is in the extract's `source` field). The page's embedded data lists each item's `item_name` and `item_image`, and the restaurant image is the `image` of the page's structured data. Record the restaurant image as the stall's entry with `"kind": "logo"`, and the image of each dish StreetBite lists. Skip an item whose image is beFood's `default_item_image.png`. For Bún Chả Ta, Cà Phê Giảng and Bánh Cuốn Thanh Vân, look on the shop's own website or official page named in `docs/demo-data/research-*.json`; use a photo only when it is the shop's own picture of that dish or its own logo or banner. Whatever is not found goes in `notFound` with where you looked. Do not use a search API, an account, or any page other than the shop's own and its beFood restaurant page.
- [ ] **Step 5: Run** `npm run photos:fetch`, then `npx vitest run src/demo` — expected: PASS.
- [ ] **Step 6: Add a "Photos" section to `docs/demo-data/README.md`**: the sources, the matching rule, the logo-or-banner rule for stalls, the two sizes, that the photos belong to beFood or the shops and need each shop's permission before a public launch, and the `notFound` list.
- [ ] **Step 7: Commit** — `feat: add demo photos from befood and shop channels` (stage `public/photos`, the two JSON files, the script, `places.ts`, its test, `package.json`, `package-lock.json` and the README by name).

---

### Task 7: Navigation — flat bottom bar, OrderBar, visitor column

**Files:**
- Create: `src/ui/OrderBar.tsx`
- Modify: `src/ui/BottomNav.tsx`, `src/routes.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/ui/ui.test.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `e2e/scenarios.spec.ts`
- Delete: `src/ui/BottomNav.css`

**Interfaces:**
- Consumes: `useOrder` (count and lines), `formatPrice`.
- Produces: `<OrderBar />`, rendered by `App` (not by screens) when the order has at least one item and the path is Home, Explore, a Stall page or Saved. It is a link to `/order` reading "View order" with the item count and the estimated total (`order.bar`: en `View order`, vi `Xem đơn`; accessible name en `View order, {n} items, {total}`). `bottomBarFor` no longer returns a bar for `/dish/:id`. `App` exposes the height of whatever is pinned at the bottom as the CSS variable `--bottom-space` on the root, and screens pad their last content by it.

- [ ] **Step 1: Write the failing tests.** `App.test.tsx`: `/dish/:id` renders no navigation landmark; `/stall/:id` with one item in the order shows a link named "View order, 1 item, …" and with an empty order does not; `/order` never shows it. `ui.test.tsx`: the Order tab is a plain tab (no raised-disc element) and shows the count as a badge with the existing accessible name.
- [ ] **Step 2: Run** `npx vitest run src/App.test.tsx src/ui/ui.test.tsx` — expected: FAIL.
- [ ] **Step 3: Implement.** Rebuild `BottomNav` in Tailwind: five equal tabs, 56px plus the safe-area inset, active tab in `primary` with `aria-current="page"`, the tab-label size rule from `tokens.css` kept (never under 11px, never wider than a fifth of the screen). `OrderBar` floats 8px above the bar with a shadow. Wrap visitor routes in a column `max-w-[30rem] mx-auto` so the app does not stretch on a wide screen; the bottom bar and OrderBar share that width. Vendor and back-office routes are not wrapped.
- [ ] **Step 4: Update e2e**: the "bottom bar labels", "touch targets" and "a sheet sits above the bottom bar" groups for the flat bar; the dish-page expectations for no bar; add "the order bar never covers the last row of Home, Explore, Stall or Saved" at 390 × 844.
- [ ] **Step 5: Run** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: PASS.
- [ ] **Step 6: Commit** — `feat: flatten bottom bar and add order bar`.

---

### Task 8: Rows, tiles and groups

**Files:**
- Create: `src/ui/DishTile.tsx`, `src/ui/MenuRow.tsx`, `src/ui/StallGroups.tsx`
- Modify: `src/ui/StallRow.tsx`, `src/ui/DishCard.tsx`, `src/ui/ui.test.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Consumes: `Photo`, `stallPhoto`, `stallPriceRange`, `splitByOpen`, `StatusLine`, `FitBadge`, `useAddToOrder`.
- Produces:
  - `<StallRow stall distanceM? dimmed? />` — a link to the stall: thumbnail (`stallPhoto`, fallback `DishArt` of `stall.art`), name (`lang="vi"`), "{kind} · {price range}" (kind alone when the range is `null`), `StatusLine`, then "#{number} · {landmark}" with " · {distance}" only when `distanceM` is given. No chevron.
  - `<DishTile dish />` — square photo with the fit badge on it, then name, "{stall} · {price}". A link to the dish.
  - `<DishCard dish row />` keeps its `row` form for search results: thumbnail, name, price, stall, fit badge, status line.
  - `<MenuRow dish />` — name, description, price, fit badge, thumbnail; the row is a link to the dish, and a separate round button "Add {name} to order" (`menu.add`: en `Add {name} to order`, vi `Thêm {name} vào đơn`) calls `useAddToOrder(dish, …).start`. The button is absent when the fit is `not_for_you`. The link and the button are siblings, never nested.
  - `<StallGroups stalls distances? hideRest? />` — two labelled sections from `splitByOpen`: "Open now · {n}" (`groups.open`; vi `Đang mở · {n}`) and "Not open now · {n}" (`groups.rest`; vi `Chưa mở · {n}`), each a list of `StallRow`; rows in the second are `dimmed`. A group with no stalls is not rendered; `hideRest` drops the second.

- [ ] **Step 1: Write the failing tests** in `ui.test.tsx`: a stall row shows the price range "25–80k" from its dishes and shows no range and no crash for a stall without dishes; no distance text without `distanceM`, "350 m" with `distanceM={350}`; `StallGroups` keeps the given order inside each group, labels them with their counts, and omits an empty group; `MenuRow` for a `not_for_you` dish has no add button; pressing the add button adds one of that dish to the order and does not navigate; `DishTile` shows the fallback drawing for a dish without a photo.
- [ ] **Step 2: Run** `npx vitest run src/ui/ui.test.tsx` — expected: FAIL.
- [ ] **Step 3: Implement** the five components in Tailwind, following the row and tile markup in `02-visitor-screens.fragment.html`. Thumbnails: 76px in stall rows, 84px in menu rows, tiles 128px square; each at least 44px tall as a target.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 5: Commit** — `feat: add photo rows, tiles and open groups`.

---

### Task 9: Home

**Files:**
- Create: `src/ui/HeroDish.tsx`
- Modify: `src/screens/visitor/Home.tsx`, `src/screens/visitor/Home.test.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Consumes: `heroDish`, `DishTile`, `StallGroups`, `FilterChips`, `StaleLine`, `useFilters`, `rotateStalls`.
- Produces: `<HeroDish dish meal />` and, when there is no hero, the same header content without a photo.

Order on the page (spec §7.2): hero or plain header → stale line → search field overlapping the hero → filter chips → "More to try" tiles → `StallGroups` (with `hideRest` while "Open now" is on) → Guide and Tour rows.

New copy: `home.place` en `Old Quarter, Hà Nội`, vi `Phố cổ, Hà Nội`; `home.heroLabel` en `Good right now · {meal}`, vi `Nên ăn lúc này · {meal}`; meals `breakfast`/`lunch`/`afternoon snack`/`dinner`, vi `bữa sáng`/`bữa trưa`/`bữa xế`/`bữa tối`, on the same time boundaries as today's `greetingKey`; `home.more` en `More to try`, vi `Món khác nên thử`. The greeting keys `home.greet.*` and `home.craving` are removed.

- [ ] **Step 1: Write the failing tests** in `Home.test.tsx`:
  - with a first "Good right now" dish that has a photo of width 800, the page has a link to that dish containing its name, its stall, its price, its fit badge and the label "Good right now · lunch" at 12:00;
  - that dish is not repeated in "More to try";
  - when no dish has a wide photo, there is no hero image and the place line, the profile chip and the Settings link are still present;
  - the first heading-level content is not a greeting sentence;
  - stalls appear under "Open now · n" and "Not open now · n" in the order `rotateStalls` gives; with "Open now" on, the second group is absent;
  - the empty state with "Clear filters" still appears when filters leave no dish;
  - the offline line "{n} stalls · saved offline" is shown when offline-ready.
- [ ] **Step 2: Run** `npx vitest run src/screens/visitor/Home.test.tsx` — expected: FAIL.
- [ ] **Step 3: Implement.** The hero is about 232px tall at the normal text size and grows with its text; the text sits on a gradient in light and dark and on a solid `overlay` panel in sun mode. The profile chip and Settings link are separate links, not inside the hero link. No import of `visitor.css`.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 5: Commit** — `feat: rebuild home with hero dish and grouped stalls`.

---

### Task 10: Explore

**Files:**
- Modify: `src/screens/visitor/Explore.tsx`, `src/screens/visitor/Explore.test.tsx`, `src/ui/StallMap.tsx` (pin popup row only), `src/ui/StallMap.css`

**Interfaces:**
- Consumes: `StallGroups`, `StallRow`, `DishCard` (`row`), `FilterChips`, shadcn `tabs` or `toggle-group`.

- [ ] **Step 1: Write the failing tests** in `Explore.test.tsx`: with no query the list shows the two groups; with "Nearest" chosen and a location, rows show a distance and each group is ordered by distance; with a query the list shows dish rows with thumbnails and no groups; refusing location keeps Fair order and shows today's explanation; List/Map is a pair of tabs with one selected.
- [ ] **Step 2: Run** the test — expected: FAIL.
- [ ] **Step 3: Implement** in Tailwind, same behaviour as today otherwise. The stall shown for a tapped pin is a `StallRow`.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 5: Commit** — `feat: rebuild explore with grouped photo rows`.

---

### Task 11: Stall page

**Files:**
- Create: `src/ui/StallSummary.tsx`
- Modify: `src/screens/visitor/StallPage.tsx`, `src/screens/visitor/StallDish.test.tsx`, `src/screens/visitor/Route.test.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`

**Interfaces:**
- Consumes: `Photo`, `stallPhoto`, `stallPriceRange`, `MenuRow`, `StatusLine`, `BusyChart`, `ScreenHeader` (`overPhoto`), `useShare`, `LazyStallMap`, `ReportSheet`.
- Produces: `<StallSummary stall distanceM? />` — name, "Stall #{n} · {kind}", `StatusLine`, then up to three facts: price range (when not `null`), distance and walking minutes (when `distanceM` is given), and the busy fact (when `stall.busyHours` is not empty).

The busy fact: when the current hour is in `busyHours`, "Busy now" with "quieter after {HH}:00" (the first hour after now that is not busy); otherwise "Quiet now" with "busy {first}–{last+1}h" of the next busy run later today; when no busy hour is left today, the fact is not shown. Vietnamese: `Đang đông` / `vắng hơn sau {HH}:00`, `Đang vắng` / `đông {a}–{b}h`.

Page order (spec §7.4): cover (large `Photo` with credit, back button left, Save and Share right) → `StallSummary` overlapping it → address with a "Directions" button (`stall.directions`: en `Directions`, vi `Chỉ đường`; same action and online-only rule as today's "Open in Maps") → tabs Menu · Good to know · Map that scroll to the three sections → the sections → "Report wrong information" as a text link.

- [ ] **Step 1: Write the failing tests** in `StallDish.test.tsx`:
  - Save and Share are buttons with accessible names and Save toggles `aria-pressed`;
  - the page has exactly one "Directions" control and no button named "Open in Maps";
  - with fixture busy hours 6–7 and the clock at 06:30 the summary reads "Busy now" and "quieter after 08:00"; at 09:00 it has no "Busy now" and, with no later busy hour, no busy fact at all; a stall with `busyHours: []` shows no busy fact and no chart;
  - no distance appears without a location;
  - the menu lists the stall's dishes as `MenuRow`s; "Good to know" holds the usual-hours sentence, cash only, the photo-consent line, the confirmed date and, for a demo stall, the demo line;
  - "Report wrong information" opens the report sheet;
  - a stall with no photo and no dish photo shows the drawing in the cover.
- [ ] **Step 2: Run** `npx vitest run src/screens/visitor/StallDish.test.tsx` — expected: FAIL.
- [ ] **Step 3: Implement.** The tabs are in-page links to section headings (each section keeps an `h2`); the row of tabs sticks under the top edge while the page scrolls. `Route.test.tsx` keeps passing with updated selectors.
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 5: Commit** — `feat: rebuild stall page with cover, summary and menu rows`.

---

### Task 12: Dish page

**Files:**
- Create: `src/ui/FactGrid.tsx`
- Modify: `src/screens/visitor/DishPage.tsx`, `src/screens/visitor/StallDish.test.tsx`, `src/i18n/en.ts`, `src/i18n/vi.ts`, `e2e/scenarios.spec.ts`

**Interfaces:**
- Consumes: `Photo`, `FitBadge`, `ConfirmBadge`, `Stepper`, `useAddToOrder`, `useOrder`, shadcn `accordion`.
- Produces: `<FactGrid dish />` — four tiles, each a value with its label: fish sauce, broth, spice, contains. Values use the wording the page has today for those facts.

Page order (spec §7.5): photo with back button and credit → name, "Say it", stall link, description → price with source and date → fit panel (label, reason, confirmation badge or the unconfirmed text, and "Ask the vendor" when the fit is `ask_first`) → `FactGrid`, then "May contain: …" when not empty → lunar note when it applies → Ingredients and How to eat as accordion items, closed at first → Report link → pinned bar.

The pinned bar: `Stepper` (1–9, starting at 1) and the button "Add to order · {price × quantity}". It adds that quantity through the same warning and replace-order sheets as today. For a `not_for_you` dish the bar instead shows the existing "contains {list}, which you avoid" text and the "Find another dish" link, and no stepper.

- [ ] **Step 1: Write the failing tests** in `StallDish.test.tsx`:
  - the page has no bottom navigation;
  - quantity 3 then "Add to order" puts 3 of the dish in the order; the button's text shows the price range multiplied by 3;
  - Ingredients is collapsed at first and, once opened, lists each Vietnamese name with its English gloss;
  - "Ask the vendor" appears only for `ask_first`;
  - a `not_for_you` dish has no stepper and no "Add to order", and has "Find another dish";
  - a demo dish shows the demo line and never "Fits you";
  - a dish with a photo shows "Photo: test image"; one without shows the drawing and no credit;
  - after adding, the page still offers the order and one more, as today.
- [ ] **Step 2: Run** the test — expected: FAIL.
- [ ] **Step 3: Implement.** The fit panel is one block tinted `ok-tint`, `warn-tint` or `danger-tint`. If `useOrder` has no way to add a quantity at once, add `add(dish, qty = 1)` with the same return values and the 9-per-line cap, with a test in `stores.test.ts`.
- [ ] **Step 4: Update e2e** S1→S3, S7 and "after adding, the dish page offers the order and one more" for the new page.
- [ ] **Step 5: Run** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: PASS.
- [ ] **Step 6: Commit** — `feat: rebuild dish page with fit panel, fact grid and pinned add bar`.

---

### Task 13: The other visitor screens

**Files:**
- Modify: `src/screens/visitor/OrderPage.tsx`, `Welcome.tsx`, `TourPage.tsx`, `TourRequestPage.tsx`, `SavedPage.tsx`, `GuidePage.tsx`, `SettingsPage.tsx`, `ReportSheet.tsx`, `AddWarningSheet.tsx`, `ReplaceOrderSheet.tsx`, `NotFound.tsx`, `FirstLoad.tsx`, `LanguageSwitch.tsx`, `VendorCardPage.tsx`, `DietCardPage.tsx`, `src/ui/VendorCard.tsx`, their tests, `src/i18n/en.ts`, `src/i18n/vi.ts`, `e2e/scenarios.spec.ts`
- Delete: `src/screens/visitor/visitor.css`, `src/ui/ui.css`, `src/ui/VendorCard.css`

**Interfaces:**
- Consumes: everything from Tasks 1–8.
- Produces: Settings has an "Appearance" group (`settings.appearance`: en `Appearance`, vi `Giao diện`) with three choices System · Light · Dark (vi `Theo máy` · `Sáng` · `Tối`) bound to `setAppearance`, and a hint under it while sun mode is on (en `Sun mode is on, so the app stays light.`; vi `Đang bật chế độ nắng nên ứng dụng giữ nền sáng.`).

- [ ] **Step 1: Write the failing tests.** Settings: choosing Dark sets `appearance` to `dark`; the hint shows only with sun mode on. Order: each line shows a thumbnail or the drawing; "Show to vendor" is disabled when empty. Vendor card and diet card: the vendor area has the class that pins it to black on white, and the test renders it under `.dark` and checks that class is present. Saved: rows are `StallRow`s; the empty state has one action.
- [ ] **Step 2: Run** `npx vitest run src/screens/visitor` — expected: FAIL.
- [ ] **Step 3: Rebuild each screen in Tailwind** with the same content, copy and behaviour (spec §7.6). Order: "Show to vendor" pinned at the bottom. V6 and V7: layout unchanged, the vendor area fixed to `#FFFFFF` ground and `#000000` text in every mode, the warning block solid red with white text. Forms use the shadcn field primitives with errors next to the field, as today.
- [ ] **Step 4: Delete** `visitor.css`, `ui.css` and `VendorCard.css`, and remove their imports. `grep -r "visitor.css\|ui/ui.css\|VendorCard.css" src` — expected: no matches.
- [ ] **Step 5: Update e2e** selectors for these screens; keep every scenario.
- [ ] **Step 6: Run** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: PASS.
- [ ] **Step 7: Commit** — `feat: rebuild remaining visitor screens and add appearance setting`.

---

### Task 14: Back-office shell and the Stalls page

**Files:**
- Create: `src/screens/admin/AdminShell.tsx`, `src/screens/admin/AdminStalls.test.tsx`
- Modify: `src/screens/admin/AdminStalls.tsx`, `AdminGuard.tsx`, `src/routes.tsx`, `src/state/admin.ts` (only if a pending count is not already available)
- Delete: `src/screens/admin/AdminNav.tsx`

**Interfaces:**
- Consumes: shadcn `table`, `badge`, `button`; `Photo`, `stallPhoto`; `displayStatus`, `statusLine`, `isOpenCandidate`.
- Produces: `<AdminShell title actions?>{children}</AdminShell>` around every signed-in back-office page. At 900px and wider: a fixed left sidebar with "StreetBite", "Hội ẩm thực phường", the links Quán · Góp ý sửa · Đặt tour · Zalo (giả lập) · Công cụ, and Đăng xuất at the bottom. Narrower: the title with `actions`, then the same links as a row that scrolls sideways. Góp ý sửa and Đặt tour show the number of pending items when it is above zero. The current link has `aria-current="page"`. The page content is at most 1100px wide.

Stalls page: four tiles — "Quán đang hiển thị" (stalls with `listed`), "Đang mở" (listed stalls whose state passes `isOpenCandidate`), "Cần kiểm tra dữ liệu" (confirmed more than 30 days ago), "Việc chờ xử lý" (pending corrections plus pending tour requests). Then the stalls, oldest confirmation first: a table at 900px and wider (Số, Quán with thumbnail, Khách đang thấy, Tin nhắn cuối, Xác nhận dữ liệu with the "Cần kiểm tra" badge, Sửa), and a list of cards below that width, each card a link to the editor. "+ Thêm quán" is the shell's `actions`.

- [ ] **Step 1: Write the failing tests** in `AdminStalls.test.tsx`, with the fixtures and a fixed clock: the four tiles show the expected numbers; the stall confirmed on 2026-10-01 is first and carries "Cần kiểm tra"; the sidebar's "Góp ý sửa" shows 2 with two pending corrections and no number with none; every stall has exactly one link to its editor; the current page's link has `aria-current`.
- [ ] **Step 2: Run** the test — expected: FAIL.
- [ ] **Step 3: Implement.** Render the table and the cards from the same row data and show one or the other with responsive classes, so each stall has one editor link in the accessibility tree at a time (hide the other with `hidden`, not just visually).
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — expected: PASS.
- [ ] **Step 5: Commit** — `feat: add back-office shell and rebuild stalls overview`.

---

### Task 15: The other back-office pages, the editors' Photo group and the vendor page

**Files:**
- Create: `src/screens/admin/PhotoFields.tsx`
- Modify: `src/screens/admin/AdminCorrections.tsx`, `AdminBookings.tsx`, `AdminZalo.tsx`, `AdminTools.tsx`, `AdminLogin.tsx`, `AdminStallEdit.tsx`, `AdminDishEdit.tsx`, `EditParts.tsx`, `fields.tsx`, `src/screens/vendor/VendorPage.tsx`, their tests, `src/main.tsx`, `e2e/mvp.spec.ts`
- Delete: `src/screens/admin/admin.css`, `src/screens/vendor/vendor.css`, `src/styles/tokens.css`, `src/styles/base.css`

**Interfaces:**
- Consumes: `AdminShell`, `Photo`, `validateStall`/`validateDish` errors under `photo.*`.
- Produces: `<PhotoFields value={photo /* Photo | undefined */} onChange={(p: Photo | undefined) => void} errors={errors} allowLogo={boolean} />` — the group "Ảnh": "Địa chỉ ảnh" (`src`), "Nguồn" (`source`), "Trang nguồn" (`sourceUrl`), "Ngày lấy" (`fetchedOn`, today's Vietnam date when a new address is typed), and with `allowLogo` the checkbox "Đây là logo" (`kind`). A preview shows the image through `Photo`. Emptying "Địa chỉ ảnh" calls `onChange(undefined)`. `thumb` and `width` are kept as they are when the address is unchanged and dropped when it changes.

- [ ] **Step 1: Write the failing tests** in `AdminEdit.test.tsx`: typing an address and a source, then saving, sends `photo` with those values and today's date; emptying the address sends no `photo`; a server error under `photo.src` appears next to "Địa chỉ ảnh"; `'photo'` is among the known keys, so a stall saved without touching the group keeps its photo; the dish editor has no "Đây là logo".
- [ ] **Step 2: Run** `npx vitest run src/screens/admin` — expected: FAIL.
- [ ] **Step 3: Implement `PhotoFields`** and add it to both editors. Add `'photo'` to the `KNOWN` lists.
- [ ] **Step 4: Rebuild the remaining pages in Tailwind inside `AdminShell`**, same content and actions. Corrections and tour requests are cards, two columns at 900px and wider. Editors are two columns at 900px and wider with the save button in a bar that stays in view. Sign-in is a centred card without the shell. The vendor page keeps its layout and its three large keys and takes the new tokens.
- [ ] **Step 5: Delete the four legacy CSS files** and their imports. `grep -rn "\.css'" src | grep -v "theme.css\|StallMap.css\|leaflet"` — expected: no matches.
- [ ] **Step 6: Update `e2e/mvp.spec.ts`** selectors; add: at 1280 × 800 the sidebar is visible and the Stalls page has a table; at 390 × 844 no back-office page scrolls sideways.
- [ ] **Step 7: Run** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: PASS.
- [ ] **Step 8: Commit** — `feat: rebuild back office and vendor page, add photo fields`.

---

### Task 16: Whole-app checks

**Files:**
- Modify: `e2e/scenarios.spec.ts`, `e2e/mvp.spec.ts`, `e2e/helpers.ts`

- [ ] **Step 1: Accessibility in three modes.** Run the axe check on Home, Explore (list and map), a Stall, a Dish, Order, the vendor card, the diet card, Tour, a tour request, Saved, Guide, Settings and Welcome, each in light, dark and sun mode, in English; and on Home, Stall and Dish in Vietnamese. Run it on the vendor page and every back-office page in light and dark. Expected: no violations.
- [ ] **Step 2: Text size.** At 390 × 844 with text size "larger", in English and Vietnamese, on Home, a Stall with the fixture's longest name, and a Dish: no element's text is clipped (`scrollWidth <= clientWidth` for every text element), the page does not scroll sideways, and the back, Save and Share buttons do not overlap the summary card or the name.
- [ ] **Step 3: Photos offline.** Extend S6: after one visit to Home, go offline, reload; every stall-row image on Home has `naturalWidth > 0`. Open a Stall never opened before: its cover image has `naturalWidth > 0` (the thumbnail). A dish whose photo address answers 404 shows the drawing.
- [ ] **Step 4: Session weight.** A test sums the encoded size of every response in this session with a cold cache: open Home, open Explore, open one Stall, open two Dishes, open Order. Expected: at most 2 000 000 bytes. If it fails, take `photos/*-thumb.webp` out of the precache, switch thumbs to the runtime `photos` cache, change the Step 3 expectation to "stalls seen before going offline", and record the change in the spec's §5.3.
- [ ] **Step 5: Fair order.** A test loads Home at two demo-clock times an hour apart and checks the order inside "Open now" equals `rotateStalls` for each time, and that no element on Home, Explore or a Stall contains the text "★", "Popular", "Best seller" or a rating number.
- [ ] **Step 6: Run** `npm test && npm run typecheck && npm run lint && npm run e2e` — expected: PASS.
- [ ] **Step 7: Regenerate the screenshots** with `SHOTS=1 npm run e2e`, adding dark-mode shots of Home, Stall and Dish and a wide shot of the back office. Compare Home, Stall, Dish and the back office against the two approved mockups and fix what differs in arrangement.
- [ ] **Step 8: Commit** — `test: add mode, text-size, offline-photo and session-weight checks`.

---

### Task 17: Documents

**Files:**
- Modify: `../docs/requirements/05-design-system.md`, `../docs/requirements/03-information-architecture-and-screens.md`, `../docs/requirements/04-data-and-content-model.md`, `../docs/roadmap.md`, `../README.md`

- [ ] **Step 1: Rewrite `05-design-system.md`** as version 0.3: the tokens as built (light, dark, sun) with their contrast ratios, type, shape, the component table (shadcn primitives and StreetBite components), the accessibility checklist with dark mode, voice unchanged.
- [ ] **Step 2: Update `03-…screens.md`**: navigation (flat Order tab, OrderBar, no bar on V4), V1, V2, V3, V4, V12 (Appearance), A1, A4 and A5 (Photo group), the back-office shell.
- [ ] **Step 3: Update `04-…content-model.md`**: §3 with the short status table from Task 3, and the `Photo` field with its rules.
- [ ] **Step 4: Update `roadmap.md`** (under "Left" for the district rollout: each shop's permission for its photos before a public launch; photo upload in the back office) and `README.md` ("How it is built": Tailwind, shadcn/ui, the theme file, photos and the two scripts; the layout section).
- [ ] **Step 5: Check** that no document still describes the raised Order disc, the 1.5px outlines, the long status line on lists or "Prototype tools" items that moved. `grep -rn "raised\|1.5px\|not confirmed today" ../docs/requirements ../README.md` — expected: only lines that describe history.
- [ ] **Step 6: Commit** — `docs: update design system, screens and data model for the redesign`.

---

## After the last task

Stop and report to the product owner. Do not deploy. The preview deployment (`npx wrangler pages deploy dist --project-name streetbite --branch redesign`), re-applying the demo seed so the shared database gains photos (this resets live statuses, reports and bookings), the merge into `main` and the production deployment each wait for an explicit go-ahead.
