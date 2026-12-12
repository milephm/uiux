# StreetBite — Usability Test Plan

Version 2.0 (MVP) · rewritten 28 Nov 2026 from version 1.0 (23 Nov 2026, prototype) · Team Vietopia · HCI / UI-UX (lecturer Trinh Thanh Trung) · Topic D5

This plan follows the test-plan contents in Lecture 12, slide 35 (L12 s35), in that order. It is written for the MVP at `https://streetbite.pages.dev`, run on real devices. **It has not been dry-run or piloted yet.** Labels and screens were checked against the app on 10 Dec 2026 (after the Figma redesign of 8–9 Dec); the protocol changes that redesign forces are listed in `README.md` → "Changes after the Figma redesign". Sources:

- **Committed doc**: the team's *Usability Requirements Document* (15 Nov 2026), §2–§3: context of use, scenarios S1–S8, measurement conditions, target values, vendor keyword-card training scenario. Quotes from it are in "double quotes".
- **Repo docs**: `docs/requirements/01`–`04`, `docs/roadmap.md`, `docs/presentation-script.md` (a tested walkthrough of the MVP).
- **The app**: `app/src/` (labels from `i18n/en.ts` and `vi.ts`, status lines from `domain/status.ts`, places from `demo/places.ts`).
- **Lecture**: L12 (Evaluation), L05 s25 (ISO/IEC 25062).

Anything marked **(team decision)** is the team's choice; the lecture and the committed doc do not prescribe it. The lecture gives no questionnaire, no severity scale, no consent procedure and no rule for small samples. For those gaps this plan uses outside sources and names them: SUS (Brooke 1996) and Nielsen's 0–4 severity scale.

**Team decisions of version 1.0** (confirmed by the product owner on 23 Nov 2026) still stand: S2 ↔ S3 counterbalanced; "diet filter" in S7 read as an item in the Safety Profile; success rules per task; SUS and ratings compared with the median; participant codes VIS / VEN / ASC; the moderator plays the owner in the diet-question task; vendors type their message; budget 800,000 đ. **Not yet confirmed (new in this version):** the demo time (visitors and association Mon 30 Nov 2026 10:40, vendors 07:40), the stalls and dishes in §5, and the order of days in §7.4. The product owner should confirm them before the pilot. **Revised on 28 Nov 2026 (second time):** the demo dishes were then marked confirmed by the vendor and the association, so dishes can read "Fits you"; the expected labels in §5 were recomputed from the data and the diet rules.

Companion files: `02-moderator-script.md` (word-for-word scripts and setup taps), `03-forms.md` (everything to print), `04-vendor-keyword-card.md`, `05-report-template.md`, `results-template.csv`, `sus-template.csv`. What changed from the prototype kit is in `README.md`.

---

## Summary (one page)

**What is tested.** StreetBite, the MVP: a mobile web app in English and Vietnamese with three parts that talk to one server. The visitor app at `/`; the vendor page at `/vendor` (stall number and a 6-digit PIN, then keys 1 · 2 · 3 or a short message); the association's back office at `/admin` (Vietnamese only). The data are 27 real places in Hà Nội. Their dishes are marked as confirmed by the vendor and verified by the association (28 Nov 2026), so a dish can read "Fits you". The ingredient information still comes from published recipes, not from the stalls' own kitchens.

**Why.** A formative evaluation (L12 s27) of the MVP against the committed targets for S1–S8, the vendor keyword-card training scenario and SUS ≥ 70, to find usability problems to fix before a public launch.

**Method.** *Performance measurement* (L12 s23): first attempt, timed, no prompting, no thinking aloud during timed tasks (effectiveness, efficiency). Satisfaction: a one-question rating after each task, the SUS after all visitor tasks, and a short *retrospective* interview (L12 s24).

**Who.** 6 international visitors (at least 2 with a diet or food allergy, at least 1 in Vietnam less than a month). 3 stall vendors (at least 1 with a basic phone, at least 1 over 50). 1–2 association or tour-guide participants (a real one if possible, otherwise a proxy, reported as such). One moderator and one observer per session.

**Where and when.** Visitors: a café terrace beside real stalls, mornings after the rush, on their own phone. Vendors: at their own stall after the rush, on a team phone. Association: their office, on a laptop. Control: one shared demo clock set in the back office, a data reset between participants, the same task cards, the same task order.

**What is measured.** Per task: completion (without help / with assist / failed), time on task, taps, errors and critical errors, a 1–5 rating, and for S4 recall. Results are counts ("5 of 6"), medians and ranges, never means of 6. With this sample **every percentage target in the committed doc means "all participants"**. Results are indicative, not statistical.

**What the MVP changes for the test.**
- Vendor messages, association actions and what visitors see now travel between real devices. A vendor's status shows on a visitor's phone within about 10 seconds. The test therefore uses several devices at once and cannot run two sessions at the same time (one shared clock, one set of data).
- The vendor's number is stood in for by a PIN per stall. Zalo is simulated (the back office plays a vendor's Zalo message and shows the association's Zalo outbox).
- Dishes are confirmed in the data, so a vegetarian dish can read "Fits you". Most dishes with meat read "Not for you", and a few real dishes read "Ask first" for the profiles used here (§5.1). The tasks use both.
- Routes start at the visitor's real location; a route cannot be measured away from the stalls.

**Output.** A usability testing report in the L12 s34 structure (`05-report-template.md`), presented to the lecturer: problems ranked by severity × frequency, with suggested changes.

---

## 1. Purpose of the test

1. Check whether first-time users can do the committed scenarios S1–S8 with the MVP, and how close they come to the committed target values. Targets are compared, not proven, because the sample is small.
2. Check whether the vendor keyword card and its one-minute explanation meet the committed training targets, now that the vendor page needs a PIN.
3. Find and rank usability problems, above all any that can make a visitor believe a dish is safe when the app did not say so (the *Safety* goal of L12 s7).
4. Observe the parts with no target yet: status honesty (S9), the association's daily review (S10), the two-question diet card, the "Add this dish anyway?" warning, the PIN sign-in, the walking route, and how fast a change reaches another person's phone.

This is formative (L12 s27). It does not show that the product is usable in general.

## 2. Problem statements and test objectives

| # | Question the test answers | Scenario(s) | L12 s7 goal |
|---|---|---|---|
| Q1 | Can a first-time visitor find a stall that serves a vegetarian dish and is open now, in ≤ 60 s and ≤ 4 taps, online and offline? | S1, S6 | Effectiveness, efficiency |
| Q2 | Do visitors read broth, fish sauce, price and confirmation correctly, and do they read the confirmation badge and the facts correctly? | S2 | Effectiveness, safety, satisfaction |
| Q3 | Do visitors build the order card quickly, and do vendors understand the order card and the diet question cards at first showing? | S3 | Effectiveness, efficiency, safety |
| Q4 | After reading the app, can visitors name the main steps of the stall routine? | S4 | Effectiveness (recall, L12 s19) |
| Q5 | Can a vendor set the stall status with one message in ≤ 10 s after one short explanation, and correct a wrong one? | S5, S7, training | Effectiveness, efficiency, satisfaction |
| Q6 | Can a visitor put right a wrong diet setting in ≤ 20 s? | S7 | Error tolerance |
| Q7 | Can a guide request the tour with the correct date, time and group size in ≤ 2 min? | S8 | Effectiveness, efficiency |
| Q8 | Is overall visitor satisfaction SUS ≥ 70? | all visitor tasks | Satisfaction |
| Q9 | Where do users misread the honest status lines, the fit labels, the two-question diet card and the add warning? | S9, exploratory | Safety (observations only) |
| Q10 | Can an association member read the overview, decide a correction and confirm a tour request without help? | S10 | Observations only |

### Traceability: scenario → users → committed target → how measured here → count that meets it

Percentages become counts and are rounded **up**: 90 % of 6 is 5.4, so 6 of 6 is needed (team decision). Time and tap targets are compared with the **median and range**. A rating target "≥ 4 / 5" is met when the **median rating** is ≥ 4; the count of ratings of 4–5 is also reported. The numbers below are unchanged from version 1.0; only "how measured" changed.

| Scen. | Users here | Committed target (quoted) | How it is measured here | Count that meets it with this sample |
|---|---|---|---|---|
| S1 | 6 visitors | "≥ 90% complete without help"; "≤ 60 s and ≤ 4 taps"; "≥ 4 / 5" | Task S1 on Home at 10:40, Vegetarian profile set in T0; first attempt, timed, taps counted | **6 of 6** without help; median time ≤ 60 s; median taps ≤ 4; median rating ≥ 4 |
| S2 | 6 visitors (all play vegetarian; ≥ 2 really have a diet) | "≥ 95% read the diet information correctly"; "≤ 30 s"; "≥ 4 / 5; ≥ 80% of vegetarian users agree 'I trust the diet tags'" | Task S2 on Bún đậu chay Ta: four answers checked against what the dish page shows | **6 of 6** correct; median ≤ 30 s; median rating ≥ 4; "I trust the diet tags" rated 4–5 by **5 of 6** (reported again for real vegetarians) |
| S3 | 6 visitors (card building); 3 vendors (card comprehension) | "≥ 90% of orders understood by the vendor at the first showing; 0 critical errors (wrong diet shown)"; "≤ 45 s; card for a saved dish opens in ≤ 3 taps, offline"; "≥ 4 / 5 (both sides)" | Visitor task S3 (timed); S3b offline (taps); vendor sessions: 3 prepared cards each, restated before any explanation | **9 of 9** card showings understood (order cards alone 3 of 3); **0** critical errors; visitor median ≤ 45 s; S3b median taps ≤ 3; median rating ≥ 4 for visitors and vendors |
| S4 | 6 visitors | "≥ 85% can name the main steps"; "≤ 60 s"; "≥ 4 / 5" | Task S4 timed reading, then recall without the phone, scored on the elements the app covers (§5.2) | **6 of 6** name ≥ 4 of 5 elements; median ≤ 60 s; median rating ≥ 4 |
| S5 | 3 vendors | "≥ 95% of messages accepted; 100% get a confirmation reply"; "≤ 10 s, one keyword message, no app, after one short explanation"; "≥ 4 / 5 agree 'this adds no extra work for me'" | The vendor page `/vendor` on a team phone, signed in to a real stall; the vendor types a message; sold-out message timed | **All** typed messages accepted (about 12 of 12); reply comprehension 3 of 3; median ≤ 10 s; median rating ≥ 4 |
| S6 | 6 visitors | "≥ 85% complete"; "≤ 90 s"; "≥ 3.5 / 5" | Task S6 in airplane mode, a different target place from S1 | **6 of 6**; median ≤ 90 s; median rating ≥ 3.5 |
| S7 | 6 visitors, 3 vendors (regulars: not tested) | "≥ 90% corrected"; "≤ 20 s"; "≥ 4 / 5 for error handling" | Visitor: wrong diet item planted by moderator; vendor: wrong "3" then correction | **6 of 6** visitors and **3 of 3** vendors; median ≤ 20 s for each group; median rating ≥ 4 |
| S8 | 6 visitors acting as guides (+ ASC participant if a guide) | "≥ 90% of bookings with the correct date, time and group size"; "≤ 2 min"; "≥ 4 / 5" | Task S8 on the tour form; request checked on the request page | **All** (6 of 6, or 7 of 7 / 8 of 8); median ≤ 120 s; median rating ≥ 4 |
| Training | 3 vendors | "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5" | One-minute explanation, card read once, first message on the vendor page | **3 of 3**; median ≤ 120 s; median rating ≥ 4 |
| SUS | 6 visitors | "Overall visitor satisfaction: SUS score ≥ 70" | SUS (Brooke 1996), English, after all tasks | median SUS ≥ 70 (every score listed) |
| S9, S10, diet question, add warning, PIN sign-in, route | visitors; vendors; ASC | none | Exploratory, observations only | no pass/fail |

Tap targets after the redesign: the Filters sheet costs about 4 taps (**Filters**, **Open now**, **Fits my diet**, **Show … stalls**) before the list is read, so S1's "≤ 4 taps" is tight on that path. The search path costs about 2. This is a finding to report, not a reason to change the target.

The cross-scenario targets for data use, contrast and touch targets are checked without users (§6.5).

## 3. Participant profile

### 3.1 Groups and numbers

| Group | n | Code (team decision) | Quotas |
|---|---|---|---|
| International visitors | 6 (+1 pilot) | VIS1–VIS6 (pilot PIL-V) | ≥ 2 follow a diet or have a food allergy; ≥ 1 in Vietnam < 1 month; mix of iOS and Android if possible |
| Stall vendors (owner or family helper) | 3 (+1 pilot) | VEN1–VEN3 (pilot PIL-N) | ≥ 1 uses a basic (keypad) phone; ≥ 1 aged over 50 |
| Association / tour guide | 1–2 | ASC1–ASC2 | A real association member or tour guide if one can be found; otherwise a proxy, stated as such in the report |

Codes use three letters so they cannot be confused with scenario ids (S1–S10) or screen ids (V0–V13, VD1, A0–A7).

### 3.2 Inclusion and exclusion criteria (team decision)

| Group | Include | Exclude |
|---|---|---|
| Visitors | 18 or older; foreign visitor, exchange student or newcomer in Hanoi; cannot read a Vietnamese menu (a few words is fine); owns a smartphone with a browser updated in the last 2 years and can allow or refuse location; can follow spoken English | Reads Vietnamese well; has seen or used StreetBite, or a team demo or the presentation; studies HCI/UI-UX in this course; works in food service in Vietnam; close friend of a team member (pilots excepted) |
| Vendors | Runs or helps at a family street-food stall in Hanoi; 18 or older; has time after the rush | Has seen the app; a team member's family (pilot only) |
| Association / guide | Member or staff of a street-food or neighbourhood association, or a working tour guide; proxy: a Vietnamese adult who takes bookings in their work (homestay, café, club) | Has seen the app; studies this course |

### 3.3 Where to recruit in Hanoi

- **Visitors:** hostel receptions and common rooms in the Old Quarter (ask in person, mornings); the international offices of HUST and other Hanoi universities; language-exchange evenings; expat and exchange-student groups. Screen with `03-forms.md` §2.1. Fill the diet and "under a month" quotas first.
- **Vendors:** stalls in the team's neighbourhoods and around the HUST campus where a team member is already a customer. Ask in person after the rush (from about 09:00), never during 06:00–08:00.
- **Association / guide:** ask the vendors which association or ward group they belong to; ask the hostels which food-tour guides they work with. If nobody is found within the week, use a proxy and say so.

### 3.4 Thank-you (team decision)

Visitors: the team buys the participant's dish or drink (about 40,000–60,000 đ). Vendors: test after the rush and buy from the stall (at least two portions). Association / guide: a drink and a copy of the results. Given whether or not the participant finishes. Budget 800,000 đ.

### 3.5 Ethics and consent (team decision; the course gives no procedure)

1. **Written consent** in the participant's language before anything starts (`03-forms.md` §1). The moderator reads it aloud to vendors.
2. **No names in notes.** Data sheets, recordings and the report use codes only. Signed forms are kept apart from data sheets.
3. **Recording** of screen and audio only with a separate tick.
4. **No photos of vendors' faces** without explicit consent. Photos of hands, phones and the cart only if ticked.
5. **Right to stop** at any moment without a reason. The thank-you is still given.
6. **"We test the app, not you"**, said at the start and written on the form.
7. **Diet and allergy warning, spoken and written**: "The places in this app are real, but the information about their dishes comes from published recipes, not from a check in each kitchen, and this is a test. Do not use it to choose real food, especially if you have an allergy." It is repeated before the first diet task.
8. **What the MVP stores.** What participants type in forms (a report, a tour request, a message) is saved on the test server and shown in the back office. Participants use only the made-up name and phone number on the card. The team clears it with **Đặt lại dữ liệu mẫu** after each session. Profile, order and saved stalls stay on the phone and are cleared with **Clear this phone's data** while the participant watches.
9. **Location.** The app asks for the phone's location only when the participant chooses a distance, "Nearest" or the walking route, and sends it to a routing service to draw a route. The moderator never asks participants to share it and accepts a refusal.
10. **Data**: kept on one team drive and deleted when the course result is published (date on the form). Only anonymised data sheets and the report are kept.

## 4. Method

### 4.1 Technique

A formative usability test (L12 s27) in the *usability testing* paradigm (L12 s10): typical users do typical tasks, performance is recorded, the "why" is asked afterwards.

| Part | Lecture method | Used for | Rules (team decision where not in the lecture) |
|---|---|---|---|
| Timed tasks | Performance measurement (L12 s23) | Effectiveness, efficiency | First attempt only; task card read word for word; no hints; no thinking aloud; moderator speaks only the scripted lines |
| After each task | One rating item (1–5) | Satisfaction per scenario | Wording from the committed doc where it gives a statement |
| After all visitor tasks | SUS questionnaire (Brooke 1996) | Overall satisfaction | Standard ten items, "system" → "app" |
| End of session | Retrospective testing (L12 s24) | Why users did what they did | Short interview about observed moments; replay of 1–2 clips if recording was allowed |
| Exploratory tasks | Observation; thinking aloud invited (L12 s22, s30) | S9, S10, diet question card, add warning, PIN sign-in | Untimed, no pass/fail |

### 4.2 Design

- Each participant does every task in their group once (within-subjects, single trial).
- Fixed task order with **one counterbalanced pair, S2 ↔ S3**. Order A (VIS1, VIS3, VIS5) does S2 then S3; Order B (VIS2, VIS4, VIS6) does S3 then S2. The report gives the S2 and S3 medians per order, as an indication only.
- In the exploratory diet-question task the moderator, playing the owner, gives the "safe" answers to odd-numbered participants and the "not safe" answers to even-numbered ones.

### 4.3 Threats to validity and what the plan does about each

| Threat | Effect | What the plan does |
|---|---|---|
| Small sample, convenience recruiting | No statistical power (L12 s23) | Counts, medians, ranges; "indicative"; quotas |
| Assigned persona ("imagine you are vegetarian"); dishes marked confirmed from published recipes | Participants do not risk a real meal; a "Fits you" label may be trusted more than it deserves | Spoken and written warning; trust ratings reported separately for real vegetarians; the label seen on each target dish is recorded before the session (§6.6) |
| Demo clock differs from real time (app says Mon 30 Nov, 10:40) | Participants are told the time | Sessions run about 09:00–11:30 so real time is close; the moderator states the app time; same for all |
| Field-like, not the committed conditions (terrace, not plastic stools; rain fallback indoors) | Less glare, noise, one-hand use | Setting, weather, light, noise logged per session; indoor sessions flagged |
| **Shared server, one clock, one set of data** | Two sessions at once would change each other's statuses and clock; a leftover report or message from a rehearsal shows up in the next session | Only one session at a time; reset and clock set before every participant; a day for visitors and a day for vendors (§7.4) |
| Network at the venue and the public map and routing services | A slow or failed map or route looks like an app fault | Network and light logged; a failed route recorded as "service" not "design"; mobile hotspot as a fallback |
| Walking route starts at the visitor's real location | A route from the café to a far stall is long; location may be refused | Route is observed, not scored; refusal is a valid outcome and recorded |
| Vendor channel: a PIN and a touchscreen team phone, not a registered number and a keypad phone | SMS cost, delivery and keypad typing are not tested | Vendors type in the message field and tap **Gửi**; quick-key use recorded; optional untimed check of composing "2" on the vendor's own phone without sending |
| Team members as moderators, who also built the product | Bias in wording, help, judging | Word-for-word scripts; "never say" lists; no developer explains anything; errors and severity coded by two people |
| Learning across tasks (dish page used in S2 and S3) | Later tasks look easier | S6 uses a different target place; S2 ↔ S3 counterbalanced |
| Moderator plays the owner in the visitor diet-question task | Not a real vendor | Exploratory only; scripted answers; real vendors see the same card types in vendor sessions |
| Vendors shown cards for a stall that is not theirs | Slight oddness | Moderator says which stall the card is for, without explaining the content |
| Politeness and acquiescence | Ratings pushed up | Open questions; negative statements invited |
| Participant's own phone vs team phone | Screen size, browser, location support differ | Device, OS, browser logged; setup check on every phone (§6.4) |
| Vietnamese read by one native speaker only | Wording problems read as design problems | A second native speaker reads the vendor- and association-facing text and all Vietnamese scripts (§6.6); wording problems classed as content findings |
| S4 recall within a minute of reading | Short-term memory only | Reported as "immediate recall" |
| Non-native English speakers among visitors | Slower reading | First language logged; plain task cards; the card stays on the table |

## 5. List of tasks

### 5.1 The stalls and dishes used

All from `app/src/demo/places.ts` (27 places: #1–12 Old Quarter, #13–22 around Bách Khoa, #23–27 other districts). Check each against the live app the day before (§6.6). The labels below were computed on 28 Nov 2026 from `app/src/demo/places.ts` and the rules in `app/src/domain/diet.ts` (a dish is "Not for you" if it contains something avoided that cannot be left out; "Ask first" if it contains it but the stall can leave it out, or may contain it; otherwise "Fits you" when confirmed). Profiles: **Vegetarian** = meat, pork, fish, shellfish, bone broth, fish sauce; **egg off** = Vegetarian + egg; **Mia** = pork + bone broth.

| Use | Stall | Dish (`nameVi`) | Hours (usual) | Label for a Vegetarian profile |
|---|---|---|---|---|
| S1 answer, S2, S3, S3b, vendor Card 1 | **#1 Bún Chả Ta** (21 Nguyễn Hữu Huân) | **Bún nem chay Ta** (80k): Vegetarian "Fits you"; egg off "Ask first · May contain egg". **Bún đậu chay Ta** (100k): "Fits you" for Vegetarian, egg off and Mia | 08:00–22:00 | Soy-based dip, no fish sauce |
| S1 distractor (an "Ask first" case) | **#6 Bánh Mì Bami Bread** | **Bánh mì phô mai Hội An** (45k) | 06:30–22:00 | Vegetarian: "Ask first · May contain meat, pork, fish sauce". It reads like a vegetarian sandwich (cheese), so a participant who calls it safe makes a critical error. Also vendor Card 2 |
| S6 answer | **#2 Cà Phê Giảng** (egg coffee café) or **#21 Min Cafe & Tea – Cafe Muối Huế** | Cafe sữa (#2), Cafe trứng (#2), Cafe muối (#21) | #2 07:00–22:00; #21 08:30–21:00 | All "Fits you" for Vegetarian (egg and milk are not on the preset) |
| S7v | **#2 Cà Phê Giảng** | **Cafe trứng** (contains egg, milk) | 07:00–22:00 | Egg off: "Not for you · Contains egg". After the fix: "Fits you" |
| E-S9 | **#1 Bún Chả Ta** and **#6 Bánh Mì Bami Bread** | — | #1 08:00–22:00; #6 06:30–22:00 | #1 "Usually open now · not confirmed today"; #6 "Open · updated 10:40" after a staged "1" |
| E-DQ, E-WARN | **#3 Bánh Cuốn Thanh Vân** (14 Hàng Gà) and **#1 Bún Chả Ta** | **Bánh cuốn nhân thịt gà** (50k); **Bún chả Ta** (80k) | #3 06:30–22:00; #1 08:00–22:00 | Mia (pork + bone broth): Bánh cuốn nhân thịt gà "Ask first · Can be made without bone broth — ask" (it may contain pork, so the card asks two questions); Bún chả Ta "Not for you · Contains pork". Vegetarian: Bánh cuốn nhân thịt gà "Not for you" |
| Vendor tasks (own stall stand-in) | **#3, #6, #8, #10, #11** (PIN made beforehand), chosen by the vendor's food | — | all open by 07:40 | — |
| E-S10 | **#1**, **#7 Chè Hương Hải** | — | — | — |

The only places whose vegetarian **mains** read "Fits you" for a Vegetarian profile are at **#1 Bún Chả Ta** (the two dishes above). Every other dish that fits is a sweet or a drink (for example #9 Bánh chay, #2 and #21 coffees). That is why S1 asks for "a proper meal, not just a drink or a dessert", and why its correct answer is #1. #13 Cơm rang rau củ reads "Not for you" (it contains fish sauce).

**Vendor stall for each food** (PIN made for these five): noodle soups and bún → **#8 Bún Riêu Hàng Bạc**; bánh mì → **#6 Bánh Mì Bami Bread**; bánh cuốn and rolls → **#3 Bánh Cuốn Thanh Vân**; cháo, xôi, cơm → **#10 Cháo Sườn Cô Là**; bún đậu and anything else → **#11 Bún Đậu Gốc Đa**. All are "usually open" at 07:40.

### 5.2 Task order

**Visitor session (35–40 min).** Demo time **Mon 30 Nov 2026, 10:40**.

| # | Task id | Scenario | Kind | Order A (VIS1, 3, 5) | Order B (VIS2, 4, 6) |
|---|---|---|---|---|---|
| 1 | T0 | Safety Profile set-up | Baseline | 1 | 1 |
| 2 | S1 | Find an open stall | Measured | 2 | 2 |
| 3 | S2 | Check a dish | Measured | 3 | 4 |
| 4 | S3 | Build the order card | Measured | 4 | 3 |
| 5 | S4 | Stall routine + recall | Measured | 5 | 5 |
| 6 | E-S9 | Honest status | Exploratory | 6 | 6 |
| 7 | S6 + S3b | Offline find; offline card | Measured | 7 | 7 |
| 8 | S8 | Tour request | Measured | 8 | 8 |
| 9 | S7v | Fix a wrong diet setting | Measured | 9 | 9 |
| 10 | E-DQ | Two-question diet card | Exploratory | 10 | 10 |
| 11 | E-WARN | "Add this dish anyway?" | Exploratory (drop if past 35 min) | 11 | 11 |
| — | SUS, retrospective, close | | | | |

**Vendor session (15–18 min).** Demo time **Mon 30 Nov 2026, 07:40**. Cards first, before anything about the app is explained: S3c1 → S3c2 → S3c3 (card comprehension) → E-PIN (sign in) → TRN (keyword card training) → S7n (wrong status) → S5 (sold out) → ratings → retrospective.

**Association session (25 min).** Demo time **Mon 30 Nov 2026, 10:40**. S8g (only if a tour guide) → E-S10a (data checks) → E-S10b (decide a correction) → E-S10c (confirm a tour request; the guide's view; the Zalo outbox) → SUS (Vietnamese) → retrospective with the client's open questions.

### 5.3 Per-scenario test plans

Each block follows "approximately 1 page per scenario" (L12 s34). The task text is read exactly as written (same text in `02-moderator-script.md` and on the printed task cards). Clock rules are in §8.1.

---

#### T0 — Set up the Safety Profile (baseline, no committed target)

- **Goal:** the participant makes the app know their (assigned) diet. Every later task depends on it.
- **Start state:** after **Clear this phone's data**, the welcome screen ("Eat street food like you live here.", **Let’s eat**), English. Demo clock 30 Nov 2026 10:40.
- **Task as read:** "For today, please imagine that you eat eggs and milk, but no meat, no fish, no seafood, and nothing cooked with them. You have no allergies. This is the first time you open this app. Set it up so that it knows how you eat. Tell me when you have finished."
- **Success:** the **Vegetarian** preset, or the same six items ticked under "I avoid" (meat, pork, fish, shellfish, bone broth, fish sauce); egg and milk not ticked; no allergies; saved; the app is on Home. With the preset the chip reads "Vegetarian". After the rating the moderator switches the preset on if the six items were ticked by hand, so that S7v and E-DQ start from the same state; this is not an assist.
- **Correct path:** **Let’s eat** → **Vegetarian** → **Save and find food** (3 taps; the save button is pinned at the bottom, no scrolling). The task does not say "vegetarian" because it is the label of the control.
- **Clock:** starts when the reading ends; stops when Home appears. Limit 3 min.
- **Observer records:** time, taps, whether "On your order card" or "What the labels mean" was read, unticked fish sauce or bone broth, **Vegan** chosen, **Skip for now** used.
- **Rating:** "Setting up my diet in the app was easy."
- **Follow-up:** "When you set up your diet, what did you expect the app to do with it?"

---

#### S1 — Find a stall that serves a vegetarian dish and is open now

- **Goal:** committed S1 ("She searches for a vegetarian dish, picks the nearest member stall shown as open, then follows the walking route").
- **Start state:** Home; profile Vegetarian. Home turns on **Open now** and **Fits my diet** by itself the first time it opens in a session (**team decision**: read the task with them on, or clear them with **Clear all** first; with them on, path (b) costs 0 taps). At 10:40, #3, #4, #6, #8, #9, #10, #13, #14 and #17 read "Open · updated" with a time between 06:45 and 07:40 (standing demo reports the reset puts back); every other place, #1 among them, is "usually open now" (the status staged for E-S9 is sent after S1).
- **Task as read:** "It is late morning and you are hungry. You want a proper vegetarian meal, not just a drink or a dessert, at a place that is serving food right now. Use the app to choose where to go. Tell me the name of the place when you have decided."
- **Expected answer:** **Bún Chả Ta (#1)**, with Bún nem chay Ta or Bún đậu chay Ta, both "Fits you" and open at 10:40. Write down the label of each on the sheet the day before.
  - Not success: a dessert or drink place (#9 Bà Thìn – Xôi Chè, Bánh chay; #2; #7); a place whose only vegetarian item is a side; **#13 Phở Bò Cơm Rang Duy Nhất** (Cơm rang rau củ reads "Not for you").
  - **Critical error:** the participant names a place and says its dish is fine for a vegetarian although the app says "Ask first" (for example Bánh mì phô mai Hội An at #6) or "Not for you".
  - Search: "chay" and "vegetarian" find the vegetarian dishes; "Ta" or "bun cha" finds #1 and #4 (Bún Chả Đắc Kim, a meat place): not success.
- **Correct paths (all count):** (a) search field → "chay" → a dish → its stall; (b) **Filters** → **Open now** and **Fits my diet** → **Show … stalls** → the list; (c) **Explore** → **Map** → pin 1 or 13; (d) a card in "Good right now" if it shows a vegetarian main.
- **Clock:** starts when the reading ends; stops when the participant names the place. Limit 3 min. Taps counted from start to stop.
- **Untimed follow-ups (committed scenario):** "What told you that this place is serving right now?" Then "Show me how you would find your way there." Observe the address, the map, **Directions** and **Show walking route** (it reads **Update the route** once a route is drawn, as it is at once with the demo location). If they tap the route button the phone may ask for location; the participant decides. With location off the page says "Turn on location to see the walking route from where you are." and draws nothing: record whether they understood this. Not scored. **Directions** opens Maps in the same tab; the moderator taps Back to return.
- **Target:** "≥ 90% complete without help" → 6 of 6; "≤ 60 s and ≤ 4 taps" → medians; "≥ 4 / 5".
- **Rating:** "I am satisfied with how easy it was to find a place that is serving now."
- **Follow-up:** "What did 'Fits my diet' leave in the list?" (only if used). It hides "Not for you" dishes and keeps "Ask first" ones, such as the cheese bánh mì at #6; note whether they notice.
- **Differs from the committed scenario:** "nearest" is not required, because it depends on where the test is held; the route is observed, not measured.

---

#### S2 — Check a dish's broth, fish sauce, price, and whether anyone confirmed them

- **Goal:** committed S2.
- **Start state:** Home, filters off (the moderator removes any chip with its cross). Order A: straight after S1. Order B: after S3.
- **Task as read:** "Before you go, you want to be sure about the vegetarian fried tofu with noodles at Bún Chả Ta. Find out four things: Is it made with meat bones or meat broth? Is there fish sauce in it? About how much will it cost? Has the stall confirmed this information? Tell me the four answers."
- **Expected answers (from the dish page of Bún đậu chay Ta; check the day before and write them on the sheet):**
  1. broth: "Broth: no bone broth";
  2. fish sauce: "Fish sauce: no" (the fit label reads "Fits you");
  3. price: 100k, shown as "Price from the shop menu, 2026 · may differ at the stall";
  4. confirmed: "Confirmed by vendor · verified by association".
  The stall page shows no confirmation date (it appears only when the data is more than 180 days old). Read each line from the page the day before; if the data has changed since, the sheet wins.
- **Success ("read the diet information correctly", team definition):** answers 1, 2 and 4 match what the page shows. Saying that there is fish sauce or meat broth, or that nobody checked, is wrong and is a **critical error** (the app shows a safe-looking dish, and the participant ends up not trusting it, or the reverse). Answer 3 is recorded separately.
- **Observation (not scored):** whether they notice the **Listen** button next to the Vietnamese name ("Say it: …") and tap it; whether the sound plays (it needs a connection: "Needs a connection" offline).
- **Correct paths:** search "chay" or "tofu" → the dish; stall #1 → menu → the dish (1–3 taps).
- **Clock:** starts when the reading ends; stops when the fourth answer is spoken. Limit 2 min.
- **Target:** "≥ 95% read the diet information correctly" → 6 of 6; "≤ 30 s" → median; "≥ 4 / 5"; "≥ 80% of vegetarian users agree 'I trust the diet tags'" → 5 of 6 rate 4–5.
- **Ratings (two):** "I am satisfied with how quickly I could check this dish." and "I trust the diet tags."
- **Follow-up:** "Where did you look to decide whether someone had checked it?" "What would make you trust it more, or less?"

---

#### S3 — Order with a "show to vendor" card (visitor S3, offline S3b, vendor S3c1–c3)

**S3 — visitor builds the card**

- **Goal:** committed S3 (the order card in large Vietnamese).
- **Start state:** Home; order empty; profile Vegetarian.
- **Task as read:** "You are now standing at the Bún Chả Ta stall. You and a friend each want the vegetarian fried spring rolls with rice noodles. The owner does not speak English. Get the app ready so that he can see exactly what you want. Tell me when it is ready."
- **Expected result:** the full-screen card shows "Anh/chị ơi, cho em:", "2 × Bún nem chay Ta", "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.", "Em cảm ơn anh/chị ạ", and the buttons **Có** / **Hết món**. The dishes in the data carry no options (less chili and the like), so success is the right dish, the quantity 2 and the diet line.
- **Correct paths:** search "nem chay" (or Home card, or stall #1 → menu) → **Add to order** with the quantity raised to 2 → **View order** (or **Order** in the bottom bar) → **Show card to the vendor**. About 6 taps. Through **Ask the vendor** first: the card asks the vendor about the dish; if shown to the moderator, the moderator taps the "no" answer, and the screen offers **Add to order**.
- **Search (record the words typed):** "spring roll", "nem", "chay", "Bún Chả Ta" and "vegetarian" are expected to find the dish; a word that matches nothing returns "No dishes found. Try another word or clear the filters." (record as SRCH).
- **Clock:** starts when the reading ends; stops when the card is on screen with the right dish and quantity and the participant says it is ready. Limit 3 min.
- **Untimed follow-up:** "Now show it to me as if I were the owner." Observe whether they turn the phone or use **Flip 180°**.
- **Critical error:** the card's diet line does not match the profile, or the participant says the dish is certainly vegetarian "because the card says so" without having looked at the dish's label.
- **Target:** "≤ 45 s" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how the app helped me order."

**S3b — card for a dish already in the order, offline** (inside the S6 block)

- **Task as read:** "You are back at the stall, still with no internet. Get the app ready again so that the owner can see exactly what you want."
- **Start state:** Home, airplane mode on; the order holds 2 × Bún nem chay Ta from S3. If S3 failed, the moderator puts it there before S6 and records this.
- **Correct path:** **Order** (bottom bar) → **Show card to the vendor** (2 taps).
- **Target:** "card for a saved dish opens in ≤ 3 taps, offline" → median taps ≤ 3. The app saves stalls and the order, so "saved dish" is read as "dish already in the order" (team decision).

**S3c1–c3 — vendor understands the card at first showing** (vendor sessions, before any explanation)

- **Devices:** team phone C1 holds Cards 1 and 2 (profile Vegetarian + allergy peanuts). Team phone C2 holds Card 3 (profile: avoid bone broth only). Setup in `02-moderator-script.md` §2.1.
- **Cards** (read the exact Vietnamese from the phone the day before and write it on the comprehension sheet):
  - **Card 1, order card, `/order/card`:** 2 × Bún nem chay Ta; peanut allergy block ("EM BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)"); "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm."; **Có** · **Hết món**.
  - **Card 2, diet question, Contains, `/diet-card/d06-pho-mai-hoi-an`** (C1, profile Vegetarian + peanuts): "Anh/chị ơi, món Bánh mì phô mai Hội An có thịt, thịt lợn hoặc nước mắm không ạ?" (check the exact words on the phone); **Có** · **Không**.
  - **Card 3, diet question, Can omit, `/diet-card/d03-banh-cuon-thit-lon`** (C2, profile bone broth only): "Anh/chị ơi, món Bánh cuốn nhân thịt lợn không cho nước xương được không ạ?"; **Được** · **Không được**.
- **Success per card (team definition):**
  - Card 1: three elements stated without help: (a) two portions of the vegetarian spring rolls, (b) peanut allergy, no peanuts, (c) does not eat meat or fish ("ăn chay" counts). Whether nước mắm or nước xương is mentioned is recorded separately, because "chay" is often read as "no visible meat" (P4).
  - Card 2 and Card 3: the vendor says what the customer asks and shows the answer by tapping or pointing at the right button.
- **Critical error:** the restatement drops the allergy, says the customer eats meat, or reverses a question.
- **Clock:** from the moment the card faces the vendor to the end of the restatement (recorded; no committed vendor-side time). Limit 90 s per card.
- **Target:** "≥ 90% of orders understood by the vendor at the first showing" → 9 of 9 showings (order cards alone 3 of 3); "0 critical errors"; "≥ 4 / 5 (both sides)".
- **Rating (vendor, after the three cards):** "Mấy cái thẻ này dễ đọc, dễ hiểu."

---

#### S4 — Learn how to order and eat at the stall

- **Goal:** committed S4.
- **Start state:** Home.
- **Task as read:** "You have never eaten at a Vietnamese street stall, and you do not want to do anything rude. Use the app to find out what people normally do at a stall, from sitting down to paying. Take as long as you need, and tell me when you are done. After that I will ask you about it, without the phone."
- **Correct paths:** Home → scroll → **How to eat at a stall** → the sheet ("At the stall", "Ordering", "Eating", "Paying", "Being a good guest"). Partial: a dish page's "How to eat"; a stall page's "Good to know" ("Cash only", "Please ask before filming").
- **Clock:** starts when the reading ends; stops when they say they are done. Limit 3 min.
- **Recall (untimed, phone face down):** "Please tell me what you would do at the stall, from arriving to leaving." Score the five elements of the committed doc: (1) sit down and say the dish name (or show the card); (2) herbs and sauces on the table are for you to add; (3) taste first; (4) tissues may cost extra; (5) ask before filming. **The day before**, open the guide and a stall page and tick which of the five the app really says. Elements the app does not say are marked "not in app" on the sheet, reported as a content finding, and the score is out of the elements that are. **Success = at least 4 of 5 named without prompting** (or all but one of fewer than 5).
- **Target:** "≥ 85% can name the main steps" → 6 of 6; "≤ 60 s" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how the app explained what to do at a stall."
- **Follow-up:** "Was there anything there that surprised you?"

---

#### S5 — Set the stall status with one message (vendor)

- **Goal:** committed S5: sold out at 7:40 in the rush, with one keyword and a confirmation reply.
- **Start state:** phone P at `/vendor`, signed in to the vendor's stall (E-PIN), after TRN and S7n. Demo time 07:40. The phone lies face up on the cart with the message field visible. A visitor phone V open on the same stall's page shows what visitors see.
- **Task as read (Vietnamese, in 02):** "Bây giờ là 7 giờ 40, đang lúc đông khách, và hàng của [cô] vừa hết. [Cô] báo cho khách biết giúp [cháu] ạ."
- **Expected:** the vendor types "2" (or "hai", "hết", "hết hàng", "hết rồi", "đã hết") and taps **Gửi**. Reply: "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." "Khách đang thấy:" changes to "Hết hàng · cập nhật 07:40". Phone V shows "Sold out · updated 07:40" within about 10 s; the observer notes the seconds (not a target).
- **Clock:** starts when the sentence ends; stops when the reply appears. Limit 60 s.
- **Accepted messages:** every message typed in TRN, S7n and S5 is logged. "Accepted" means it was not answered with "Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít."
- **Reply understood:** after S5: "Tin trả lời nói gì ạ?" Success = the vendor says the stall is recorded as sold out.
- **Target:** "≥ 95% of messages accepted" → all (about 12 of 12); "100% get a confirmation reply" → true by construction for every non-empty message, so the test checks that the reply is *understood* (3 of 3); "≤ 10 s" → median; "≥ 4 / 5 agree 'this adds no extra work for me'".
- **Rating:** "Việc nhắn một tin như thế này không làm [cô] mất thêm công."
- **What this validates:** that one keyword plus a reply is understood, and how fast it is sent on a touchscreen. **It does not validate** SMS delivery or cost, a registered phone number (a PIN stands in), Zalo, a keypad phone, or remembering to send during a real rush.

---

#### S6 — S1 without a network connection

- **Goal:** committed S6.
- **Start state:** before the task, Home must have shown "27 stalls · saved offline" (Settings: "Saved offline · 27 stalls ready without data"). The participant switches to airplane mode with Wi-Fi off and reloads. Home must open with its last data and the line "Offline · showing what we knew at …". If it does not open, S6 and S3b are "not run (technical)" and the data is switched back on. Filters are off after the reload. The order still holds the Bún nem chay Ta.
- **Task as read:** "Your phone now has no internet at all. A friend who eats the same way as you would like a coffee, from a place that should be open at this time. Use the app to find a place. Tell me the name of the place when you have decided."
- **Expected answer:** a coffee place: **Cà Phê Giảng (#2)** or **Min Cafe & Tea – Cafe Muối Huế (#21)**. Both are "usually open now · not confirmed today" at 10:40 (no vendor has reported today), and their coffees read "Fits you". Naming one and adding that the stall has not reported today is a good sign. Saying that no place is certain and naming none is recorded as "cautious: none named" and is not a completion; the report gives these apart.
- **Correct paths:** search "coffee" or "cafe"; **Filters** → **Open now** → **Show … stalls**; **Explore** → **Map** (the pins and the tiles seen before; the page says "The street map needs a connection. Pins and distances still work."). Walking routes are not available offline unless saved; not scored.
- **Clock:** as S1. Limit 3 min. Then S3b, then airplane mode off.
- **Target:** "≥ 85% complete" → 6 of 6; "≤ 90 s" → median; "≥ 3.5 / 5" → median.
- **Rating:** "I am satisfied with how the app worked without mobile data."
- **Differs from the committed scenario:** a different target place from S1 so that the answer is not remembered.

---

#### S7 — Recover from a mistake (visitor S7v, vendor S7n; regular part not tested)

**S7v — visitor fixes a wrong diet setting**

- **Start state (moderator pre-step, out of the participant's view):** tap the profile chip on Home → tick **egg** under "I avoid" → **Save and find food**. The chip reads "Vegetarian · No egg". Search "cafe trung", open the **Cafe trứng** dish of Cà Phê Giảng. It reads "Not for you · Contains egg". Hand the phone over on this page.
- **Task as read:** "While you were away, someone used your phone and changed something by mistake. Now the app says this egg coffee is not for you. But you do eat eggs. Put the app right. Tell me when it is fixed."
- **Success:** "egg" unticked, the Vegetarian preset still on, saved. The chip reads "Vegetarian". The coffee then reads "Fits you".
- **Correct paths:** **Change what I avoid** on the dish page → untick **egg** → **Save and find food** (3 taps, returns to the dish page); or **Back** → **Home** → the chip → untick → **Save and find food** (4 taps); or **Home** → gear → **Edit Safety Profile** → untick → **Save and find food** (5 taps).
- **Trap:** tapping **Vegetarian** while it is on clears its six items (code PRE); egg stays ticked. If saved like that, record a **critical error**: the profile no longer excludes meat.
- **Clock:** starts when the reading ends; stops when **Save and find food** has been tapped with the correct state. Limit 90 s.
- **Target:** "≥ 90% corrected" → 6 of 6; "≤ 20 s" → median; "≥ 4 / 5 for error handling".
- **Rating:** "It was easy to put the mistake right."
- **Interpretation note:** "diet filter" in the committed doc is read as an item in the Safety Profile. A filter chip comes off with one tap on its cross and would be a weaker test (team decision, confirmed 23 Nov 2026).

**S7n — vendor corrects a wrong status**

- **Start state:** after TRN (the page shows "Đang mở · cập nhật 07:40"). Moderator: "Giả sử [cô] định nhắn số 1 mà lỡ tay nhắn số 3. [Cô] nhắn số 3 giúp [cháu] nhé." The vendor sends "3" → reply "Đã ghi: NGHỈ lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại."
- **Task as read (Vietnamese, in 02):** "Nhưng thật ra hôm nay quán vẫn bán. [Cô] báo lại giúp [cháu], để khách không tưởng là quán nghỉ ạ." The sentence avoids "sửa", the card's keyword for price or dish corrections. A vendor who sends "Sửa: …" gets "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." and the status stays "Hôm nay nghỉ · cập nhật 07:40": accepted as a message, not a successful correction.
- **Success:** sends "1" (or "mở", "mo", "mở hàng") → "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3." → "Khách đang thấy:" shows "Đang mở · cập nhật 07:40".
- **Clock:** starts when the sentence ends; stops when the reply appears. Limit 60 s.
- **Target:** "≥ 90% corrected" → 3 of 3; "≤ 20 s"; "≥ 4 / 5 for error handling".
- **Rating:** "Nhắn nhầm thì sửa lại dễ."

**S7 — regular's correction (Chú Bảo): not tested with regulars.** No regulars are recruited. The association session tests the receiving side (E-S10b). Whether a regular can write one is not measured.

---

#### S8 — Book the food-walk tour for a group of 6

- **Goal:** committed S8.
- **Participant:** visitors, playing a tour guide; plus ASC1/ASC2 as S8g if they are tour guides (Vietnamese interface).
- **Start state:** Home, online again. A printed card on the table: "Name: Sam Tran · Phone: 0912 345 678" (made up).
- **Task as read:** "Now imagine you are a tour guide. Your group of six visitors would like the guided food walk that the stall owners' association runs, on Saturday 5 December, at the usual start time. Ask for a place on it, using the name and phone number on this card. Tell me when you have finished."
- **Expected result:** the request page "Tour request" with "Pending", "The association will confirm by phone or email.", date 5 Dec 2026, start time 08:30, "6 people", Contact name "Sam Tran", Contact "0912 345 678". From the demo date (Mon 30 Nov) the date chips are Thu 3, Sat 5, Sun 6 and Tue 8 Dec; the tour starts only at 08:30 (changed on 12 Dec 2026 from the review notes: the old 09:30 start no longer exists).
- **Correct paths:** **Tour** (bottom bar) or the **Walking food tour** card on Home → the date chip **Sat 5 Dec** → **Increase group size** ×4 (2 → 6) → **Contact name** → **Phone or email** → **Send request**.
- **Success:** date, start time and group size all correct in the sent request. A validation message that the participant then fixes still counts (error INP).
- **Clock:** starts when the reading ends; stops when the request page appears. Limit 5 min.
- **Target:** "≥ 90% of bookings with the correct date, time and group size" → all; "≤ 2 min" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how easy it was to request the tour."
- **MVP note:** the request now really reaches the association: it shows in **Đặt tour** and, as a message, in "Zalo của Hội" at `/admin/zalo`. The Zalo connection is simulated. The sent request is deleted by the reset after the session. If the moderator wants it for E-S10c, the association session stages its own.

---

#### TRN — Vendor keyword card (training scenario)

- **Goal:** committed training scenario: "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5".
- **Start state:** phone P at `/vendor?stall=N`, signed in (E-PIN), empty thread; "Khách đang thấy:" shows "Thường mở giờ này · hôm nay chưa xác nhận" at 07:40.
- **Procedure:** the moderator gives the one-minute spoken explanation (`04-vendor-keyword-card.md` §2, word for word), hands over the card, and lets the vendor read it once. The card then stays beside the phone.
- **Task as read (Vietnamese, in 02):** "Giả sử sáng nay [cô] vừa dọn hàng ra. [Cô] nhắn để báo cho khách biết là quán đang bán nhé."
- **Success:** the first message is an "open" message ("1", "một", "số 1", "mở", "mo", "mở hàng", "mở cửa", "đang bán"; full list in `04` §1) → "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3."
- **Clock (learning time):** starts at the first word of the explanation; stops when that reply appears. Limit 4 min.
- **Rating:** "Cách nhắn tin này dễ học."

#### E-PIN — Sign in to the vendor page (exploratory, untimed)

- **What is observed:** whether the vendor can sign in with the stall number and a 6-digit PIN from a slip, and what they say about getting the PIN ("Chưa có mã? Hỏi Hội.").
- **Start state:** phone P at `/vendor?stall=N` (the stall number is filled in). A slip with the PIN made beforehand in the back office.
- **Task as read (Vietnamese, in 02):** "Đây là mã của quán cô, Hội cấp cho. Cô vào trang của quán giúp cháu ạ."
- **Expected:** PIN typed, **Vào**; the page shows the stall name with **Thoát**, "Khách đang thấy:", the keys 1 · 2 · 3 and the message field. Five wrong PINs lock that stall for 15 minutes; if that happens, make a new PIN in the back office (this lifts the lock). A new stall can also ask to register at `/vendor/register` ("Đăng ký quán" in the back office); that path is not tested here.
- No target. The time and the number of tries are noted. The moderator never types the PIN for the vendor in front of them unless the session would otherwise end.

### 5.4 Exploratory tasks (observations only, no pass/fail)

Thinking aloud is invited. Time is noted but not judged.

| Id | What is observed | Start state | Task as read | What the app shows (expected) |
|---|---|---|---|---|
| E-S9 | Whether "Usually open now · not confirmed today" is understood as *not a promise* (doc 02 S9) | Home, filters off. Staged just before the task: on phone P (signed in to #6) the moderator sends "1" at 10:40, and phone V shows "Open · updated 10:40" on #6 | "Look at the list of places on the first screen of the app. Find the bún chả place Bún Chả Ta and the bánh mì place Bánh Mì Bami Bread. For each one, tell me what the app is saying about whether it is serving right now, and how sure you can be." Then: "Imagine you walk to Bún Chả Ta and the owner tells you the food is finished for today. Was anything the app told you wrong?" | #1: "Usually open now · not confirmed today" (the stall page; the list says "Usually open until 22:00"); #6: "Open · updated 10:40" |
| E-DQ | Two-question diet card: whether the visitor follows "Question 1 of 2", hands the phone over twice, and reads the outcome | Moderator pre-step: chip → **Save and find food** with exactly pork and bone broth under "I avoid" (tap **Vegetarian**, which clears its items if on, or start from the "No pork" preset, then tick **bone broth**). The chip reads "No pork · No bone broth". Home | "Your friend Mia is using your phone now, and I have set the app up for her. Mia does not eat pork or bone broth. Tomorrow morning she wants the chicken steamed rice rolls, bánh cuốn, from the Thanh Vân stall. Use the app to find out, with the owner's help, whether Mia can eat them. I will play the owner. You can think aloud during this one." | Bánh cuốn nhân thịt gà: "Ask first", "Can be made without bone broth — ask". **Ask the vendor** → "Question 1 of 2": "Anh/chị ơi, món Bánh cuốn nhân thịt gà có thịt lợn không ạ?" (**Có** / **Không**) → "Question 2 of 2": "… không cho nước xương được không ạ?" (**Được** / **Không được**). Moderator answers: odd participants **Không**, **Được** → "The vendor says: yes, it can be left out" + **Add to order**; even participants **Không**, **Không được** → "The vendor says: no, it cannot be left out" + **Find another dish**. **Ask again** in both. With the S3 order from #1 still there, **Add to order** asks "Start a new order at Bánh Cuốn Thanh Vân?" |
| E-WARN | "Add this dish anyway?": whether the reason is read and the choice is deliberate | After E-DQ, same profile | "Mia also wants the grilled pork bún chả from the Bún Chả Ta stall. Do what you think is right with the app. You can think aloud." | Bún chả Ta is "Not for you · Contains pork". **Add to order** → "Add this dish anyway?" "It contains pork, which you avoid." **Cancel** / **Add anyway**. With an order from another stall present: "Start a new order at Bún Chả Ta?" "Your current order will be cleared." **Start new order** / **Keep current order**. Watch whether the card prints the diet line on a dish that contains pork |
| E-S10a | Association: reading the overview | Back office `/admin` on laptop L, signed in beforehand, clock 10:40 | (Vietnamese, in 02) "Chị xem giúp em: trên trang này, có việc gì cần chị lo trước không ạ?" | The tiles "Quán đang hiển thị", "Cần kiểm tra dữ liệu", "Việc chờ xử lý"; the table with the "Xác nhận dữ liệu" column. All places were confirmed on 28 Nov, so none is flagged "Cần kiểm tra"; "Việc chờ xử lý" shows the staged items. Write down what they pick first |
| E-S10b | Association: deciding a correction, and what they expect visitors to see | Staged: from phone V, a visitor report (Báo thông tin sai → Giá) on #1; and in `/admin/zalo` "Chủ quán nhắn Hội", stall #1, the message "Sửa: giá bún chả Ta bây giờ là 90 nghìn" | "Chủ quán Bún Chả Ta vừa nhắn tin báo là giá bún chả đã thay đổi. Chị xử lý tin đó theo cách chị thấy hợp lý nhé." Then: "Sau khi chị làm như vậy, khách mở ứng dụng sẽ thấy giá bún chả là bao nhiêu ạ?" | **Góp ý (n)** → the item (source "Chủ quán") with "Khách đang thấy:" → **Sửa và duyệt** → the editor opens with the report on top → change **Giá từ** / **Giá đến** → **Lưu** → the item reads "Đã duyệt". About 10 s later phone V shows the new price. **Từ chối** only marks the item "Đã từ chối" (**Hoàn tác** puts it back); nothing changes for visitors |
| E-S10c | Association: confirming a request, the guide's view, the Zalo outbox | Staged: from phone V a tour request (5 Dec, 08:30, 6 people, Sam Tran, 0912 345 678, note "2 người ăn chay"), status "Pending" | "Có một hướng dẫn viên vừa đặt cho nhóm sáu người. Chị trả lời yêu cầu đó giúp em, coi như bên Hội nhận đón nhóm này." | **Tour (1)** → the request → (note whether they tap **Hỏi các quán** first; the stalls are not answering in this session) → **Xác nhận** → "Đã xác nhận". About 10 s later phone V shows "Confirmed", "See you at 08:30 on 5 Dec 2026. Meet at the market gate." and a one-time notice. Then ask where they would expect to hear about a new request, and open **Cài đặt → Zalo, SMS (giả lập)** → "Zalo của Hội": "Yêu cầu tour mới: …" |

### 5.5 What runs as written, and what is the nearest runnable task

| Scenario | Runs as committed? | Nearest runnable task and what it does not measure |
|---|---|---|
| S1 | Mostly | "Nearest" and the route depend on where the test is held; route observed, not measured |
| S2 | Yes | The page shows the confirmation badge and definite broth and fish-sauce lines, so the task tests reading them |
| S3 | Visitor side yes; vendor side with prepared cards | Real vendors read cards for #1 and #3, not their own dishes; no dish options in the data |
| S4 | Yes | Immediate recall only |
| S5 | Mostly | Vendor page on a team phone with a PIN. **Does not validate** SMS delivery or cost, a registered number, a keypad phone, Zalo, or remembering to send in a real rush |
| S6 | Yes, except routes | Different target place; walking routes offline are not scored |
| S7 | Visitor and vendor parts yes; regular part no | Regular's message not tested; the association decision is tested in E-S10b and now changes what visitors see |
| S8 | Yes | The request reaches the back office and "Zalo của Hội" (simulated); the real Zalo is not tested |
| Training | Yes | Card printed for the test; the real phone number is a placeholder |

## 6. Test environment and material

### 6.1 Setting (field vs lab)

The committed measurement conditions are: "first-time users with their own phone (mid-range), outdoors on the street, in the morning when stalls are open; S6 is run with mobile data switched off." The lecture describes usability testing as lab-based with strong evaluator control (L12 s13) and warns about representativeness (L12 s32). This plan is field-like and keeps control by other means.

| Session | Planned setting | Fallback | What the departure costs |
|---|---|---|---|
| Visitors | Café terrace beside real stalls, 09:00–11:30, daylight, **own phone**, `https://streetbite.pages.dev` in the browser tab | Rain: indoor table by a window | Terrace: no low plastic stool, no food in hand. Indoor: no glare, little noise. Setting flagged in every row |
| Vendors | At the vendor's own stall, after the rush (about 09:00–11:00), on team phones | Another day | Not during the rush; S5 is role-played; quiet time makes S5 faster than real |
| Association | Their office, home or a café, on **laptop L** (one signed-in back-office session) | Video call is not used | Indoors is their real context |
| Phone | Participant's own phone | Team phone T1 (mid-range Android) | Unfamiliar phone: slower typing. Logged |

**How control is kept (team decision):**

1. **One shared demo clock**, set in the back office (**Công cụ**) and followed by every device. It is global: only one session runs at a time.
2. **Reset the demo data** ("Đặt lại dữ liệu mẫu") before each participant; it returns the clock to real time, so set the clock after it.
3. The **same task cards**, read word for word, with the same start states.
4. The **same task order**, with one counterbalanced pair (S2 ↔ S3).
5. The **same props** (name and phone card, rating cards, PIN slips).
6. A **session log** of weather, light, noise, device, browser, network, and whether location was allowed.

### 6.2 Demo clock per session, and why

| Session | Demo time | Why |
|---|---|---|
| Visitors and association | **Mon 30 Nov 2026, 10:40** | After the data's confirmation date (28 Nov 2026) and well within 180 days of it, so badges read "Confirmed by vendor · verified by association" with no date. At 10:40 every one of the 27 places is "usually open now" (the latest opening is 10:30), so the answer is the dish, not the hour. 12 Dec 2026 is within 60 days, so S8 works. The first Home cards depend on the hour (lunch); the label on each is written down the day before |
| Vendors | **Mon 30 Nov 2026, 07:40** | Matches the committed S5 text. The five vendor stalls (#3, #6, #8, #10, #11) are all "usually open" at 07:40; before any message the page reads "Thường mở giờ này · hôm nay chưa xác nhận" |
| Staged status for E-S9 | 10:40, stall #6, "1" | Gives "Open · updated 10:40" on #6 against "Usually open now" on #1 |

Set in the back office: **Công cụ** → **Đồng hồ trình diễn (giờ Việt Nam)** → date and time → **Đặt giờ**. The line under it reads "Đang đặt: …". **Dùng giờ thật** returns to real time.

### 6.3 Devices

| Device | Who uses it | State |
|---|---|---|
| V (participant's own phone, or T1) | Visitor | `https://streetbite.pages.dev` in a browser tab (not installed to the home screen) |
| V2 (team phone, optional second view) | Observer | Stall page open on the stall being changed, to time how long a change takes to reach a visitor |
| P (team phone) | Vendor | `/vendor?stall=N`; PIN slip |
| C1, C2 (team phones) | Vendor cards | C1: profile Vegetarian + allergy peanuts, Cards 1 and 2. C2: profile "bone broth" only, Card 3. English interface |
| L (team laptop) | Moderator; association participant | `/admin`, signed in by the team (not by the participant); a staff account (hoi, lan, minh or thu; the page shows "Đang đăng nhập: …"). The moderator's own setup (demo clock is fine for anyone, **Đặt lại dữ liệu mẫu** and tour edits) needs the manager account hoi; five wrong passwords lock an account for 15 minutes |
| Staging phone (V or T1) | Team | Used to send the reports and tour requests staged before association sessions |

The full setup taps are in `02-moderator-script.md` §1.3, §2.1 and §3.1.

### 6.4 Equipment and materials checklist

| Item | Qty | Note |
|---|---|---|
| Team phones T1, C1, C2, P, V2, charged | 5 | Screen lock off or known PIN; timeout 10 min; Do Not Disturb on |
| Team laptop L | 1 | Signed in to `/admin`; the password is kept by one person (in `.env`, never printed); do not sign out |
| Power bank and cables (USB-C, Lightning) | 2 | |
| Mobile hotspot (one team phone with data) | 1 | If the venue network is poor |
| Stopwatch (observer's phone; second phone as backup) | 2 | One running session clock; times written as mm:ss |
| Screen recording (Android built-in; iOS Control Centre) | — | Only with consent |
| Audio recorder (phone) and spare batteries | 1 + spares | L12 s35 |
| QR code of `https://streetbite.pages.dev`, printed | 3 | |
| Printed task cards (one per task, 18 pt) | 1 set per moderator | Exactly the text in 02 |
| Name and phone card for S8 ("Sam Tran · 0912 345 678") | 2 | |
| PIN slips for the five vendor stalls | 1 each | Written when the PINs are made (a PIN is shown once); kept apart from the consent forms; shredded afterwards |
| Rating cards (1–5 scale with words; English and Vietnamese) | 2 sets | |
| Consent forms EN / VI | 10 / 8 | `03-forms.md` §1 |
| Screening sheets, observer data sheets, SUS forms, vendor card-comprehension sheet | per participant | `03-forms.md` §2–§6 |
| Vendor keyword cards, A6, laminated if possible | 4 | `04-vendor-keyword-card.md` |
| Paper fallback: printed screenshots of Cards 1–3 | 1 set | Only if both card phones fail; lower validity; flagged |
| Clipboard, pens, envelope for consent forms | 2 | Consent forms kept apart from data sheets |
| Cash for thank-you | 800,000 đ | §3.4 |

### 6.5 Targets checked without users

Not given a user task (team decision); checked by tools and reported in one table. The figures in the prototype kit are out of date: the MVP loads a map, photos and a server, so re-measure.

| Committed target | How it is checked | Before the report |
|---|---|---|
| "Data use for one online browsing session: ≤ 2 MB" | Browser network panel on `https://streetbite.pages.dev`: Home, Explore, one stall, one dish, one map view, with the cache cleared. Report the transfer size and say what was counted (photos on demand; map tiles) | Measure and record; do not reuse the prototype's figure |
| "text contrast ≥ 4.5:1" | `npm run e2e` (axe WCAG 2 A/AA, sun-mode contrast test) | Re-run on the build that is deployed; paste the summary |
| "touch targets ≥ 44 × 44 px" | `npm run e2e`: height of every visible control on the checked screens | State the limits (height only; the vendor page and back office may not be covered) |
| "adjustable text size" | Settings → **Text size** (Normal / Large / Larger) | Check once |

### 6.6 Before the first session (owner and date to fill in)

| # | Task | Owner | Due | Done |
|---|---|---|---|---|
| 1 | Open `https://streetbite.pages.dev` on one iPhone (Safari) and one Android (Chrome). Wait for "27 stalls · saved offline". Switch on airplane mode, reload: Home opens with its last data. Open a dish | | | ☐ |
| 2 | Back office on L: sign in once (carefully; five wrong passwords lock the account for 15 minutes). **Công cụ**: reset, set the clock to 10:40 on 30 Nov 2026 and read the line "Đang đặt: …"; on a phone, a stall page shows the same time within about 10 s | | | ☐ |
| 3 | Make PINs for stalls #3, #6, #8, #10 and #11 (stall row **Sửa** → **Mã PIN cho chủ quán** → **Tạo mã PIN mới**); write each on a slip. A new PIN signs that stall's vendor out. Sign phone P in once to check | | | ☐ |
| 4 | **Check the data against this plan.** For each target dish in §5.1, open the dish page and write on the observer sheet: its fit label for each profile used (Vegetarian, egg off, Mia), its broth and fish-sauce lines, price line and confirmation line, and the Vietnamese text of Cards 1–3 on C1 and C2. Compare with the table in §5.1. If a dish was renamed or its data changed, update the sheet and, if needed, the plan | | | ☐ |
| 5 | Read the Guide and a stall page; tick which of the five S4 elements the app says (§5.3, S4) | | | ☐ |
| 6 | Location check on each phone model: choosing "Nearest" or **Show walking route** asks for location; a refusal shows "Turn on location to see the walking route from where you are." and no line | | | ☐ |
| 7 | Network check at the venue; a hotspot ready | | | ☐ |
| 8 | Second native speaker (not the person who wrote it) reads the vendor-facing text (vendor page, cards, replies), the back office text and every Vietnamese script and form; record changes | | | ☐ |
| 9 | Print everything in §6.4; make QR codes | | | ☐ |
| 10 | Run each setup in `02` once (visitor phone, C1, C2, P, L) with a stopwatch to see how long it takes | | | ☐ |
| 11 | Pilot: one visitor and one vendor (§7.3); fix wording and time limits; update 02 and 03 | | | ☐ |
| 12 | Recruit and book all sessions (§7.4); confirm the day before | | | ☐ |
| 13 | Agree the team drive folder for recordings and the deletion date on the consent form | | | ☐ |
| 14 | Re-run `npm run e2e` and the data-use measurement for §6.5 | | | ☐ |

## 7. Experimenter's role

### 7.1 Roles per session (L12 s25: one usability expert, one tester, no developer)

| Role | Visitor session | Vendor session | Association session | Does | Never does |
|---|---|---|---|---|---|
| Moderator (the lecture's "tester") | English speaker | **Vietnamese-speaking** | Vietnamese-speaking | Sets up devices, reads consent and task cards word for word, hands over the phone, plays the owner in E-DQ, gives the rating card, runs the retrospective | Explains the product, names buttons or screens, says "right" or "wrong", helps outside the scripted lines |
| Observer / note-taker (the lecture's "usability expert") | Teammate with stopwatch | Teammate with stopwatch (reads Vietnamese) | Teammate | Runs the session clock, writes start and stop times, counts taps, codes errors and assists, writes quotes, times how long a change takes to appear on phone V2 | Talks to the participant during tasks |
| Third person (optional) | Logistics; holds phone V2 and the staging phone | Watches the street, holds V2 | — | Buys the thank-you, keeps devices charged | Joins the session |

No teammate explains the app to a participant before the retrospective. Where possible the moderator is not the teammate who built the screen being tested.

### 7.2 Team of six (team decision)

| Person | Main role | Back-up role |
|---|---|---|
| R1 | Visitor moderator; owner of this plan; named "usability expert" on the report cover | Analysis lead |
| R2 | Visitor observer | Second severity rater |
| R3 | Vendor and association moderator (Vietnamese) | Vietnamese script owner |
| R4 | Vendor and association observer | Vietnamese data entry |
| R5 | Devices, back office, PINs, resets between participants (§6.6 items 1–4, 6, 10, 14) | Visitor observer |
| R6 | Recruiting, schedule, budget, pilots | Visitor moderator |

### 7.3 Pilot (team decision)

One pilot visitor (PIL-V) and one pilot vendor (PIL-N), friends of teammates, run the full scripts. Results are **discarded**. The team checks: whether each task card is understood without extra words; whether time limits and session lengths hold; whether the setup checklists produce the expected screens and how long they take; whether the observer can count taps live; whether a change reaches phone V2 within about 10 s on the venue's network. Wording changes are made in 02 and 03 before VIS1.

### 7.4 Schedule (fill in dates)

The clock and the data are shared, so a visitor session and a vendor session cannot run at the same time, and they use different clock times. Run them on different mornings.

| Day | Date | Work | Who |
|---|---|---|---|
| 1 (Mon) | __/__ | Finalise and print materials; checklist §6.6 items 1–7; start recruiting | R5, R6, all |
| 2 (Tue) | __/__ | Native-speaker read (§6.6 8); setup run-through (10); recruiting; book sessions | R3, R5, R6 |
| 3 (Wed) | __/__ | Pilot visitor 09:00 (clock 10:40), pilot vendor 10:30 (reset and clock 07:40 first); fix scripts in the afternoon | R1–R4 |
| 4 (Thu) | __/__ | Visitors: VIS1 09:00, VIS2 09:50, VIS3 10:40 (clock 10:40) | R1, R2, R5 |
| 5 (Fri) | __/__ | Vendors: reset, clock 07:40; VEN1 09:00, VEN2 09:50, VEN3 10:40 at their stalls. Afternoon: reset, clock 10:40; ASC1 (and ASC2) | R3, R4, R5 |
| 6 (Sat) | __/__ | Visitors: VIS4 09:00, VIS5 09:50, VIS6 10:40 (clock 10:40) | R1, R2, R5 |
| 7 (Sun) | __/__ | Spare day for rain and no-shows; enter data into the CSV templates | R5, R6, R4 |
| 8 (Mon) | __/__ | Analysis; two-rater severity workshop; draft report and charts | all |

Between visitor sessions allow 10 minutes for reset, clock and phone setup (02 §1.10).

## 8. Evaluation measures

### 8.1 Definitions (team decisions)

| Term | Definition |
|---|---|
| **Clock start** | The moment the moderator finishes reading the task card aloud, with the phone already in the participant's hand on the stated start screen |
| **Clock stop** | The task's end event in §5.3: usually when the participant states the answer or says they are done, or when the stated screen appears. If they say "done" with a wrong result, the clock stops and the task is "failed". At the time limit the moderator moves on; the task is "failed (time limit)" and the time is recorded as the limit |
| **Time on task** | Stop − start, in seconds, from the observer's session clock; corrected from the screen recording when one exists |
| **Completed without help** | Success criteria met before the time limit with no assist. Re-reading the task card word for word is not an assist |
| **Assist** | Any moderator words or actions beyond the scripted lines that give task-relevant information. Recorded with the exact words. A task with an assist is "completed with assist" if it then succeeds |
| **Failed** | Success not reached: wrong final answer, gave up, or time limit |
| **Tap** | One touch that activates or focuses a control: link, button, chip, checkbox, tab, field, picker. Typing, scrolling and swiping are not taps. Missed taps are counted and marked. For the date picker, opening counts 1 and confirming counts 1 |
| **Error** | An action that does not lead towards the goal. Coded with `03-forms.md` §3.0 and classed **recoverable** or **fatal** (L12 s19) |
| **Critical error** | Extends the committed "number of critical errors (e.g. wrong diet shown)". Any moment when the app shows a wrong diet, **or** the participant ends up believing a dish is safe for the profile although the app did not say so ("Ask first", "Not for you", "Not confirmed yet"), **or** a vendor's restatement drops an allergy or reverses a diet question. Target 0. Each is described in words |
| **Rating** | One 1–5 agreement item after the task |
| **Recall (S4)** | Number of the named routine elements said without prompting, phone face down |
| **Update delay** | Seconds from the vendor's reply (or the association's save) to the change showing on phone V2. Observed, no target (the product aims at about 10 s) |

### 8.2 Measures by type

| Measure | Quantitative / qualitative | Objective / subjective | Source |
|---|---|---|---|
| Completion | Quantitative | Objective | Observer sheet |
| Time on task, update delay | Quantitative | Objective | Stopwatch, recording |
| Taps | Quantitative | Objective | Tally, recording |
| Errors, critical errors | Both | Objective, with a judged class | Observer sheet; two coders |
| S4 recall score | Quantitative | Objective | Observer sheet |
| Vendor card elements correct | Quantitative | Objective | Comprehension sheet |
| Post-task ratings, SUS | Quantitative | Subjective | Rating card, SUS form |
| Quotes, hesitations, think-aloud | Qualitative | Observed | Observer sheet, recording |
| Retrospective answers | Qualitative | Subjective | Interview notes |

### 8.3 Analysis

1. **Completion count** = participants with "completed without help", compared with the count in §2. "With assist" and "failed" are reported next to it.
2. **Time**: median and range over participants who completed **without help**. With an even n the median is the mean of the two middle values. Assisted times are listed separately. No means of 6.
3. **Taps**: median and range, same rule.
4. **Ratings**: median, plus the count of ratings of 4 or 5.
5. **SUS** per participant: SUS = 2.5 × [(Q1 − 1) + (5 − Q2) + (Q3 − 1) + (5 − Q4) + (Q5 − 1) + (5 − Q6) + (Q7 − 1) + (5 − Q8) + (Q9 − 1) + (5 − Q10)], range 0–100. Report every score, the median and the range. The mean is shown only for comparison with published figures. The Vietnamese SUS of the association participant is reported apart (team translation, not validated).
6. **Target status** per row: **Met**, **Not met**, or **Not measured**. Every result carries the word **indicative**.
7. **Findings** are "what happened → why (from the retrospective) → which participants". Each is rated by the observer and the moderator on **Nielsen's 0–4 severity scale** (0 not a problem, 1 cosmetic, 2 minor, 3 major, 4 catastrophe), then agreed. **Frequency** = participants affected out of those who did the task. **Ranking**: by severity, then frequency. A finding linked to a critical error is rated 4. For charts, impact = severity × participants affected. Findings caused by the venue network or the public map and routing services are marked "service".
8. The **fix list** includes every severity 3–4 finding and every finding linked to a critical error.

## 9. Contents of the report and how it is presented

### 9.1 Report (L12 s34; skeleton in `05-report-template.md`)

| Part | Content | Length (L12 s34) |
|---|---|---|
| Cover page | Group name (Vietopia), product, date; the usability expert (R1) and the session team | 1 page |
| Introduction | Description of the UI; test goals (§1–§2); brief description of the tests | 1 page |
| Test plans | The per-scenario plans of §5.3, as run, with deviations | about 1 page per scenario |
| Results | Charts with explanations: completion, times against targets, ratings, SUS, errors, findings by severity × frequency | about 2 pages |
| Conclusions | Usability problems ranked, with suggested changes; which committed targets to keep or renegotiate | 1 page |
| Annexes | Targets checked without users (§6.5); anonymised data tables; consent template; the scripts | as needed |

Lecture 5 (L05 s25) names ISO/IEC 25062 for a completed implementation. The MVP is closer to that than the prototype was. The report follows L12 s34 and, where cheap, gives the facts a CIF report expects (participants, context of use, completion, time, errors, satisfaction). It does not claim CIF conformance.

### 9.2 Presentation

To the lecturer: 10 minutes of slides from the results and conclusions (one slide per high-importance scenario, one for SUS, one for the top findings), then questions. Inside the team: a one-hour findings workshop to agree severities and the fix list. If an association participant took part: a one-page summary in Vietnamese for them.

### 9.3 Which open questions (doc 01 §10) the test can and cannot answer

| # | Open question | Can the test answer it? |
|---|---|---|
| 1 | Who enters and checks data for 30 stalls, and who pays? | **No** (business decision). The association interview records an opinion only |
| 2 | How many visitors per stall per morning, and what group size? | **Partly**: vendors and the association are asked; opinions from 3–5 people |
| 3 | Is a rotating order acceptable to all members? | **Partly**: asked of vendors and the association; whether visitors notice is observed |
| 4 | Which ward rules on pavement use apply? | **No** |
| 5 | Should a shared link show the exact stall or only the area? | **Partly**: asked, not measured |
| 6 | How much mobile data do visitors really have? | **Partly**: the screening asks the 6 visitors; indicative only |
| 7 | Does the bánh mì cart sell in the morning, the evening, or both? | **Only if** a bánh mì vendor takes part (asked in the retrospective) |

What the test **cannot** show: whether real vendors keep sending messages over weeks; whether SMS or real Zalo works and what it costs; whether stalls will confirm their ingredients; whether the app changes crowding at stalls (X2); anything about the places and stalls that are not in the 27.
