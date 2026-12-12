# StreetBite — Product Requirements

Version 0.2 · 2026-11-22 · Team Vietopia · Topic D5 (street-food companion app)

This is the source of truth for *what* StreetBite does. Companion documents:

| Doc | Answers |
|---|---|
| `02-task-analysis-and-flows.md` | How each user gets a task done, step by step |
| `03-information-architecture-and-screens.md` | Which screens exist and what is on them |
| `04-data-and-content-model.md` | Data shapes, business rules, exact copy, seed data |
| `05-design-system.md` | Colours, type, components, accessibility rules |
| `../roadmap.md` | Prototype → MVP phases |

## 1. Purpose

Help international visitors find, order and enjoy street food confidently and respectfully, and help family-run vendors welcome them **without extra burden**. The client is a district food association with about 30 member stalls that also runs a walking food tour.

Success after six months (client, Chị Liên): more group bookings through the association while vendors stay happy and regulars keep their seats.

## 2. Sources and precedence

1. **Vietopia's own interview transcript** (58 turns, 6–8 Nov 2026) — primary. Cited as `T<n>`.
2. *Client Interview Minutes* (32 turns) — secondary; used only where the transcript is silent. Cited as `M`.
3. *Assignment #1* (UR1–UR14) and *Usability Requirements* (S1–S8 targets) — carried forward unless this document says otherwise.
4. *STREETBITE — First Draft* mockup — source of the visual language only (see §9).

Where sources disagree, this document decides:

| Topic | Transcript | Minutes | Decision |
|---|---|---|---|
| Bánh mì cart hours | "Xe bánh mì thì chiều tối mới ra" (T53) | 5:30 until sold out | Hours are per-stall data, never assumed to be mornings |
| Anh Phúc's phone | Basic phone for calls and texts (T21) | Old Android | Vendor channel must work by plain SMS; Zalo is optional |
| Price board | Cô Hồng often forgets to update it and would charge the old price to avoid a dispute (T7, T8) | "Menu rarely changes" | Prices are a range with a confirmation date |
| Who may edit | Only the owner; "để ai cũng sửa được thì chú hơi ngại" (T32) | Regular will make small corrections | Regulars and visitors *suggest*; only the association publishes |
| Payment sound | Phúc likes a spoken payment alert (T45) | — | Recorded as a future candidate; payment stays out of scope |

## 3. Users

| Group | Persona | Surface | Device |
|---|---|---|---|
| International visitor (primary) | Alex, vlogger; Sarah, vegetarian student | Visitor app | Own smartphone, unknown data allowance |
| Stall owner / helper (primary) | Cô Hồng (phở), Anh Phúc (bánh mì) | SMS (basic phone) or Zalo message; reading a card on the visitor's phone; the vendor page for prices and hours when they have time | Basic phone under the cart |
| Association (client, admin) | Chị Liên | Admin pages | Phone or laptop |
| Tour guide (secondary) | — (not interviewed) | Tour booking form | Smartphone |
| Local regular (affected, protected) | Chú Bảo | None: the service protects his meal (tour after the breakfast rush, stalls asked before a group, "Còn ít" status). He is not asked to edit data. | Own phone, dislikes typing |

## 4. Problems to solve

| # | Problem | Evidence |
|---|---|---|
| P1 | Hours are unwritten; stalls close when food runs out; a wrong "open" loses customers | T53, T54, T13, T22 (hidden item H1) |
| P2 | Vendors' hands and eyes are busy in the rush; they cannot operate a screen | T44, T21 (H2) |
| P3 | Visitors fear overpaying because prices are not posted or are out of date | T55, T3, T51, T7 (H3) |
| P4 | "Chay" is understood as "no visible meat"; some stalls cook chay only on lunar 1st/15th; allergy words do not translate | T36, T2, T43 (H4) |
| P5 | Public star ratings after one visit hurt one-dish family stalls | T58, T41 (H5) |
| P6 | The stall routine is unwritten: no queue, no waiter, self-served herbs, tissue charge | T50, T49, T30 (H6) |
| P7 | Visitors cannot read menus; vendors know every ingredient but cannot say it in English | T1, T4, T14, T52 |
| P8 | Diet information is not trusted unless the owner confirmed it | T38 |
| P9 | The association keeps stall data by phoning each stall; nobody owns the data; no budget | T5, T6, T23, T27 |
| P10 | Group bookings run on phone calls and Zalo messages | T25, T26 |
| P11 | A tour at breakfast time, confirmed by the association without asking the stalls, takes the portions regulars come for; vendors are not told before a group arrives | Review note A1 (hidden item H7). Not heard in our own interview: confirm it in a follow-up interview |
| P12 | A vendor's short "Ăn gì?" ("What will you eat?") reads as rude to visitors, though it is the normal friendly question | Review note A2 (H8). Not heard in our own interview: confirm it in a follow-up interview |

### Conflicts and how the product resolves them

| Conflict | Resolution |
|---|---|
| **X1** Visitors want certainty (price, hours, booking) ↔ vendors want flexibility and no promises (T34) | The app never promises. It shows the *usual pattern*, the *time of the last vendor update*, and prices as a *range with a confirmation date*. |
| **X2** Association and guides want more visitors ↔ vendors and regulars fear being overrun (T42, T29, T18, P11) | Busy-hour chart with a "quieter after …" hint; group visits only through the association, after the breakfast rush, with a size limit and places per day; the association asks every stop before confirming a group; vendors can say "Còn ít" (few left, kept for regulars); vendors opt in; fair rotating order instead of ranking; no public ratings. |

## 5. Scope

**Prototype (this phase)** — an installable mobile web app with seeded data for 8 fictional stalls. Everything runs on the device; the vendor channel and the association's back office are simulated inside the same app so the whole service can be demonstrated and usability-tested.

**MVP (end goal)** — the same app against a real backend, a real SMS/Zalo gateway, authenticated admin, and all 30 stalls. See `../roadmap.md`.

**Out of scope for both**
- Ordering or paying inside the app; delivery-app integration (brief: cash-first).
- Public star ratings and public reviews (P5).
- Camera menu translation / "AI menu" (Alex's solution in T1 — the need behind it, understanding dishes fast, is met by the ready-made dish library; camera translation fails on handwritten boards, T32).
- "Authenticity score" (T33): membership of the association is the only signal.
- Halal labelling: it needs certification the association cannot give.
- Gamification from the first draft (Food Quest, Passport, challenges) — see §9.
- A vendor app.

## 6. Functional requirements

Phase: **P** = prototype, **M** = MVP only. For the M rows, the phase column also says what the MVP of 24 Nov 2026 (merged into `main`, `docs/roadmap.md` v0.4) does: **done**, **partly** or **mocked**. "Traces" links to Assignment #1 user requirements (UR), usability scenarios (S) and problems (P/X).

### Visitor app

| ID | Requirement | Phase | Traces |
|---|---|---|---|
| FR-01 | Set a Safety Profile once: diet preset (vegetarian, vegan, no pork), individual things to avoid, and allergies. Skippable; editable later. | P | UR5, S1, P4 |
| FR-02 | "Vegetarian" preset avoids meat, fish, shellfish, bone broth and fish sauce. Fish sauce is a separate, visible toggle that is on by default. | P | UR5, P4 |
| FR-03 | Search dishes by Vietnamese or English name, or by stall name, without needing diacritics. | P | UR1, S1 |
| FR-04 | Filter by "Open now", "Fits my diet" and a price ceiling (the MVP adds kind of food and distance). Any filter is removed in one tap. | P | UR1, S1, S7 |
| FR-05 | Every stall shows a status line that is never a promise: a status confirmed today with its time, or the usual pattern marked "not confirmed today" (rules in doc 04 §3). | P | UR2, S1, P1, X1 |
| FR-06 | Stall list follows a fair rotating order that changes daily; the visitor may switch to "nearest first". | P | UR12, X2 |
| FR-07 | Dish card: photo, Vietnamese name, how to say it, English description, ingredients without quantities, broth base, fish sauce, allergens, spice level, price range with confirmation date. | P | UR3, UR4, S2, P3, P7 |
| FR-08 | Each dish gets one of three fit labels against the profile — *Fits you*, *Ask first*, *Not for you* — always as text plus icon. Unconfirmed information can never be *Fits you*. | P | UR5, S2, P8 |
| FR-09 | "Confirmed by vendor · verified by association" badge with date, only when both happened; unconfirmed items are visibly marked. Facts of demo places taken from published recipes (in the demo data, half of each stall's dishes; the other half count as confirmed by the stall) say "From published recipes · not confirmed by this stall", and an allergic visitor is always told to ask the vendor there, until the stall's owner confirms that dish on `/vendor` (FR-36). | P | UR5, UR9, P8 |
| FR-10 | Dishes sold only on lunar 1st/15th say so, and show whether today is such a day. | P | UR5, P4 |
| FR-11 | Build an order from one stall: quantity plus the options that stall already offers (e.g. less chili, no spring onion). | P | UR6, S3 |
| FR-12 | "Show to vendor" card: full screen, large Vietnamese text, correct form of address (the stall's own term for the vendor, "cháu" or "em" for the visitor), allergy/diet warning added automatically, the visitor's own note in Vietnamese (typed in any language and translated when online; marked "not translated" otherwise), English mirror for the visitor, flip-180° button. Works offline. | P | UR6, S3, P7 |
| FR-13 | Diet question card: asks the vendor in Vietnamese whether a dish contains the things the visitor avoids, with large Có / Không areas the vendor can point at. | P | UR6, P4 |
| FR-14 | Stall routine and eating tips per dish and in one Guide screen: sit and say the dish name, taste first, herbs and sauces, tissues may cost extra, ask before filming, do not ask to change the recipe, do not linger at busy times; a short "Ăn gì?" is the normal friendly question, not rudeness. | P | UR7, S4, P6, P12 |
| FR-14a | "Useful phrases": ready-made Vietnamese sentences for ordering, changing a dish, diet and allergies, prices and paying, and greeting, large enough to show to the vendor, each with a Listen button. Part of the Guide and reachable from the card the visitor shows (the order page, where the order is settled, has no phrases); works offline once opened online. | P | UR3, UR6, S3, P7 |
| FR-15 | Stall page lists known extra charges (e.g. tissues) and "cash only". | P | UR4, P3 |
| FR-16 | Busy-hours chart per stall with a "quieter after …" hint. | P | UR13, X2 |
| FR-17 | Save stalls to a list; share a stall link through the phone's share sheet. | P | S-"share places", T39 |
| FR-18 | "Report wrong information" on a stall or dish; goes privately to the association. | P | UR10, S7 |
| FR-19 | Request the walking food tour for a group: date, group size, contact, optional diet note; see request status. One tour, set by the association (FR-46): by default it starts at 08:30, after the breakfast rush, for groups of 1–8, with 8 places a day and 900k đồng per person; the form shows the price per person and the total, marks full and nearly full days, and says why a group size is not allowed. The old form (08:30 or 09:30, groups of 1–12) is no longer accepted. When the association decides, the requester is told by SMS or e-mail and in the app (the SMS goes through the gateway once it is connected; e-mail is only recorded). | P | S8, P10, P11 |
| FR-20 | English and Vietnamese interface, switchable. | P | UR3 |
| FR-21 | Sun mode (higher contrast) and three text sizes. | P | UR14 |
| FR-22 | Works with no network after first load: stalls, dishes, cards, guide. Shows "Saved offline". A report (FR-18) or a tour request (FR-19) made offline is kept on the phone and sent when it is back online; the visitor can see and remove what waits. | P | UR14, S6 |
| FR-23 | District map with stall pins labelled by status; landmark text for each stall; "Directions" (opens Maps) when online. | P | UR1 |
| FR-24 | Offline walking routes on real map tiles. | MVP — done: our own vector map of the area (`docs/map-data.md`, about 8 MB) that the visitor saves once from Settings or Explore → Map, never downloaded unasked; the last route is kept per stall; outside the saved area the map falls back to OpenStreetMap tiles when online | UR14, S6 |
| FR-25 | Pronunciation audio for dish names. Optional; never the only channel. | M — done: a "Listen" button plays the name (Google Translate's voice, through our own server; offline it uses the phone's Vietnamese voice if it has one) | UR3 |

### Vendor channel

| ID | Requirement | Phase | Traces |
|---|---|---|---|
| FR-30 | A vendor sets the stall status with one short message — a digit or one word — and always gets a confirmation reply. No account, no app. Plain SMS from a basic phone is the target channel; Zalo is optional. | P and M: `/admin/zalo` plays both an SMS (reply without diacritics) and a Zalo message. Phase 4 built the real channels (`/api/hooks/zalo` for a Zalo Official Account, `/api/hooks/sms` for an SMS gateway); they are off until the association has an OA and a gateway and sets their secrets | UR2, UR8, S5, P2 |
| FR-31 | Messages are accepted with or without diacritics, in any letter case, with stray spaces or punctuation. | P | S5 |
| FR-32 | A wrong status is corrected by sending another message; the latest wins. | P | S7 |
| FR-33 | Nothing is required of the vendor during the rush. If no message arrives, the app falls back to the usual pattern and says so. | P | P2, X1 |
| FR-34 | Only messages from a stall's registered number change its status. | M — done with a per-stall PIN on `/vendor`; on the real channels a Zalo account or phone number is registered to a stall by sending `MA <số quán> <PIN>` once (a new PIN unlinks it); mock sender ids in the stand-in | UR9 |
| FR-36 | A vendor changes their own prices and usual hours on `/vendor`; visitors see them at once and the association sees each change in its list. Ingredient, diet and any other change goes to the association's queue first (FR-41), tied to the dish; a `SỬA …` message does the same. The vendor also sees what visitors are told is in each dish and answers **Đúng** (confirms it: dated, live at once, logged) or **Sai, báo Hội** (the change form for that dish). An association edit of the ingredients clears the stall's confirmation, so changed facts are confirmed again. | P | P9, UR9 |
| FR-37 | A fourth status, "Còn ít" (few left, kept for regulars; key 4): visitors see it with the time and are warned before ordering. | P | P11, X2 |
| FR-35 | Vendors opt in to being listed and may forbid photos of their face. | P (data flags), M (workflow) — MVP: "listed" and photo consent editable in the stall editor. Simple workflow done: a vendor fills in `/vendor/register` (VD2), the association approves (an unlisted stall is created and its editor opens) or rejects in A8, and a message goes to "Zalo của Hội"; no calls or paperwork are tracked. For the course project the 27 demo places are treated as opted in | UR11 |

### Association back office

| ID | Requirement | Phase | Traces |
|---|---|---|---|
| FR-40 | Overview of all stalls with current status and the date each was last confirmed, oldest first. | P | P9 |
| FR-41 | Queue of corrections from vendors and visitors; approve or reject. Nothing from the queue is published without approval. | P | UR9, S7 |
| FR-42 | List of tour requests with the places held per day; ask every stop of the tour whether it can serve the group (the vendor answers Có/Không with one tap or one message); confirm or decline; the stops and the requester are told the decision. | P | S8, P10, P11 |
| FR-43 | Edit stall and dish data, including confirmation dates. | M — done | P9 |
| FR-44 | Sign-in for association staff. | M — done: several accounts (`hoi`, `lan`, `minh`, `thu`); the signed-in name is shown and recorded on each decision. Two roles (12 Dec 2026): a manager (`hoi` after migration 0006) also adds and removes accounts, sets roles, unlocks, gives a new one-time password, edits the tour and resets the demo data; staff do everything else. Everyone changes their own password. An audit log ("Nhật ký thay đổi") records every back-office change with who and when, never a password or PIN | UR9 |
| FR-46 | Edit the tour: title, start time, group limits, places per day, price and whether it is per person or per group, weekdays, days ahead, stops. | P | P10, P11 |
| FR-47 | When a vendor's registration is approved or rejected, the vendor is told by SMS or e-mail (recorded in the outbox; the SMS is sent once the gateway is connected). | P | UR11 |
| FR-45 | New tour requests are also pushed to the association's Zalo. | M — shown in "Zalo của Hội" at `/admin/zalo`; sent to the association's Zalo once the OA token and its user id are set (`server/dispatch.ts`) | P10 |

### Regular customers (protected, not editors)

| ID | Requirement | Phase | Traces |
|---|---|---|---|
| FR-50 | Regulars keep their meal: the tour starts after the breakfast rush (FR-19), no group is confirmed before its stops said yes (FR-42), and a vendor can keep the last portions for them (FR-37). Regulars are not asked to keep data; the earlier `SUA …` correction by a regular is now the vendor's own (FR-36). | P | X2, P11 |

## 7. Non-functional requirements

| ID | Requirement | Source |
|---|---|---|
| NFR-01 | Text contrast ≥ 4.5:1 (WCAG 2.1 AA) in both normal and sun mode | Usability doc §2.1 |
| NFR-02 | Touch targets ≥ 44 × 44 px; primary actions in the lower half of the screen | Usability doc §2.1 |
| NFR-03 | No meaning by colour alone: every status and fit label has text and an icon | Usability doc §2.1 |
| NFR-04 | No information by sound alone | Usability doc §2.1 |
| NFR-05 | One online browsing session uses ≤ 2 MB; photos load on demand | Usability doc §3 |
| NFR-06 | All times and dates are computed in `Asia/Ho_Chi_Minh`, whatever the phone's time zone | Derived from P1 |
| NFR-07 | Vendor-facing and association-facing text is Vietnamese only, in the words vendors already use | Assignment #1 §1.3 |
| NFR-08 | Recipes and ingredient quantities are never stored or shown | M (Cô Hồng) |
| NFR-09 | Usability targets S1–S8 and SUS ≥ 70 from the Usability Requirements Document remain the acceptance targets | Usability doc §3 |

## 8. Decisions made by the team (not confirmed by the client)

These are our calls. Each needs the association's agreement before the MVP.

1. One tour, starting 08:30 after the 6–8 breakfast rush; groups of 1–8; 8 places a day; 900k đồng per person. The association can change all of it (FR-46).
2. Default stall order rotates daily; "nearest first" is the visitor's choice.
3. A stall confirmed *open* today is shown as "may be sold out" once its usual sell-out time has passed.
4. Four statuses (Open, Few left, Sold out, Closed). "Moved today" is a note the association adds.
5. Prices are shown as a range in thousands of đồng.
6. The prototype is a web app installed to the home screen, not a store app.
7. Vendors change price and hours alone; ingredients and diet wait for the association, because allergic visitors rely on them.
8. SMS replies to vendors are sent without diacritics so every basic phone shows them and each part holds 160 characters.
9. Tour requests need at least one person; a visitor alone may book.

## 9. What changes from the STREETBITE first draft

| First draft | Now | Why |
|---|---|---|
| "Open · closes 14:00" | "Open · updated 10:35" or "Usually open until sold out" | X1: no promises |
| Food Quest, chili challenge, missions | Removed | Asking stalls to play along adds burden; "taste before adding chili" (M, Chú Bảo) |
| Food Passport, stamps, badges | Replaced by Saved | Not requested by any stakeholder; collecting stamps pushes crowds to stalls (X2) |
| Halal chip | Removed | Cannot be verified |
| Safety Profile, fit labels, order card with allergy block, Có / Hết món buttons, flip 180° | Kept | Match FR-01, FR-08, FR-12 |
| Bottom bar: Home, Explore, Order, Quest, Passport | Home, Explore, Order, Tour, Saved | Tour booking is the client's first priority |
| — | Vendor message channel, association back office, tour booking, guide | Missing from the draft |

## 10. Open questions for the client

1. Who enters and checks data for 30 stalls, and who pays for upkeep? (T23, T27)
2. How many visitors per stall per morning is acceptable, and what group size? (T42)
3. Is a rotating order acceptable to all members? (M)
4. Which ward rules on pavement use apply? (T24)
5. Should a shared link show the exact stall or only the area? (Alex, T39)
6. How much mobile data do visitors really have? (T37) — decides how far FR-24 must go.
7. Does the bánh mì cart sell in the morning, the evening, or both? (T53 vs M)
