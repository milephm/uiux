# StreetBite — Roadmap: prototype to MVP

Version 0.6 · 2026-12-10: added the "Redesign v2" pass of 9 Dec (PR #3) below. Version 0.5 · 2026-12-08: the app's ten screens were brought to the Figma design "StreetBite – Thiết kế mới" in two stages (plans `superpowers/plans/2026-12-08-figma-alignment-data.md` and `…-screens.md`): the data first (busy hours, areas, a configured tour, a dollar rate, order notes and tip, an anonymous count of order-card views, an admin dashboard), then the screens. Version 0.4 · 2026-11-28. Version 0.2 (22 Nov 2026) planned phases 3–5 after the usability test; the course presentation brought the MVP forward. Version 0.3 (24 Nov 2026) recorded what the MVP does and what is still left; this version brings it in line with the code as of 24 Nov 2026 (27 places, filters, routes from the visitor's location) and treats the stalls' opt-in and photo permissions as given, since this is a course project. The MVP was merged into `main` and moved to `https://streetbite.pages.dev` on 24 Nov 2026.

| Phase | Outcome | Plan |
|---|---|---|
| **0. Requirements** | The five documents in `requirements/` | Done |
| **1. Working prototype** | Installable web app, 8 seeded stalls, every prototype-phase requirement, vendor channel and back office simulated on the device | Done: `superpowers/plans/2026-11-22-streetbite-prototype.md`, tag `prototype-v1`, still served at `https://cabdfc66.streetbite.pages.dev` |
| **2. Usability test** | Test protocol for S1–S10 against the targets in the Usability Requirements Document; 5 visitors, 2 vendors, 1 association member; findings and a fix list | Kit written for the MVP in `usability-test/` (rewritten 28 Nov 2026; plans 6 visitors, 3 vendors and 1–2 association participants); not yet dry-run or run |
| **3. MVP backend** | Shared database and API; association sign-in; data editing (FR-43, FR-44) | Done in the MVP (see below) |
| **4. Real vendor channel** | Vendors report from their own phone (FR-34); tour requests reach the association's Zalo (FR-45) | Partly done, partly mocked (see below) |
| **5. District rollout** | All 30 stalls with vendor-confirmed data and opt-in (FR-35); offline map and routes (FR-24, done); pronunciation audio (FR-25, done) | Mostly done (see below) |

The MVP design is `superpowers/specs/2026-11-24-streetbite-mvp-design.md`. It runs on Cloudflare Pages with a D1 database at `https://streetbite.pages.dev`.

## Phase 3: MVP backend

**Done**

- One server for every device: stalls, dishes, statuses, reports, tour requests and vendor messages live in a D1 database behind an API. The business rules in `app/src/domain/` run unchanged on the server.
- The visitor app reads a snapshot from the server when it opens and every 10 seconds, keeps the last one for offline use and says "Offline · showing what we knew at …" when it is out of date.
- Back-office sign-in with several accounts: `hoi`, `lan`, `minh`, `thu` (FR-44). Five wrong passwords lock that account for 15 minutes; a session lasts 12 hours. The frame shows who is signed in and decisions record the user name; Công cụ lists the accounts.
- Stall and dish editors with every field, the confirmation dates, "listed" and the map picker (FR-43). Approving a report means editing the data ("Sửa và duyệt").
- Uploading a photo from the back office ("Tải ảnh lên" in the "Ảnh" group). The browser shrinks it to a thumb and a large image and the server keeps both in D1 (table `uploads`); moving them to R2 later only means a new `PhotoStore` in `app/server/photoStore.ts`.
- Roles and an audit trail (12 Dec 2026, migration 0006): a manager adds and removes accounts, sets roles, unlocks and gives one-time passwords, edits the tour and resets the demo data; staff do the daily work; everyone changes their own password. "Nhật ký thay đổi" lists every back-office change with who and when.
- Sending a report or a tour request while offline: it is kept on the phone, shown with its state ("Waiting for a connection", or why the server refused it) on the tour page and in Settings, and sent by itself when the phone is back online.
- A shared demo clock and "reset the demo data" in the back office, so the presentation can run at any hour.
- 27 real places in Hà Nội as demo data (12 in the Old Quarter, 10 around Bách Khoa, 5 in other districts), with menus and prices from the shops' own pages, beFood and the press, and the ingredients of every dish taken from the shop's own description and published recipes (`docs/demo-data/recipes.json`), marked confirmed on 28 Nov 2026 for the course project.

**Left**

- Nothing in the code. The association should choose its own managers and set real passwords before going live.

## Phase 4: real vendor channel

**Done**

- The vendor page `/vendor`: a vendor signs in with the stall number and a 6-digit PIN that the association hands out, and can change only that stall (FR-34, with the PIN standing in for a registered phone number). Five wrong PINs lock that stall's sign-in for 15 minutes.
- The same message parser serves the vendor page and the Zalo stand-in.

- A vendor changes their own prices and hours on `/vendor` (live at once, logged for the association); ingredient and diet changes go to the association first (FR-36).

**Mocked**

- SMS, the target channel for basic phones (FR-30). `/admin/zalo` plays a basic phone's SMS next to Zalo; replies go without diacritics. Texts and e-mails to visitors (tour decisions) and to registering vendors are outbox rows too.
- Zalo. `/admin/zalo` plays a vendor's Zalo message through the same adapter a real Official Account would use, and shows "Zalo của Hội", the messages the service would send to the association, such as a new tour request (FR-45).

**Left**

- A real Zalo Official Account: a public webhook that checks Zalo's signature, and sending replies through Zalo's API. Nothing else in the code has to move.
- An SMS gateway, and registered phone numbers instead of PINs.

## Phase 5: district rollout

**Done**

- A real map (Leaflet; our vector tiles of Hà Nội, OpenStreetMap tiles outside them) on Explore and the stall page, with keyboard-usable pins, and a walking route from a public routing server. The route always starts where the visitor is; it is drawn by itself when the browser already allows location, otherwise on request. With location off there is no route.
- Offline map (FR-24): our own vector map of the area (`docs/map-data.md`, about 8 MB), saved once on request from Settings or Explore → Map and read from the phone afterwards; the last route to each stall is kept. Outside the area the map uses OpenStreetMap tiles when online.
- Opt-in workflow (FR-35), simple: `/vendor/register` collects the request, the back office approves (an unlisted stall is created for the association to complete) or rejects it. Follow-up calls and paperwork are not tracked.
- Opt-in (FR-35) and permission for the photos: for the course project the 27 places are treated as having opted in and allowed their photos from beFood and their own websites (`docs/demo-data/README.md`, "Photos").

- Vendor confirmation of dish facts (12 Dec 2026): on `/vendor` the owner sees what visitors are told is in each dish and taps **Đúng** or **Sai, báo Hội**; a confirmed demo dish loses "From published recipes" and reads as confirmed; an association edit of the ingredients asks for a new confirmation.
- Pronunciation audio (FR-25): a "Listen" button on the dish page and the order page plays the Vietnamese name with Google Translate's text-to-speech, through our own `/api/say` proxy (cached, rate limited); offline it uses the sounds already played, then the phone's own Vietnamese voice.

**Left**

- Vendor-confirmed data for all 30 stalls. The demo dishes are marked confirmed (28 Nov 2026) only for the course project: their ingredients come from published recipes and the shop's own descriptions, and the vendors' confirmation is treated as obtained, not collected. Confirming the ingredients with each vendor (the flow above, with each real owner) comes before any public launch.

## The redesign (24 Nov 2026)

The interface was rebuilt on Tailwind CSS and shadcn/ui as a photo-first food-ordering app, with dark mode, stalls grouped by whether they are open, short status lines and a back office that is a table with a sidebar on a wide screen and cards on a phone. It added no feature by itself. Design: `superpowers/specs/2026-11-24-streetbite-redesign-design.md`; plan: `superpowers/plans/2026-11-24-streetbite-redesign.md`; the look and the components: `requirements/05-design-system.md`.

## After the redesign (24 Nov 2026)

- Filters moved into one sheet (open now, fits my diet, price, kind of food, distance, order of the list); the filter bar keeps only the Filters button and a chip per filter that is on. Each stall has a kind of food (`foodKind`), set in the back office.
- 15 more places with photos: 10 around Bách Khoa and 5 in other districts.
- Walking routes start from the visitor's location only; the Hoàn Kiếm Lake starting point is gone.

## Figma alignment and Redesign v2 (8–9 Dec 2026)

- PR #2 brought the ten screens to the Figma design (plans `superpowers/plans/2026-12-08-figma-alignment-*.md`): busy hours, areas, one configured tour, a dollar estimate, order notes and tip, an anonymous count of order-card views and an admin dashboard.
- PR #3 ("Redesign v2"): chili-red buttons in four looks, a red tab bar with its own icons, a dark "View order" bar, a lighter vendor card with "Cháu ăn chay"; Home starts on "Open now" and "Fits my diet"; the menu's + is there for every dish; Settings lets the visitor choose how the card addresses the vendor (match the stall, cô/chú · cháu, anh/chị · em, bạn · mình); nine demo places read "Open · updated 07:xx" every day from a standing report; more dish photos from Wikimedia Commons. Screens: `requirements/03` v0.5; look: `requirements/05` v0.4.
- The usability-test kit was written before both; its README lists what to decide before the pilot.

## UI/UX review fixes (12 Dec 2026, branch `uiux-note-fixes`)

From the review notes (`uiux note.pdf`):
- Tour and regulars (A1, A3): one tour at 08:30 after the breakfast rush, 1–8 people, 8 places a day, 900k per person with the total shown; the association edits it at `/admin/tour`; it asks every stop before confirming ("Hỏi các quán"; vendors answer Có/Không by tap or message); the decision goes to the stops and the requester. A fourth vendor status "Còn ít" (key 4) keeps the last portions for regulars. The regular is no longer cast as a data editor.
- Vendors (B4, B5, D10): SMS simulated next to Zalo; vendors edit their own prices and hours; their corrections are recorded as the vendor's, tied to a dish.
- Visitors (A2, C6, C8, D9, UI notes): the "Ăn gì?" guide tip; why a group size is allowed; full days; the price per person and the total; a notice when a request is decided; demo dishes say their facts come from published recipes; a fixed demo location; the address choice "tôi" with English explanations; a typed note for the cook with a Vietnamese translation; any tip; the tour hero text no longer under the photos.
- Expert review on top of the notes (heuristic evaluation and cognitive walkthrough, `usability-test/07-heuristic-evaluation.md`): a third vendor answer **Không làm được** on the order card and **Không chắc** on the diet card (both end in "not safe"); the month on the tour's date chips; "1,800k (about $69)"; the walking-route result under the map and an "Update the route" button; one time field per row on the vendor's hours; admin tour fields no longer stretched; a tab bar that fits "Trang chủ"; reports and tour requests kept offline.
- Not done: a real SMS gateway (still Phase 4). The details behind notes A1 and A2 were not heard in our own interview; check them in a follow-up interview before treating them as user evidence.

## Known limits

- Lunar 1st/15th days come from the browser's built-in Chinese calendar, which can be a day off when a new moon falls near midnight (it places Tết 2027 on 7 Feb instead of 6 Feb). A table of dates checked by the association would fix it.
- The routing server is a public service for light use and outside our control. If it is down, the app falls back to a straight-line distance. Only the last route to each stall is kept offline.
- The offline map covers the box in `docs/map-data.md` only. Outside it, and while the map is not saved and the phone is offline, the map needs OpenStreetMap's tile server; if that is unreachable the map shows pins on a plain background. A new map build is a new download: phones keep the old copy until the visitor removes it and saves again.

## Client decisions still needed

Listed in `requirements/01-product-requirements.md` §10: data ownership and budget, acceptable visitor numbers, fair order, ward rules, exact-pin sharing, visitors' mobile data, the bánh mì cart's real hours. 
## Candidate ideas, not committed

- Spoken payment alert for vendors (Anh Phúc, T45) — needs a payment integration that is out of scope.
- Small-portion "tasting" option (Alex, T57).
- Sharing only the area of a stall, not its exact pin (Alex, T39).
