# StreetBite — Design System

Version 0.3 · 2026-11-24. Rewritten for the redesign (`docs/superpowers/specs/2026-11-24-streetbite-redesign-design.md`). Version 0.2 described the prototype's look: cream surfaces, a 1.5px dark outline on every card, and drawings in place of photos.

The idea still comes from *STREETBITE — First Draft*: warm, friendly, one strong red, heavy headlines in Be Vietnam Pro. The treatment is now that of a food-ordering app: the photo leads, the ground is white, and structure is quiet.

## 1. Principles

- **Photo first.** Where a dish or a stall appears, its photo is the largest thing. A flat drawing stands in when there is no photo or it does not load.
- **White ground, quiet structure.** Sections are separated by space, a hairline or a pale band. Cards, chips and inputs have no dark outline.
- **Shadow only on what floats**: the search field over the Home hero, the Stall summary card, the "View order" bar, the round buttons on a photo, sheets.
- **One red.** Red is the primary action of a screen, the current tab and "Not for you". Green is open and "Fits you"; amber is "Ask first".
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
| `foreground` | `#1C1C1A` | `#F5F4F0` | `#000000` | Text |
| `card` | `#FFFFFF` | `#2A2A2D` | `#FFFFFF` | Raised surfaces: summary card, sheets, bars |
| `band` | `#F4F3EF` | `#252527` | `#FFFFFF` | Pale band: chips, fact tiles, quiet panels, the back office's ground |
| `muted-foreground` | `#6B6A64` | `#BEBCB5` | `#333333` | Secondary text |
| `border` | `#ECEBE6` | `#434347` | `#000000` | Hairlines |
| `input` | `#C9C8C1` | `#707076` | `#000000` | Borders of inputs and secondary buttons |
| `primary` | `#CE221B` | `#FF7A6E` | `#B01C15` | Primary button, current tab, "Not for you" |
| `primary-foreground` | `#FFFFFF` | `#1A0503` | `#FFFFFF` | Text on `primary` |
| `danger-tint` | `#FBE9E7` | `#4A211D` | `#FFFFFF` | Ground of "Not for you" |
| `ok` | `#1F5F27` | `#7DD887` | `#1F5F27` | Open, "Fits you" (text and icons) |
| `ok-solid` / `-foreground` | `#2A7A33` / `#FFFFFF` | `#7DD887` / `#06210A` | `#1F5F27` / `#FFFFFF` | Green fills: vendor "Có", the sun-mode switch |
| `ok-tint` | `#E3F0E4` | `#213F26` | `#FFFFFF` | Ground of "Fits you" |
| `warn` / `-foreground` | `#F0A800` / `#1C1C1A` | same | same | The "?" disc of "Ask first" |
| `warn-tint` | `#FBEFD0` | `#4A3C12` | `#FFFFFF` | Ground of "Ask first", the stale-data line |
| `art` | `#F9E3C4` | `#4A3D2B` | `#FFFFFF` | Ground of a drawing |
| `overlay` / `-foreground` | `#000000` / `#FFFFFF` | same | same | Behind text on a photo: a gradient, or a solid panel in sun mode |
| `paper` / `paper-ink` | `#FFFFFF` / `#000000` | same | same | The pages shown to a vendor (V6, V7) |

Dark mode is a dark grey, not black: the page, the raised surfaces and the hairlines are each a clear step apart, so the screen stays easy to read. In dark mode the red is lighter and carries dark text: white on red and red on near-black cannot both reach 4.5:1.

**Contrast** (text on ground; the test `app/src/styles/theme.test.ts` fails the build of any pair under 4.5:1):

| Pair | Light | Dark | Sun |
|---|---|---|---|
| `foreground` on `background` | 17.1 | 15.5 | 21.0 |
| `muted-foreground` on `background` | 5.4 | 9.0 | 12.6 |
| `muted-foreground` on `band` | 4.9 | 8.1 | 12.6 |
| `primary-foreground` on `primary` | 5.4 | 7.7 | 6.9 |
| `primary` on `background` | 5.4 | 6.7 | 6.9 |
| `primary` on `danger-tint` | 4.6 | 5.4 | 6.9 |
| `ok` on `background` | 7.7 | 9.8 | 7.7 |
| `ok` on `ok-tint` | 6.6 | 6.7 | 7.7 |
| `ok-solid-foreground` on `ok-solid` | 5.3 | 9.8 | 7.7 |
| `warn-foreground` on `warn` | 8.4 | 8.4 | 8.4 |
| `foreground` on `warn-tint` | 14.9 | 9.8 | 21.0 |

## 4. Type, shape and spacing

- **Be Vietnam Pro** (400, 500, 700, 800), bundled with the app so it works offline; fallback `system-ui, sans-serif`. It covers Vietnamese diacritics properly, which matters most on the vendor's card.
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
| Vendor card: dish lines | 56 / 60 | 800 |
| Vendor card: greeting, notes | 36 / 42 | 700 |
| Vendor card: warnings, thanks | 24 / 30 | 500–800 |

- Radius: 12–16px on cards and photos; chips, badges and round buttons fully rounded.
- Screen padding 16px. The visitor app is a column at most 480px wide, centred on a wide screen.
- Minimum touch target 44 × 44 (NFR-02). A screen's main action sits at the bottom, within reach.
- The bottom bar is 56px plus the safe-area inset. Whatever is pinned at the bottom is announced to the page through `--bottom-space`, so no screen's last content hides behind it.

## 5. Components

Base pieces from shadcn/ui (`app/src/components/ui/`): button, input, textarea, label, badge, tabs, accordion, switch, checkbox, select, toggle group, table, dialog.

StreetBite's own (`app/src/ui/`, and `app/src/screens/admin/` for the back office):

| Component | Notes |
|---|---|
| **Button**, **ButtonLink** | `primary` (red fill), `secondary` (surface with a border), `ok` (green fill, vendor "Có"), `danger-outline` (red border, vendor "Hết món"), `ghost`, `link` (underlined text). One primary action per screen. |
| **Chip**, **RadioPill**, **CheckPill** | Pill toggles on the pale band. On: dark fill with a tick, so the state never relies on colour. Labels wrap at large text sizes. |
| **FilterBar** | Home and Explore. A "Filters" button (bordered pill with a sliders icon, "Filters · n", accessible name "Filters, n on") that opens the filter sheet; then one dark chip with a cross per filter that is on (accessible name "Remove filter: …"; a tap turns it off); "Open now" and "Fits my diet" stay as plain Chips while they are off. Under the bar, once the sheet is closed, the line that says the app is finding the location or could not get it. Wraps onto more lines. |
| **FilterSheet** | Inside FilterBar, on **Sheet** with a footer. Six `fieldset`s, each with a `legend` heading and a hairline above: Open, My diet, Price of a dish, Kind of food, Distance, Order of the list. Single choices are RadioPills (Any first), multiple choices CheckPills. The footer stays in view while the sections scroll: "Clear all" (secondary) and "Show {n} stalls" (primary, closes the sheet). Nothing in it sorts by popularity, rating or price. |
| **Photo** | A photo in a box of fixed size. Lists use the thumbnail. A cover shows the thumbnail at once and swaps to the large image when it has loaded. If nothing loads, the drawing shows: never a broken picture. A logo is shown whole; any other photo fills the box. Can carry the credit "Photo: {source}". |
| **DishArt** | The flat drawing (bowl, baguette, glass, plate) on the `art` ground. |
| **FitBadge**, **FitPill** | Icon and words: tick "Fits you" (green tint), "?" disc "Ask first" (amber tint), cross "Not for you" (red tint). On a photo it is a plain white pill. |
| **StatusLine** | One short line (doc 04 §3). The icon's shape says the state: filled dot (open, confirmed today), empty circle (usually open), clock (may be sold out), crossed utensils (sold out), moon (closed). |
| **StallRow** | Photo, name, kind and price range, status line, then number and place; the distance only when the visitor's location is known. Dimmed photo when not open. |
| **StallGroups** | Two labelled groups, "Open now · n" and "Not open now · n", each in the order it was given. |
| **DishTile**, **DishCard** | A dish as a square photo tile with its fit label on the photo; as a row in search results. |
| **HeroDish** | Home's top: a dish photo across the screen with the meal of the hour, the dish, its stall, price and fit. |
| **StallSummary** | The card over a stall's cover: name, number and kind, status line, and up to three facts (price range, walk, how busy). |
| **MenuRow** | A dish on a stall's menu with a round + that adds one to the order. A dish that is "Not for you" has no +. |
| **FactGrid** | Four tiles on the Dish page: fish sauce, broth, spice, contains. |
| **OrderBar** | "View order · n · total", floating above the bottom bar while the order has something in it. |
| **BottomNav** | Five equal tabs; Order carries a count badge. The current tab is red and bold. |
| **Sheet** | A bottom sheet with a grab handle, a title and a close button; a modal dialog that keeps focus inside. Its content scrolls while the title and close button stay in view; an optional footer stays in view below it. |
| **GuideSheet** | V11 "How to eat at a stall": a Sheet with the numbered "At the stall" steps and the tips under Ordering, Eating, Paying and Being a good guest, in the visitor's language (quoted Vietnamese marked `lang="vi"`). Rendered once, in App; opened from Home's quiet row and from V6 after "Có". It follows the normal mode even over the always-light V6. |
| **Stepper** | − value + with 44px round buttons. |
| **SayButton** | "Listen" / "Nghe" with a speaker icon (a square and "Stop" while it plays; a second tap stops). Accessible name "Listen to {name}"; `aria-pressed` while playing. Plays `/api/say?q=…` (Google Translate's voice through our server), else the phone's Vietnamese voice; when neither is possible it is disabled with "Needs a connection" beside it. On the dish page (V4) and the order page (V5); not on the vendor card (V6/VD1), which stays plain black on white. |
| **BusyChart** | One bar per hour; busy hours in red. Has a text alternative. Shown only when the stall has busy hours. |
| **ConfirmBadge**, **DemoLine**, **StaleLine** | Who confirmed a dish, without a date; when the confirmation is more than 180 days old it turns amber and shows the date ("Last confirmed {date} · may have changed, ask the vendor"); "Ingredients follow the usual recipe · not yet confirmed by this stall" on a stall or dish that is not confirmed; "Offline · showing what we knew at …". |
| **VendorCard** | The card a vendor reads (V6, V7). Very large Vietnamese text, no photo, no decoration, a firm black frame; the warning is a solid red panel. **Its whole page is black on white in every mode**, dark included: it is read in daylight, and a white card on a dark page is hard on the eye. Rotates 180° on request. |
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
