# Usability test: StreetBite MVP

Everything needed to plan, run and report the team's formative usability test (HCI Lecture 12).

**Where the kit stands.** Checked against the app on 10 Dec 2026; see "Changes after the Figma redesign" below. This kit targets the MVP at `https://streetbite.pages.dev`, run on real devices. It has **not been run yet**: no dry run and no pilot. The first version of the kit (23 Nov 2026) was written for the prototype; `06-dry-run-report.md` is the expert review of that version and is kept as history. The prototype is still at `https://cabdfc66.streetbite.pages.dev` but this kit no longer fits it.

| File | What it is for |
|---|---|
| `01-test-plan.md` | The plan, in the order of L12 s35: purpose, objectives and traceability to the committed targets, participants and ethics, method and validity threats, the stalls and dishes used, the per-scenario task plans, environment, the shared demo clock, roles and schedule, measures and analysis, report contents |
| `02-moderator-script.md` | Word-for-word scripts. Back-office setup first; then visitor session in English; vendor and association sessions in Vietnamese with English glosses. Each has the device setup taps, task wording, moderator notes and reset steps |
| `03-forms.md` | Everything to print: consent forms (EN/VI), screening questions, observer data sheets, rating cards, SUS (EN/VI) with scoring, the vendor card-comprehension sheet, debrief notes |
| `04-vendor-keyword-card.md` | The printable Vietnamese keyword card (1 / 2 / 3, replies, corrections with "Sửa: …") and the one-minute spoken explanation |
| `05-report-template.md` | The report skeleton in the L12 s34 structure, with result tables, SUS formula, findings table and chart suggestions |
| `06-dry-run-report.md` | Expert review of the **prototype** version of the kit (history). The MVP kit has not been dry-run |
| `07-heuristic-evaluation.md` | Expert review of the MVP (12 Dec 2026): Nielsen's heuristics and a cognitive walkthrough, findings with severity and the fix made. An inspection, not a test with users |
| `results-template.csv` | One row per participant × task (101 rows, pre-filled with codes, order, demo clock, limits and targets). `position` counts rows within the session, so S6 and S3b are positions 7 and 8 here, although plan §5.2 numbers them as one block (7) |
| `sus-template.csv` | One row per SUS respondent. The score formula is in `05-report-template.md` §3.4 |

## Order of use

1. Read `01-test-plan.md`. Fill in the owners and dates in §6.6 and §7.4.
2. Do the "Before the first session" checklist (plan §6.6), above all item 4: write on the sheets what each target dish shows today.
3. Print `03-forms.md` and `04-vendor-keyword-card.md`. Print the task cards from the read-aloud text in `02`.
4. Run the pilots with `02`. Fix the wording in `02` and `03`.
5. Run the sessions with `02` and `03`, one session at a time. Copy the sheets into the two CSV files the same day.
6. Analyse as in plan §8.3. Write the report from `05-report-template.md`.

## Changes from the prototype version

The first kit was written against the prototype, where everything ran on one phone. The MVP is three connected parts, so the kit changed as follows.

| What changed | Why |
|---|---|
| Demo clock and data reset moved from the visitor's Settings to the back office (**Công cụ**: **Đồng hồ trình diễn (giờ Việt Nam)**, **Đặt lại dữ liệu mẫu**). The clock is shared by every device, and a reset also returns it to real time, so it is set after the reset | In the MVP the clock lives on the server. This also means only one session can run at a time, and visitor and vendor sessions (10:40 and 07:40) run on different mornings (plan §7.4) |
| The vendor message simulator `/sim/vendor` is replaced by the real vendor page `/vendor?stall=N` on a second phone, with a 6-digit PIN made beforehand in the back office. `/admin/zalo` plays a vendor's Zalo message and shows "Zalo của Hội". A new exploratory task, E-PIN, watches the vendor sign in | The simulator is gone; vendors now sign in per stall. Phones update within about 10 seconds, so the observer can time how long a change takes to reach a visitor |
| Association tasks run on a laptop already signed in to `/admin` (a staff account: hoi, lan, minh or thu), one session per laptop. The participant never types the password (five wrong passwords lock an account for 15 minutes) | The back office has staff accounts with a lock-out |
| The 8 fictional stalls (s01–s08) are replaced by real places from the 27 demo places: **#1 Bún Chả Ta**, **#13 Phở Bò Cơm Rang Duy Nhất**, **#2 Cà Phê Giảng**, **#21 Min Cafe & Tea**, **#3 Bánh Cuốn Thanh Vân**, **#6 Bánh Mì Bami Bread**, **#7 Chè Hương Hải**, and the vendor stalls #3, #6, #8, #10, #11 | The old stalls no longer exist. Plan §5.1 lists each scenario and its stall and dish |
| Expected labels follow the data as confirmed on 28 Nov 2026 (commits after the first kit): Bún nem chay Ta and Bún đậu chay Ta (#1) read "Fits you" for a Vegetarian profile; Bún chả Ta reads "Not for you"; the cheese bánh mì at #6 reads "Ask first" and is used as the "Ask first" case. The moderator still writes the label each target dish shows the day before | Dishes are now marked confirmed, and the "not yet confirmed" lines are gone |
| S3 now builds the card for 2 portions of Bún nem chay Ta instead of "less chili, more herbs" | The demo dishes have no options such as less chili |
| S1 and S6 expected answers changed (S1: Bún Chả Ta only, because #13's Cơm rang rau củ reads "Not for you"; S6: Cà Phê Giảng or Min Cafe & Tea). The lunar-day note, the staged stall #5 and the stale stall (E-S10a no longer finds one) are gone | The new places have no lunar dishes, and all data were confirmed on 28 Nov 2026 |
| Filters are used through the **Filters** button and its sheet (Open, My diet, Price of a dish, Kind of food, Distance, Order of the list); each active filter is a chip with a cross | The filter bar changed. The S1 tap target of 4 is now tight on the filter path |
| The walking route always starts at the visitor's location; with location off it says "Turn on location to see the walking route from where you are." and draws nothing. The route is observed, not scored, and refusing location is a valid outcome | Routes are real now |
| E-DQ and E-WARN use Bánh cuốn nhân thịt gà and Bún chả Ta. E-DQ now always asks two questions | Doc 04 §6; the old shellfish scenario no longer fits the data |
| E-S10a–c rewritten: **Sửa và duyệt** opens the editor and changes what visitors see; **Từ chối** only marks the item and has **Hoàn tác**; the guide's phone shows "Confirmed" about 10 seconds after **Xác nhận**; the "Zalo của Hội" outbox is part of E-S10c. The old "Duyệt only marks it seen" debrief is gone | The MVP back office edits real data |
| Consent text, ethics and the diet warning rewritten: the places are real, the dish information comes from published recipes and is not a kitchen check; typed requests are saved on the test server and cleared by the reset; location is the participant's choice | Different data and storage |
| Hosting and build steps removed from the checklist; new checks for real devices (offline on iPhone and Android, location, venue network, PINs, admin sign-in) and a requirement to re-measure data use (the prototype's 260 kB figure no longer holds) | The app is already deployed |
| Target values are unchanged | They are the committed Usability Requirements; no target referred to a prototype-only step |

## Changes after the Figma redesign (8–9 Dec 2026)

The screens were reworked after this kit was written. Labels in `01`–`03` were updated on 10 Dec 2026; these points change the protocol and need a team decision before the pilot:

| What changed in the app | Effect on the kit |
|---|---|
| The welcome screen is two screens: **Let’s eat**, then "What do you not eat?" with **Save and find food** pinned at the bottom | T0 costs 3 taps (**Let’s eat** → **Vegetarian** → **Save and find food**) and needs no scrolling |
| The first time Home opens in a session it turns on **Open now** and, with a profile, **Fits my diet** | S1's start state "no filter chip on" no longer holds by itself: decide whether to read S1 with the chips on (path (b) is then 0 taps) or to clear them first. S6 and E-S9 start "filters off": clear them with **Clear all** |
| Nine places (#3, #4, #6, #8, #9, #10, #13, #14, #17) carry a standing "open" report dated 06:45–07:40 of each day, put back by **Đặt lại dữ liệu mẫu** | At 10:40 they read "Open · updated 07:xx", not "Usually open now". #1, #2, #7 and #21 are unaffected; E-S9 still works (#6 then reads "Open · updated 10:40") |
| On a laptop window ≥ 700px wide the app is shown in a phone frame (add `?frame=off` to the address to turn it off) | Association laptops use `/admin`, which is never framed; a visitor page opened on a laptop shows the frame |
| The menu's round **+** is there for every dish; for a "Not for you" dish it asks "Add this dish anyway?" | E-WARN can start from the menu as well as the dish page |
| The order card has a Settings choice "How your order card addresses the vendor" (default: match the stall) and shows "Em ăn chay" above the diet line for a vegetarian profile | Card 1–3 checks: expect the extra line; keep the default address |
| The order page has "Note for the cook" chips and an optional tip; its button is **Show card to the vendor** | S3 paths updated; the notes and tip are not scored |

## Team decisions

The ten team decisions of version 1.0 of the plan were confirmed by the product owner on 23 Nov 2026. The new ones (demo date 30 Nov 2026, the stalls and dishes in plan §5.1, the schedule) are listed at the top of `01-test-plan.md` and still need to be confirmed.

## Three things that must be true before the first session

1. **Real-device checks pass** (plan §6.6 items 1–7): on one iPhone and one Android the app reaches "27 stalls · saved offline" and opens again in airplane mode; the back office sets the clock and the phones follow within about 10 seconds; PINs are made for stalls #3, #6, #8, #10 and #11; the label of every target dish is written on the sheets.
2. **The back-office password is held by one person**, who signs in on the laptop before each association session. Nobody guesses it.
3. **The pilots have been run, and a second native Vietnamese speaker has read the vendor and association scripts, forms, keyword card and the Vietnamese text of the vendor page and back office.** The changes must be made before VIS1 and VEN1.
