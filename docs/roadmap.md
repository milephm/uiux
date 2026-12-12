# StreetBite — Roadmap: prototype to MVP

Version 0.7 · 2026-12-12: the UI/UX review fixes, vendor-confirmed dish facts, roles and an audit log, and the real Zalo and SMS channels (built, waiting for the association's accounts); every phase is now done in the code, and what is left needs people or accounts outside it. Version 0.6 · 2026-12-10: added the "Redesign v2" pass of 9 Dec (PR #3) below. Version 0.5 · 2026-12-08: the app's ten screens were brought to the Figma design "StreetBite – Thiết kế mới" in two stages (plans `superpowers/plans/2026-12-08-figma-alignment-data.md` and `…-screens.md`): the data first (busy hours, areas, a configured tour, a dollar rate, order notes and tip, an anonymous count of order-card views, an admin dashboard), then the screens. Version 0.4 · 2026-11-28. Version 0.2 (22 Nov 2026) planned phases 3–5 after the usability test; the course presentation brought the MVP forward. Version 0.3 (24 Nov 2026) recorded what the MVP does and what is still left; this version brings it in line with the code as of 24 Nov 2026 (27 places, filters, routes from the visitor's location) and treats the stalls' opt-in and photo permissions as given, since this is a course project. The MVP was merged into `main` and moved to `https://streetbite.pages.dev` on 24 Nov 2026.

| Phase | Outcome | Plan |
|---|---|---|
| **0. Requirements** | The five documents in `requirements/` | Done |
| **1. Working prototype** | Installable web app, 8 seeded stalls, every prototype-phase requirement, vendor channel and back office simulated on the device | Done: `superpowers/plans/2026-11-22-streetbite-prototype.md`, tag `prototype-v1`, still served at `https://cabdfc66.streetbite.pages.dev` |
| **2. Usability test** | Test protocol for S1–S10 against the targets in the Usability Requirements Document; 5 visitors, 2 vendors, 1 association member; findings and a fix list | Kit written for the MVP in `usability-test/` (rewritten 28 Nov 2026; plans 6 visitors, 3 vendors and 1–2 association participants). An expert review (heuristic evaluation and cognitive walkthrough, `usability-test/07-heuristic-evaluation.md`) was done and fixed on 12 Dec 2026; the sessions with real participants are not run yet |
| **3. MVP backend** | Shared database and API; association sign-in; data editing (FR-43, FR-44) | Done in the MVP (see below) |
| **4. Real vendor channel** | Vendors report from their own phone (FR-34); tour requests reach the association's Zalo (FR-45) | Done in the code, off until the association connects a Zalo Official Account and an SMS gateway (see below) |
| **5. District rollout** | All 30 stalls with vendor-confirmed data and opt-in (FR-35); offline map and routes (FR-24, done); pronunciation audio (FR-25, done) | Done in the code; the stalls' own confirmation is field work (see below) |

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

- The real channels, built and off until their secrets are set (README "Deploy"): `/api/hooks/zalo` checks Zalo's signature and the event's age; `/api/hooks/sms` takes an SMS gateway's forwarded text. A vendor links a Zalo account or a phone once by sending `MA <số quán> <mã PIN>` (FR-34: the registered number), then their messages work like the vendor page's, and a repeat delivery is ignored. Replies go out through Zalo's OA API and the gateway; so do the association's questions about tour groups, the decision notices, texts to visitors and "Zalo của Hội" (FR-45, `server/dispatch.ts`). `/admin/zalo` lists the real messages; `/vendor` says how to link once a channel is on.

**Simulated (for the demo and the course)**

- `/admin/zalo` still plays a vendor's Zalo message or a basic phone's SMS (replies without diacritics), through the same handler as the real channels. Its replies are never sent out.

**Left (outside the code)**

- The association needs its own Zalo Official Account and app (id, secret key, access token, its own Zalo id) and an SMS gateway with a Vietnamese number that forwards texts; most gateways need a small adapter for the `{from, text, id}` shape. Zalo's access token expires and has to be renewed. E-mail to visitors has no provider: it stays in the outbox.
- Try both channels with two or three real vendors before telling everyone, since a basic phone's SMS costs the vendor money.

## Phase 5: district rollout

**Done**

- A stall asks to be listed at `/vendor/register`; the association approves it into an unlisted draft and lists it when its data is ready, with the vendor's consent to be shown and to photos (FR-35).
- A vendor confirms what visitors read about each dish on `/vendor` ("Khách đang thấy món có gì": **Đúng** or **Sai, báo Hội**). A confirmed dish says "Confirmed by the stall on …"; one still taken from published recipes keeps the visitor's "ask the vendor" advice. Changing the facts in the back office clears the vendor's confirmation.
- The offline map and routes (FR-24) and the pronunciation audio (FR-25).

**Left (outside the code)**

- Visit the stalls: each vendor agrees to be listed, gets a PIN and confirms their dishes. The 27 demo places were filled in from public sources for the course project; their owners have not confirmed them.

## UI/UX review fixes (12 Dec 2026, branch `uiux-note-fixes`)

From the review notes (`uiux note.pdf`):
- Tour and regulars (A1, A3): one tour at 08:30 after the breakfast rush, 1–8 people, 8 places a day, 900k per person with the total shown; the association edits it at `/admin/tour`; it asks every stop before confirming ("Hỏi các quán"; vendors answer Có/Không by tap or message); the decision goes to the stops and the requester. A fourth vendor status "Còn ít" (key 4) keeps the last portions for regulars. The regular is no longer cast as a data editor.
- Vendors (B4, B5, D10): SMS simulated next to Zalo; vendors edit their own prices and hours; their corrections are recorded as the vendor's, tied to a dish.
- Visitors (A2, C6, C8, D9, UI notes): the "Ăn gì?" guide tip; why a group size is allowed; full days; the price per person and the total; a notice when a request is decided; demo dishes say their facts come from published recipes; a fixed demo location; the address choice "tôi" with English explanations; a typed note for the cook with a Vietnamese translation; any tip; the tour hero text no longer under the photos.
- Expert review on top of the notes (heuristic evaluation and cognitive walkthrough, `usability-test/07-heuristic-evaluation.md`): a third vendor answer **Không làm được** on the order card and **Không chắc** on the diet card (both end in "not safe"); the month on the tour's date chips; "1,800k (about $69)"; the walking-route result under the map and an "Update the route" button; one time field per row on the vendor's hours; admin tour fields no longer stretched; a tab bar that fits "Trang chủ"; reports and tour requests kept offline.
- The real Zalo and SMS channels came after this (Phase 4 above), waiting for the association's accounts. The details behind notes A1 and A2 were not heard in our own interview; check them in a follow-up interview before treating them as user evidence.

## Known limits

- Lunar 1st/15th days come from a table of new-moon dates in Vietnam time (Nov 2025–Dec 2029, `domain/lunar.ts`), computed with Meeus' algorithm and matching Tết 2026–2028. After 2029 the browser's Chinese calendar answers, which can be a day off near midnight (it places Tết 2027 on 7 Feb instead of 6 Feb): extend the table, and have the association check the dates.
- A note typed freely for the cook is translated by a service and needs a connection. The 11 ready-made notes and the "Useful phrases" are translated in advance and work offline (the phrases' recordings are kept once the list has been opened online).
- The routing server is a public service for light use and outside our control. If it is down, the app falls back to a straight-line distance. Only the last route to each stall is kept offline.
- The offline map covers the box in `docs/map-data.md` only. Outside it, and while the map is not saved and the phone is offline, the map needs OpenStreetMap's tile server; if that is unreachable the map shows pins on a plain background. A new map build is a new download: phones keep the old copy until the visitor removes it and saves again.

## Client decisions still needed

Listed in `requirements/01-product-requirements.md` §10: data ownership and budget, acceptable visitor numbers, fair order, ward rules, exact-pin sharing, visitors' mobile data, the bánh mì cart's real hours. 
## Candidate ideas, not committed

- Spoken payment alert for vendors (Anh Phúc, T45) — needs a payment integration that is out of scope.
- Small-portion "tasting" option (Alex, T57).
- Sharing only the area of a stall, not its exact pin (Alex, T39).
