# StreetBite redesign — design

Version 0.1 · 2026-11-24 · status: draft, waiting for the product owner's approval.

Mockups agreed in the conversation are in `2026-11-24-streetbite-redesign-mockups/`:

- `02-visitor-screens.png`: Home, Stall and Dish (approved).
- `03-back-office.png`: the back office on a computer and on a phone (approved; the stray badge shapes on the phone tabs and the misplaced "Hội ẩm thực phường" are artefacts of the preview frame).
- `01-three-directions.png`: the three directions that were compared. B was chosen.
- The `.fragment.html` files are the mockups' source. They are sketches: sizes are for a 328px-wide frame, the bottom-bar icons are placeholders, and statuses, distances and busy hours are invented.

## 1. Intent

The MVP works, but it looks like a wireframe. The product owner wants it to read as a production-grade product, in the manner of today's food-ordering apps (GrabFood, ShopeeFood), while keeping what StreetBite is for: helping a foreign visitor find a stall, check a dish against their diet and order it.

The product owner named five weaknesses, and this redesign fixes all five:

1. No real photos. Every dish and stall is a line drawing on a cream tile.
2. Everything has the same weight. Every card has a 1.5px black outline, and the long status line ("Usually open now · not confirmed today") repeats on every card and competes with the stall name.
3. The Stall and Dish pages are one long column of text. Hours, price, fit and directions are scattered, and the Stall page ends with four stacked outline buttons.
4. On Home the greeting takes almost half of the first screen, and the stall list is long and ungrouped.
5. The back-office table overflows sideways on a phone and has no layout for a wide screen.

This is a redesign of how the product looks and how each screen is arranged. It adds no features.

## 2. Goals, non-goals, anti-goals

### Goals

1. Real photos of dishes and stalls, with their source shown, on every screen that shows a dish or a stall.
2. A clear order of importance on every screen: photo and name first, one short status line, then details.
3. Home, Stall and Dish rearranged as in `02-visitor-screens.png`.
4. Stalls grouped by whether they are open now.
5. A back office that is a table with a sidebar on a wide screen and a list of cards on a phone, as in `03-back-office.png`.
6. The app is rebuilt on Tailwind CSS and shadcn/ui, with the components in the repository as StreetBite's own library.
7. Everything the MVP does today still works, including offline use, sun mode, the three text sizes and both languages.
8. Dark mode. 

### Non-goals

- New features: ratings, reviews, promotions, delivery, payment, accounts for visitors.
- Uploading photos from a device, or storing photos outside the app's own files.
- Changes to the API, the database schema, sign-in, the Zalo stand-in or the business rules in `app/src/domain/`, other than the photo fields (§5) and the short status lines (§6.2).
- A new layout for the vendor page (`/vendor`) or for the vendor-facing cards V6 and V7. They get the new colours and type only.


### Anti-goals

The redesign has failed, even if it looks good, if any of these happens:

- Stalls are ranked, starred, promoted or labelled "popular". The fair rotating order is a requirement of the association.
- A status promises something. "Usually open until 21:00" is allowed; "Open until 21:00" is not, unless the vendor confirmed it today.
- Colour alone carries a meaning (NFR-03). Status and fit always pair an icon with a word.
- The screen shows a fact the app does not have: a distance without the visitor's location, busy hours for a stall with none recorded, a photo that is not of that dish or that shop.
- The app stops working offline, or one online session goes over 2 MB (NFR-05).
- A demo dish is shown as "Fits you". Demo data stays "Ask first" at best, with the demo line visible.

## 3. Constraints

- Stack: React 19, Vite 8, TypeScript 7, React Router 7, Zustand, Leaflet, `vite-plugin-pwa`, Cloudflare Pages with a Hono Function and D1. None of this changes.
- Text contrast at least 4.5:1 in light, dark and sun mode. Touch targets at least 44 × 44 CSS px (NFR-02).
- Be Vietnam Pro stays the typeface, bundled with the app, because of its Vietnamese diacritics.
- Sun mode (`data-sun="true"` on the root) and text size (`data-text="large" | "larger"`, scaling the root font size) keep working on every screen.
- Vietnamese fragments inside English screens keep `lang="vi"`.
- The existing end-to-end scenarios (`app/e2e/`) describe behaviour that must survive. Their selectors and layout checks may change; what they prove may not.
- The preview deployment shares the production database (see `README.md`). Nothing in this work may reset or rewrite production data without the product owner's say-so.

## 4. Approaches

Three ways to build it were considered.

1. **Restyle in place.** Keep plain CSS and the token file, change the tokens and shared components, then rework each screen. Least work and least risk; the result would look the same to a user.
2. **Move to a UI library and rebuild the screens on it.** More work: all the CSS is replaced and every accessibility check is repeated. In return the project gets a standard, documented component base that production teams use.
3. **Build the new screens beside the old ones (`/v2`) and switch once.** Safe for the live site, but two sets of screens to maintain; a Cloudflare preview branch already gives the same safety.

**The product owner chose 2**, and for the library chose **Tailwind CSS + shadcn/ui** over Mantine and Ant Design (Mobile). The reasons that matter for the build: shadcn components are copied into the repository, so they can be restyled without fighting a library's look; they sit on Radix primitives, which handle keyboard and screen-reader behaviour; and theming is CSS variables, which is how sun mode and text size already work.

## 5. Photos

### 5.1 Where they come from (the product owner's decision)

Photos come from beFood and from each shop's own official channels (its website or official page), because the plan is to partner with these shops later.

- Nine of the twelve demo places have a beFood page, listed in `docs/demo-data/befood/`. Each page carries a restaurant image and one image per menu item. The saved extracts do not hold image addresses, so the pages are fetched again, the same way as before: only the public restaurant pages, one request per place.
- Bún Chả Ta, Cà Phê Giảng and Bánh Cuốn Thanh Vân are not on beFood in our data. Their photos come from the shop's own site or official page where one exists. Where none is found, the place keeps the drawing, and `docs/demo-data/README.md` records what was looked for.
- A dish's photo must be the photo of that menu item at that shop, matched by name the same way prices are matched today. No photo of a similar dish from somewhere else.
- **The top image of a stall is the shop's logo or banner when there is one** (the product owner's decision). On beFood this is the restaurant image. If a shop has none, the stall uses the photo of its first listed dish; if that is missing too, the drawing.

The photos belong to beFood or to the shops. This is acceptable for the course demonstration, in line with the demo-data rules already in `docs/demo-data/README.md`. Before a public launch each shop must give permission. `docs/roadmap.md` gets this as a "left" item beside opt-in (FR-35).

### 5.2 Data

Stalls and dishes are stored as JSON documents, so no database migration is needed. Both get an optional field:

```ts
interface Photo {
  src: string;        // large image: a path under /photos/ or an https address
  thumb?: string;     // small image; falls back to src
  width?: number;     // width of the large image in px; the Home hero only uses photos of 640 or more
  kind?: 'photo' | 'logo';   // a logo is shown whole on a plain ground, never cropped
  source: string;     // "beFood", "shop website", …
  sourceUrl?: string; // the page it was taken from
  fetchedOn: string;  // YYYY-MM-DD
}
```

`Stall.photo?: Photo` and `Dish.photo?: Photo`. The field passes through validation (`app/src/domain/validate.ts`), the snapshot and the editors. `art` stays as the fallback drawing.

### 5.3 Files, sizes and offline (my calls)

- A script, run by hand, reads a manifest of photo sources kept in `docs/demo-data/`, downloads each image and writes two WebP files per photo into `app/public/photos/`: a thumbnail about 240px on its long side and a large one about 800px. The files are committed. Nothing is fetched at build time or at run time from beFood.
- Source images vary from 512px to more than 4000px. An image smaller than 800px is kept at its own size and never enlarged.
- Thumbnails are part of the offline bundle, so lists show photos without a connection. Large images load when a Stall or Dish page is opened and are then kept on the phone. Offline, a page never opened before shows the thumbnail enlarged.
- Budget: all thumbnails together stay under 700 KB and a large image under 80 KB. The builder measures a first visit and one typical session against NFR-05 (2 MB). If the bundle cannot meet it, thumbnails also load on demand, and lists then show drawings offline for stalls not yet seen.
- Every image has a text alternative (the dish or stall name) and reserves its space, so the page does not jump while it loads.

### 5.4 Showing the source

- The Dish page and the Stall page show "Photo: {source}" on the image.
- Lists do not repeat the credit.
- The demo line ("Demo data · …") stays on demo Stall and Dish pages.

### 5.5 Back office

The stall editor and the dish editor get a "Photo" group: address of the image, source, date, and for a stall whether it is a logo. A preview shows the image. Clearing the address removes the photo. There is no upload.

## 6. Visual language

The idea comes from *STREETBITE — First Draft*: warm, friendly, one strong red, heavy headlines in Be Vietnam Pro, a compact greeting. The treatment is that of a food-ordering app.

### 6.1 Principles

- **Photo first.** Where a dish or stall appears, its photo is the largest thing.
- **White ground, quiet structure.** The page is white. Sections are separated by space, hairlines or a pale band, not by outlined cards. The black 1.5px outline is gone from cards, chips and inputs.
- **Shadow only on what floats**: the search field over the hero, the Stall summary card, the "View order" bar, round buttons on photos, sheets.
- **One red.** Red is for the primary action on a screen, the active tab and "Not for you". Green is for open and "Fits you", amber for "Ask first".
- **One short status line per stall** (§6.2).
- Radius about 12–16px on cards and images; chips and badges fully rounded.

Exact values are the builder's, starting from the mockup source (ink `#1C1C1A`, soft text `#73726C`, pale band `#F4F3EF`, hairline `#ECEBE6`, red `#CE221B`, green `#2A7A33` / `#1F5F27`, amber `#F0A800` on `#FBEFD0`) and adjusted until every text pair passes 4.5:1. Soft text on the pale band is close to the limit and must be checked.

**Sun mode** keeps its purpose: reading in direct sunlight. Pure black on white, darker red and green, tints become white, and the 2px outlines return on cards, chips and inputs because shadows and hairlines vanish in sunlight. Text over a photo sits on a solid dark panel instead of a gradient.

**Dark mode** (goal 8, added by the product owner; the details here are my calls):

- Settings gets "Appearance": System · Light · Dark. The default is System, which follows the phone.
- Dark mode has its own set of colour values for the same tokens: a near-black ground, raised surfaces one step lighter, light text, and red, green and amber adjusted to keep 4.5:1. Photos are not dimmed.
- Sun mode wins: while sun mode is on, the app is light and high-contrast whatever Appearance says.
- It applies to the visitor app, the vendor page and the back office. The vendor-facing area of V6 and V7 stays black on white in every mode, because the vendor must read it in daylight.
- The map keeps its normal tiles.
- A phone that used the app before this change keeps its language, text size, sun mode and "already welcomed" state; it starts on System.

### 6.2 Short status lines

Lists and the Stall summary use one short line. The rules that decide the state (`displayStatus`) do not change; only the wording does.

| State | English | Vietnamese |
|---|---|---|
| open | Open · updated {t} | Đang mở · cập nhật {t} |
| sold_out | Sold out · {t} | Hết hàng · {t} |
| closed | Closed today | Hôm nay nghỉ |
| may_be_sold_out | May be sold out | Có thể đã hết |
| usually_open | Usually open until {endsBy} | Thường mở đến {endsBy} |
| usually_open, sells until sold out | Usually open · until sold out | Thường mở · bán đến khi hết |
| usually_closed, before opening | Usually opens about {opens} | Thường mở khoảng {opens} |
| usually_closed, after closing | Usually closed now | Thường nghỉ giờ này |

"Usually" is what tells the visitor the stall has not confirmed today; the words "not confirmed today" are dropped from lists. The icons keep their shapes (filled dot, empty circle, clock, crossed bowl, moon), so a confirmed "Open" and an unconfirmed "Usually open" differ by shape and word, not only by colour. `docs/requirements/04-data-and-content-model.md` §3 is updated with this table.

### 6.3 Components

shadcn/ui supplies the base pieces: button, input, badge, tabs, sheet or drawer, dialog, accordion, table, sidebar, form fields, toggle group. StreetBite's own components are rebuilt on them and keep their names where they exist (`StallRow`, `DishCard`, `FitBadge`, `StatusLine`, `ConfirmBadge`, `BusyChart`, `BottomNav`, `Sheet`, `Stepper`, `VendorCard`, `StallMap`). New ones:

- **Photo**: image with fallback drawing, reserved space, optional credit.
- **HeroDish**: the Home hero.
- **StallSummary**: the card over the Stall cover.
- **MenuRow**: a dish on the Stall page with thumbnail and add button.
- **FactGrid**: the four facts on the Dish page.
- **OrderBar**: the "View order" bar.
- **AdminShell**: sidebar or top tabs around every back-office page.

## 7. Visitor screens

### 7.1 Navigation

- The bottom bar keeps its five items: Home · Explore · Order · Tour · Saved. **Order becomes an ordinary tab** with a count badge; the raised red disc is removed (my call).
- **OrderBar**: when the order has at least one item, a red bar "View order · {n} · {total}" floats above the bottom bar on Home, Explore, Stall and Saved, and opens the Order page. It is not shown on the Order page itself.
- **The Dish page has no bottom bar** (my call). It is a detail page with a back button, and its bottom edge holds the quantity stepper and "Add to order". This changes `03-information-architecture-and-screens.md` §2, which lists V4 among the screens with the bar.
- V6, V7 and first-launch V0 stay without the bar, as today.

### 7.2 Home (V1)

Top to bottom:

1. **Hero**: the photo of the first dish in "Good right now" that has a large photo. Over it: the place line ("Old Quarter, Hà Nội" and the offline line "{n} stalls · saved offline"), the Safety Profile chip, a link to Settings, a label ("Good right now · {meal}", from the time of day), the dish name, its stall, price and fit badge. Tapping the hero opens that dish. If no dish qualifies, or filters leave none, the hero is replaced by a plain header with the same place line, chip and Settings link.
2. **Search field**, overlapping the bottom of the hero; opens Explore with focus, as today.
3. **Filter chips**: Open now · Fits my diet · Under 50k, with the same rules as today. "Nearest" is not a chip here; sorting stays on Explore.
4. **More to try**: the rest of "Good right now" as square photo tiles with fit badge, name, stall and price.
5. **Open now · {n}**: stall rows for stalls that are open or usually open now.
6. **Not open now · {n}**: every other stall, in the same row layout with the photo dimmed. Hidden while the "Open now" filter is on.
7. Links to the Guide and the Tour, as two quiet rows.

Inside each group the stalls keep the rotating fair order. The time-of-day greeting sentence is no longer shown; the hero label carries the meal.

A **stall row** shows: thumbnail; name; kind and price range (lowest to highest price of its listed dishes); the short status line; then stall number and address, and the distance only when the visitor's location is known.

The stale-data line ("Offline · showing what we knew at …") stays, directly under the hero.

### 7.3 Explore (V2)

Same search, chips, List/Map switch and Fair order/Nearest sort as today, in the new style. The list uses the same stall rows and the same two groups; with a search typed it shows dishes as rows with thumbnails. The map keeps its behaviour; the stall shown for a tapped pin is a stall row.

### 7.4 Stall (V3)

1. **Cover**: the stall's photo (logo or banner first, §5.1), with round buttons on it: back on the left, Save and Share on the right. A logo is shown whole on a plain ground.
2. **StallSummary**, overlapping the cover: name; "Stall #{n} · {kind}"; the short status line; then up to three facts side by side:
   - price range, always;
   - distance and walking time, only when the location is known;
   - busy hours ("Quiet now · busy 12–13h" or "Busy now · quieter after 13:00"), only when the stall has busy hours recorded.
3. **Where**: address or landmark text with a **Directions** button (opens Maps, online only, as "Open in Maps" does today).
4. **Tabs** that scroll to sections of the same page: Menu · Good to know · Map.
   - **Menu**: MenuRows with name, English description, price, fit badge, thumbnail, and a round **+** that adds one of that dish to the order with the same rules as "Add to order" today (the warning sheet, the replace-order sheet). A dish that is "Not for you" has no +. Tapping the row opens the Dish page.
   - **Good to know**: the usual-hours sentence, the busy-hours chart when there is data, cash only, extra charges, the photo-consent line, the data-confirmed date, the demo line.
   - **Map**: the mini map and walking route, as today.
5. **Report wrong information** as a text link at the end of the page.

The four stacked buttons are gone: Save and Share are on the cover, Directions sits with the address, Report is a link.

### 7.5 Dish (V4)

1. **Photo**, full width, with back button and credit. Tapping does nothing more; the "load photo on tap" step is removed because large photos load with the page.
2. Vietnamese name; "Say it: …" and the stall name (a link to the stall); English description.
3. Price, with its source and date on the same line in small text.
4. **Fit panel**: one tinted block with the fit label, its reason, the confirmation badge or "Not confirmed by this stall", and, when the label is "Ask first", the **Ask the vendor** button.
5. **FactGrid**: four tiles — fish sauce, broth, spice, contains. "May contain" follows as one line under the grid when it is not empty.
6. The lunar-day availability note, when it applies.
7. **Ingredients** and **How to eat** as collapsible sections, closed at first. Ingredients keep the Vietnamese name with its English gloss.
8. Report wrong information, as a text link.
9. **Pinned at the bottom**: quantity stepper and "Add to order · {price}". For a dish that is "Not for you" the bar says so and links to "Find another dish" instead.

### 7.6 The other visitor screens

No new arrangement was drawn for these. They are rebuilt in the same language, with the same content and behaviour as today:

- **Order (V5)**: lines with thumbnail, name, stepper and option chips; total and the cash note; "Show to vendor" pinned at the bottom.
- **Vendor card (V6) and diet card (V7)**: layout unchanged. They stay plain, very large and without photos, because the vendor must read them at a glance. Only tokens change.
- **Welcome / Safety Profile (V0), Tour (V8, V9), Saved (V10), Guide (V11), Settings (V12), Report sheet (V13), Not found, first-load and error states**: same content, new components. Saved uses stall rows. Empty states get a short line and one action.

## 8. Back office and vendor page

- **AdminShell.** From about 900px wide: a fixed sidebar with StreetBite, "Hội ẩm thực phường", then Quán · Góp ý sửa · Đặt tour · Zalo (giả lập) · Công cụ, with a count on Góp ý sửa and Đặt tour when something is pending, and Đăng xuất at the bottom. Below that width: a page title with a row of tabs under it, scrolling sideways if needed.
- **Stalls (A1).** Four summary tiles, computed from data the page already has: stalls shown to visitors; open now (open or usually open); stalls whose data needs checking (confirmed more than 30 days ago); pending items (pending corrections plus pending tour requests). Then, on a wide screen, a table: number, stall with thumbnail, what visitors see now, last vendor message, data confirmation with "Cần kiểm tra", and Sửa. On a phone the same rows are cards and a tap opens the editor. Sorting stays oldest confirmation first. "+ Thêm quán" sits in the page header.
- **Corrections (A2), Tour requests (A3), Zalo (A6), Tools (A7), Sign-in (A0).** Same content and actions as today, in the shell. Items are cards; on a wide screen they may sit in two columns.
- **Editors (A4, A5).** Same fields plus the Photo group (§5.5). Two columns on a wide screen, one on a phone. The save button stays reachable without scrolling to the end.
- **Vendor page (VD1).** New colours and type only. The big 1 · 2 · 3 keys and the layout stay, because vendors use it with busy hands.

The back office stays Vietnamese only.

## 9. How it is built

Decided by the product owner: Tailwind CSS and shadcn/ui, and the whole interface rebuilt on them. The rest of this section is my call unless marked.

- Tailwind is added through its Vite plugin. shadcn/ui components are added with its CLI into the repository. The builder checks the current documentation of both against React 19, Vite 8 and TypeScript 7 before installing, and copies components by hand if the CLI does not fit.
- One theme file defines the colours, radii and type as CSS variables, with the overrides for `[data-sun="true"]`. Text size keeps scaling the root font size, so sizes stay in `rem`.
- The plain-CSS files (`tokens.css`, `base.css`, `ui.css`, `visitor.css`, `admin.css`, `vendor.css`, `BottomNav.css`, `VendorCard.css`) are removed as their screens move over. `StallMap.css` may stay for Leaflet.
- `lucide-react` stays the icon set.
- Work happens on a branch `redesign`, in this order, each step leaving the app working and the tests green:
  1. Tailwind, shadcn/ui, the theme, and the shared components.
  2. Photos: the field, the script, the files, the editors.
  3. Home, Explore, Stall, Dish, with the navigation changes.
  4. The other visitor screens.
  5. Back office and vendor page.
  6. Documents and screenshots.
- The branch is deployed to a preview address for the product owner to look at. The demo data in the shared database only gains photos when the seed is applied again, which resets live data; that reset, the merge into `main` and the production deployment each wait for the product owner's go-ahead.

### Tests

- Unit and component tests are updated with the components. The domain tests are untouched except for the status lines and the photo field.
- The end-to-end scenarios keep proving the same behaviour, with selectors updated. The accessibility (axe) checks run on every visitor screen in light, dark and sun mode, and on the vendor page and back office. Layout checks run at 390 × 844 and, for the back office, also at a wide size.
- New checks: a dish and a stall without a photo show the drawing; lists show photos offline; at the "larger" text size nothing on Home, Stall or Dish is cut off or overlaps; the + on a menu row follows the same rules as "Add to order".
- The test fixtures (8 fictional stalls) get a few photos of their own so both paths are covered. These are local test images, not beFood's.

### Documents

Updated as part of the work: `docs/requirements/05-design-system.md` (rewritten for the new language and library), `03-information-architecture-and-screens.md` (navigation, V1, V3, V4, A1), `04-data-and-content-model.md` (short status lines, the photo field), `docs/demo-data/README.md` (photo sources and rules), `docs/roadmap.md` (photo permission before launch), `README.md` (how it is built), and the screenshots in `app/e2e/screenshots/` on request.

## 10. Left to the builder

- Exact colour, spacing, radius and type values, within §6 and the contrast rule.
- Which shadcn/ui components to use for each piece, and whether the report and warning sheets are drawers or dialogs.
- The image tool for the photo script, the manifest's format, and file names.
- How the hero and photo overlays are made readable in sun mode and at large text sizes.
- The layout of the screens in §7.6 and the back-office pages other than A1, within the same language.
- The wording of new interface text in both languages, in the voice of `05-design-system.md` §6.
- The breakpoint for the back-office sidebar and whether the visitor app is centred in a phone-width column on a wide screen (today it is a phone layout only; it should not stretch).
