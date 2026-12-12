# StreetBite — Design System

Version 0.4 · 2026-12-10: colours, buttons, tab bar, "View order" bar and vendor card follow the Figma "Redesign v2" (chili red, cream, amber; values below are those of `theme.css`). Version 0.3 · 2026-11-24. Rewritten for the redesign (`docs/superpowers/specs/2026-11-24-streetbite-redesign-design.md`). Version 0.2 described the prototype's look: cream surfaces, a 1.5px dark outline on every card, and drawings in place of photos.

The idea still comes from *STREETBITE — First Draft*: warm, friendly, one strong red, heavy headlines in Be Vietnam Pro. The treatment is now that of a food-ordering app: the photo leads, the ground is white, and structure is quiet.

## 1. Principles

- **Photo first.** Where a dish or a stall appears, its photo is the largest thing. A flat drawing stands in when there is no photo or it does not load.
- **White ground, quiet structure.** Sections are separated by space, a hairline or a pale band. Cards, chips and inputs have no dark outline.
- **Shadow only on what floats**: the Stall summary card, the "View order" bar, the round buttons on a photo, sheets.
- **One red family.** Chili red is the primary action of a screen and the tab bar (the current tab is a cream pill on it); the deeper `primary` red marks "Not for you". Green is open and "Fits you"; amber is "Ask first".
- **One short status line per stall** (doc 04 §3).
- **Colour never carries meaning alone** (NFR-03): status and fit always pair an icon and a word.
- **Only what the app knows is shown**: no distance without the visitor's location, no busy hours for a stall that has none recorded.
- **No ranking.** There are no stars, ratings, promotions or "popular" labels. Stalls appear in the fair rotating order, in two groups: open now, then the rest.

## 2. How it is built

- **Tailwind CSS 4** for every style, through utility classes in the components.
- **shadcn/ui** (on Radix primitives) for the base pieces. Their source is in the repository, in `app/src/components/ui/`, restyled to this system. StreetBite's own components are in `app/src/ui/`.
- **One theme file**, `app/src/styles/theme.css`, holds every colour, radius and type token as a CSS variable, for the three modes. No component names a colour value of its own, with two exceptions that must look the same in every mode: the pages shown to a vendor (§5) and what is drawn on the map (pins, the route, its start), whose tiles are always light.
- Icons: Lucide, outline, 14–24px.

## 3. Colour tokens

Three modes share the same token names.

- **Light** is the default.
- **Dark** is the class `dark` on the root. Settings → Appearance offers System (the default, which follows the phone), Light and Dark.
- **Sun** is `data-sun="true"` on the root, for reading in direct sunlight: pure black on white, tints become white, and a 2px black outline returns on cards, chips and inputs, because shadows and hairlines vanish in sunlight. **Sun mode wins**: while it is on, the app is light whatever Appearance says.

| Token | Light | Dark | Sun | Use |
|---|---|---|---|---|
| `background` | `#FFFFFF` | `#1C1C1E` | `#FFFFFF` | The page |
| `foreground` | `#1B1B1B` | `#F5F4F0` | `#000000` | Text |
| `card` | `#FFFFFF` | `#2A2A2D` | `#FFFFFF` | Raised surfaces: summary card, sheets |
| `band` | `#F5F3EE` | `#252527` | `#FFFFFF` | Pale band: chips, fact tiles, quiet panels, the search field, the back office's ground |
| `muted-foreground` | `#55524C` | `#BEBCB5` | `#333333` | Secondary text |
| `border` | `#ECE9E2` | `#434347` | `#000000` | Hairlines |
| `input` | `#C9C8C1` | `#707076` | `#000000` | Borders of inputs |
| `primary` / `-press` | `#D21F14` / `#B3170D` | `#FF7A6E` / `#FF978D` | `#B01C15` / `#8E150F` | Red text and icons, "Not for you", the back office's main buttons |
| `primary-foreground` | `#FFFFFF` | `#1A0503` | `#FFFFFF` | Text on `primary` |
| `danger-tint` | `#FBE9E7` | `#4A211D` | `#FFFFFF` | Ground of "Not for you" |
| `chili` / `-foreground` | `#D63A1E` / `#FFFFFF` | `#FF7A6E` / `#1A0503` | `#B01C15` / `#FFFFFF` | Primary button, the vendor card's warning panel, Welcome's main action |
| `chili-soft` / `chili-strong` | `#FFE3D8` / `#A8321C` | `#4A211D` / `#FF978D` | `#FFFFFF` / `#B01C15` | The "soft" button (and `danger-outline`): pale red ground, deep red text |
| `nav` / `-foreground` | `#D63A1E` / `#FFFFFF` | same | `#B01C15` / `#FFFFFF` | The tab bar, red in every mode |
| `cream` / `nav-active-foreground` | `#FFF3D1` / `#A8321C` | same | same | The current tab's pill and the Order badge |
| `night` / `-foreground` | `#1F1410` / `#FFFFFF` | same | same | Bars that stay dark in every mode: the "View order" bar, the vendor card's top bar |
| `amber` | `#F6C343` | same | same | The total on the "View order" bar |
| `ink` / `-foreground` | `#1F1410` / `#FFFFFF` | `#F5F4F0` / `#1B1B1B` | `#000000` / `#FFFFFF` | The "dark" button, the round + on a menu row, chips that are on |
| `ok` | `#17622F` | `#7DD887` | `#1F5F27` | Open, "Fits you" (text and icons) |
| `ok-solid` / `-foreground` | `#17622F` / `#FFFFFF` | `#7DD887` / `#06210A` | `#1F5F27` / `#FFFFFF` | Green fills: vendor "Có", the sun-mode switch |
| `ok-tint` | `#E4F2E6` | `#213F26` | `#FFFFFF` | Ground of "Fits you" and of an open status card |
| `warn` / `-foreground` | `#FFC529` / `#1B1B1B` | `#F0A800` / `#1B1B1B` | `#FFC529` / `#1B1B1B` | The "?" disc of "Ask first" |
| `warn-tint` | `#FFF1C7` | `#4A3C12` | `#FFFFFF` | Ground of "Ask first", the stale-data line |
| `pop` / `pop-tint` | `#FFC529` / `#FFF1C7` | `#FFC529` / `#4A3C12` | `#FFFFFF` / `#FFFFFF` | Turmeric yellow: the Home hero card, the chosen kind of food, busy hours |
| `art` | `#FFE9A8` | `#4A3D2B` | `#FFFFFF` | Ground of a drawing |
| `overlay` / `-foreground` | `#000000` / `#FFFFFF` | same | same | Behind text on a photo: a gradient, or a solid panel in sun mode |
| `paper` / `paper-ink` | `#FFFFFF` / `#000000` | same | same | The pages shown to a vendor (V6, V7); the `.paper` class pins them to light values |

Dark mode is a dark grey, not black: the page, the raised surfaces and the hairlines are each a clear step apart, so the screen stays easy to read. In dark mode the red is lighter and carries dark text: white on red and red on near-black cannot both reach 4.5:1.

**Contrast** (text on ground; the test `app/src/styles/theme.test.ts` fails the build of any pair under 4.5:1):

| Pair | Light | Dark | Sun |
|---|---|---|---|
| `foreground` on `background` | 17.2 | 15.5 | 21.0 |
| `muted-foreground` on `background` | 7.8 | 9.0 | 12.6 |
| `muted-foreground` on `band` | 7.0 | 8.1 | 12.6 |
| `primary-foreground` on `primary` | 5.3 | 7.7 | 6.9 |
| `primary` on `background` | 5.3 | 6.7 | 6.9 |
| `primary` on `danger-tint` | 4.5 | 5.4 | 6.9 |
| `chili-foreground` on `chili` | 4.7 | 7.7 | 6.9 |
| `chili-strong` on `chili-soft` | 5.5 | 6.6 | 6.9 |
| `nav-foreground` on `nav` | 4.7 | 4.7 | 6.9 |
| `nav-active-foreground` on `cream` | 6.1 | 6.1 | 6.1 |
| `amber` on `night` | 11.0 | 11.0 | 11.0 |
| `ink-foreground` on `ink` | 18.0 | 15.7 | 21.0 |
| `ok` on `background` | 7.4 | 9.8 | 7.7 |
| `ok` on `ok-tint` | 6.4 | 6.7 | 7.7 |
| `ok-solid-foreground` on `ok-solid` | 7.4 | 9.8 | 7.7 |
| `warn-foreground` on `warn` | 10.9 | 8.5 | 10.9 |
| `foreground` on `warn-tint` | 15.3 | 9.8 | 21.0 |

The test checks a few more pairs (text on `card`, `ok-tint` and `danger-tint`, `pop`, `overlay`, `night`).

## 4. Type, shape and spacing

- **Be Vietnam Pro** (400, 500, 700, 800, 900), bundled with the app so it works offline; fallback `system-ui, sans-serif`. It covers Vietnamese diacritics properly, which matters most on the vendor's card.
- Sizes are in `rem`. The text-size setting scales the root: Normal 100%, Large 115%, Larger 130%. Text wraps; nothing is cut off with an ellipsis.

| Use | Size / line | Weight |
|---|---|---|
| Dish name on its page, screen titles | 22–28 / tight | 800 |
| Hero dish name | 26 / tight | 800 |
| Section headings | 18 / 24 | 800 |
| Body | 16 / 24 | 400 |
| Row titles | 15 / 20 | 700 |
| Row details, status line, captions | 13–14 / 20 | 400–600 |
| Tab labels, badges, credits | 11–12 / 16 | 600–700 |
| Vendor card: dish lines | 36 / 44 | 800 |
| Vendor card: greeting, option notes | 20 / 28 | 700 |
| Vendor card: warning title / body | 26 / 32 · 16 / 24 | 900 · 600 |
| Vendor card: "Cháu ăn chay" / diet and note lines | 24 / 32 · 18 / 28 | 900 · 700 |
| Vendor card: question, answer buttons | 18 / 28 · 28 / 36 | 700 · 800 |

- Radius: 12–16px on cards and photos; chips, badges and round buttons fully rounded.
- Screen padding 16px. The visitor app is a column at most 480px wide, centred on a wide screen; from 700px wide (not the back office, not with `?frame=off`) it is shown in a phone frame (`app/src/ui/DeviceFrame.tsx`, models in `phoneModels.ts`), whose status bar height reaches the page as `--safe-top`.
- Minimum touch target 44 × 44 (NFR-02). A screen's main action sits at the bottom, within reach.
- The bottom bar (tab bar) is 70px plus the safe-area inset, with rounded top corners; the "View order" bar floats 8px above it. Whatever is pinned at the bottom is announced to the page through `--bottom-space`, so no screen's last content hides behind it.

## 5. Components

Base pieces from shadcn/ui (`app/src/components/ui/`): button, input, textarea, label, badge, tabs, accordion, switch, checkbox, select, toggle group, table, dialog.

StreetBite's own (`app/src/ui/`, and `app/src/screens/admin/` for the back office):

| Component | Notes |
|---|---|
| **Button**, **ButtonLink** | The four looks of the design: `primary` (chili fill), `dark` (`ink` fill), `soft` (`chili-soft` ground, `chili-strong` text) and `secondary` (outline: surface with a 1.5px border); plus `ok` (green fill, vendor "Có"), `danger-outline` (same look as `soft`; destructive actions such as "Từ chối", "Clear this phone's data"), `ghost`, `link` (underlined text). Sizes: L 56px high, 16px bold (`default`, `lg`); S 44px, 13px semibold (`sm`). One primary action per screen. |
| **Chip**, **RadioPill**, **CheckPill** | Pill toggles on the pale band. On: dark fill with a tick, so the state never relies on colour. Labels wrap at large text sizes. |
| **FilterBar** | Home and Explore. A "Filters" button (bordered pill with a sliders icon, "Filters · n", accessible name "Filters, n on") that opens the filter sheet; then one dark chip with a cross per filter that is on (accessible name "Remove filter: …"; a tap turns it off); "Open now" and "Fits my diet" stay as plain Chips while they are off. Under the bar, once the sheet is closed, the line that says the app is finding the location or could not get it. Wraps onto more lines. |
| **FilterSheet** | Inside FilterBar, on **Sheet** with a footer. Six `fieldset`s, each with a `legend` heading and a hairline above: Open, My diet, Price of a dish, Kind of food, Distance, Order of the list. Single choices are RadioPills (Any first), multiple choices CheckPills. The footer stays in view while the sections scroll: "Clear all" (secondary) and "Show {n} stalls" (primary, closes the sheet). Nothing in it sorts by popularity, rating or price. |
| **Photo** | A photo in a box of fixed size. Lists use the thumbnail. A cover shows the thumbnail at once and swaps to the large image when it has loaded. If nothing loads, the drawing shows: never a broken picture. A logo is shown whole; any other photo fills the box. Can carry the credit "Photo: {source}". |
| **DishArt** | The flat drawing (bowl, baguette, glass, plate) on the `art` ground. |
| **FitBadge**, **FitPill** | Icon and words: tick "Fits you" (green tint), "?" disc "Ask first" (amber tint), cross "Not for you" (red tint). On a photo it is a plain white pill. |
| **StatusLine** | One short line (doc 04 §3). The icon's shape says the state: filled dot (open, confirmed today), empty circle (usually open), clock (may be sold out), crossed utensils (sold out), moon (closed). |
| **StallRow** | Photo, name, kind and price range, status line, then number and place; the distance only when the visitor's location is known. Dimmed photo when not open. On Home (`variant="home"`): the kind under the name, no price and no address. |
| **StallGroups** | Two labelled groups, "Open now · n" and "Not open now · n", each in the order it was given. |
| **DishTile**, **DishCard** | A dish as a square photo tile with its fit label on the photo; as a row in search results. |
| **HeroDish** | On Home under the kinds of food: a turmeric-yellow card with the dish on a round plate that spills off its right edge, the meal of the hour ("Good right now · lunch"), the dish, its stall, price and fit. The whole card opens the dish. |
| **StallSummary** | The card over a stall's cover: name, number and kind, status line, and up to three facts (price range, walk, how busy). |
| **MenuRow** | A dish on a stall's menu: name, one line of description with the price, fit label, photo, and a round dark + that adds one to the order through the same warnings as "Add to order" (a dish that is "Not for you" first asks "Add this dish anyway?"). |
| **FactGrid** | Four tiles on the Dish page: fish sauce, broth, spice, contains. |
| **OrderBar** | A dark (`night`) pill with a red receipt icon, "View order · n dishes" and the total in amber, floating above the tab bar while the order has something in it. |
| **BottomNav** | A red bar (`nav`) with rounded top corners and five tabs with StreetBite's own icons (`NavIcons.tsx`): white icons and labels; the current tab's icon sits in a cream pill in deep red. Order carries a cream count badge. |
| **Sheet** | A bottom sheet with a grab handle, a title and a close button; a modal dialog that keeps focus inside. Its content scrolls while the title and close button stay in view; an optional footer stays in view below it. |
| **GuideSheet** | V11 "How to eat at a stall": a Sheet with the numbered "At the stall" steps and the tips under Ordering, Eating, Paying and Being a good guest, in the visitor's language (quoted Vietnamese marked `lang="vi"`). Rendered once, in App; opened from Home's quiet row and from V6 after "Có". It follows the normal mode even over the always-light V6. |
| **Phrasebook** | "Useful phrases": five groups of short Vietnamese sentences (`data/phrases.ts`), each as a row with the sentence in 20px extra-bold (`lang="vi"` in the English interface), its English meaning below (English interface only) and a SayButton. Used inside GuideSheet (headings h4) and in a Sheet opened from V6 (headings h3). Opening it online fetches every recording once (`lib/keepSay.ts`) so the service worker keeps them. |
| **Stepper** | − value + with 44px round buttons. |
| **SayButton** | "Listen" / "Nghe" with a speaker icon (a square and "Stop" while it plays; a second tap stops). Accessible name "Listen to {name}"; `aria-pressed` while playing. Plays `/api/say?q=…` (Google Translate's voice through our server), else the phone's Vietnamese voice; when neither is possible it is disabled with "Needs a connection" beside it. On the dish page (V4), on the vendor card (V6, as "Nghe câu gọi món" in plain black and white) and beside each phrase of the Phrasebook; not on the order page (V5). |
| **BusyChart** | One rounded bar per hour in three heights (quiet grey, busy yellow, busiest red) and "Quietest {t}". Has a text alternative. Shown only when the stall has busy hours. |
| **ConfirmBadge**, **DemoLine**, **StaleLine** | Who confirmed a dish, without a date; when the confirmation is more than 180 days old it turns amber and shows the date ("Last confirmed {date} · may have changed, ask the vendor"); "Ingredients follow the usual recipe · not yet confirmed by this stall" on a stall or dish that is not confirmed; "Offline · showing what we knew at …". |
| **VendorCard** | The card a vendor reads (V6, V7). Large Vietnamese text on white, no photo, no decoration, no frame; each allergy is a solid chili panel with a white warning disc. A dark top bar holds Close and the stall's name. **Its whole page is black on white in every mode**, dark included: it is read in daylight, and a white card on a dark page is hard on the eye. Rotates 180° on request. |
| **StallMap** | The Leaflet map, drawn from our own vector tiles of Hà Nội (`protomaps-leaflet`; flavor light, dark, or white in sun mode) with OpenStreetMap raster tiles outside that area, with numbered pins that carry the status icon. A walking route is a red line with a named dot where it starts ("You are here"; with no location there is no route) and a dashed line from the street to the stall's pin. |
| **AdminShell** | The frame of the back office: a sidebar from 900px wide, a row of tabs below that. |
| **PhotoFields** | The "Ảnh" group of the stall and dish editors: "Tải ảnh lên" (file input, camera on phones, or drop; shrunk in the browser to 240 px and 800 px, progress and result in a `role="status"` line, errors in `role="alert"`), then the typed address, source, page and date. |

## 6. Accessibility checklist

- Contrast at least 4.5:1 for text in light, dark and sun mode; checked for every pair in §3 by a unit test, and on every screen in every mode by the end-to-end tests (axe).
- Every control is reachable and usable by keyboard and screen reader; icon-only buttons have accessible names.
- Status and fit are exposed as text, never as colour or a `title` attribute.
- Vietnamese fragments inside English screens carry `lang="vi"`.
- Every photo has a text alternative (the dish or stall name) and reserves its space, so the page does not jump while it loads.
- At the "Larger" text size nothing is clipped, overlaps or scrolls sideways.
- Motion: the 180° card flip, the sheet, the accordion; all respect "reduce motion".
- No sound is required for any task (NFR-04).

## 7. Voice

- Visitor text: plain, calm, second person. No project words: a visitor never reads "demo data", "fixture" or "seed"; the app says what the fact is ("not yet confirmed by this stall"), and says it once on a screen.
- Every step ends with what to do next: after the vendor answers "Có", the page says to take a seat and when to pay, and offers to finish. Say what is known and how fresh it is; never promise ("Usually open until 21:00", not "Open until 21:00").
- Vendor and association text: short everyday Vietnamese, the words vendors use ("mở hàng", "hết hàng", "nghỉ").
- Vietnamese dish and stall names are never translated; an English description sits beside them.
