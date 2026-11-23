# StreetBite — Usability Test Plan

Version 1.0 · prepared 23 Nov 2026 · Team Vietopia · HCI / UI-UX (lecturer Trinh Thanh Trung) · Topic D5

This plan follows the test-plan contents in Lecture 12, slide 35 (L12 s35), in that order. Sources:

- **Committed doc**: the team's *Usability Requirements Document* (15 Nov 2026), §2–§3: context of use, scenarios S1–S8, measurement conditions, target values, vendor keyword-card training scenario. Quotes from it are in "double quotes".
- **Repo docs**: `docs/requirements/01`–`04`, `docs/roadmap.md`.
- **The app**: `app/src/` (labels from `i18n/en.ts` and `vi.ts`, seed data from `data/stalls.ts` and `data/dishes.ts`).
- **Lecture**: L12 (Evaluation), L09 s22 (Wizard of Oz), L05 s25 (ISO/IEC 25062).

Anything marked **(team decision)** is the team's choice. The lecture and the committed doc do not prescribe it. The lecture gives no questionnaire, no severity scale, no consent procedure and no rule for small samples. The "Annex C" that the committed doc points to was never supplied by the course. For those gaps this plan uses outside sources and names them: SUS (Brooke 1996) and Nielsen's 0–4 severity scale.

**Team decisions confirmed (23 Nov 2026).** The product owner confirmed all ten team decisions that this plan had left open: (1) demo times, visitors 23 Nov 2026 10:40 and vendors 07:40; (2) S2 ↔ S3 as the counterbalanced pair; (3) the S6 target dish (Cà phê trứng Chú Tư, #11); (4) the reading of "diet filter" in S7 as an item in the Safety Profile; (5) the success rules for each task; (6) SUS and ratings compared with the median; (7) participant codes VIS / VEN / ASC; (8) the moderator playing the owner in the diet-question task; (9) vendors typing their message instead of tapping the quick keys; (10) the budget, set to 800,000 đ to cover the pilot sessions.

Companion files: `02-moderator-script.md` (word-for-word scripts and setup taps), `03-forms.md` (everything to print), `04-vendor-keyword-card.md`, `05-report-template.md`, `results-template.csv`, `sus-template.csv`.

---

## Summary (one page)

**What is tested.** StreetBite is a working prototype: an installable mobile web app in English and Vietnamese that runs on the device with seed data for 8 fictional stalls. The test covers the visitor app, the vendor message simulator (stands in for one-digit SMS) and the association back office.

**Why.** This is a formative evaluation of a prototype (L12 s27). It checks the prototype against the committed targets for S1–S8, the vendor keyword-card training scenario and SUS ≥ 70, and it finds usability problems to fix before the MVP.

**Method.** *Performance measurement* (L12 s23): first attempt, timed, no prompting, no thinking aloud during timed tasks. This gives effectiveness and efficiency. Satisfaction is added with a one-question rating after each task, the SUS after all visitor tasks, and a short *retrospective* interview about what was observed (L12 s24). The reason for the mix: the lecture's comparison table (L12 s25) shows that performance measurement covers effectiveness and efficiency but not satisfaction, and that retrospective testing covers all three.

**Who.** 6 international visitors (the L12 s25 number for performance measurement). At least 2 of them follow a diet or have a food allergy, and at least 1 has been in Vietnam less than a month. 3 stall vendors: at least 1 with a basic phone and at least 1 over 50. 1–2 association or tour-guide participants (a real one if the team can find one, otherwise a proxy, reported as such). Each session has one moderator and one observer (L12 s25: 1 usability expert, 1 tester).

**Where and when.** Field-like sessions in the morning after the rush: visitors on a pavement café terrace next to real stalls; vendors at their own stall. If it rains, visitors move indoors to a table by a window. Control is kept in the field with a fixed demo clock (23 Nov 2026), a reset between participants, the same task cards read word for word, and the same task order with one counterbalanced pair (S2 ↔ S3).

**What is measured.** Per task: completion (without help / with assist / failed), time on task, taps, errors (recoverable or fatal) and critical errors (L12 s19 "Accuracy"; L12 s7 "Safety"), a 1–5 rating, and for S4 recall. Results are reported as counts ("5 of 6"), medians and ranges, never means of 6. With this sample **every percentage target in the committed doc means "all participants"**. Results are indicative, not statistical.

**What the prototype limits.**
- No backend, so vendor messages, association actions and the visitor's view of them are staged on one device. This is a Wizard-of-Oz-style stand-in (L09 s22).
- No real SMS or Zalo.
- Offline mode needs the production build on HTTPS.
- Stalls and dishes are fictional.
- Walking routes are not part of the prototype.

Each limit is handled in §5.3 and §6.

**Output.** A usability testing report in the L12 s34 structure (`05-report-template.md`), presented to the lecturer. It lists usability problems ranked by severity × frequency, with suggested changes.

---

## 1. Purpose of the test

1. Check whether first-time users can do the committed scenarios S1–S8 with the prototype, and how close they come to the committed target values. Targets are compared, not proven, because the sample is small.
2. Check whether the vendor keyword card and its one-minute explanation meet the committed training targets.
3. Find and rank usability problems, especially any that can make a visitor believe a dish is safe when the app did not say so. That is the *Safety* goal of L12 s7.
4. Observe how users handle the parts that have no target yet: the status honesty of S9, the association's daily review in S10, the two-question diet card and the "Add this dish anyway?" warning.

This is formative (L12 s27): the prototype is judged against the team's own stated goals in order to change the design. The test does not show that the product is usable in general.

## 2. Problem statements and test objectives

| # | Question the test answers | Scenario(s) | L12 s7 goal |
|---|---|---|---|
| Q1 | Can a first-time visitor find a stall that serves a dish fitting their diet and is open now, in ≤ 60 s and ≤ 4 taps, online and offline? | S1, S6 | Effectiveness, efficiency |
| Q2 | Do visitors read broth base, fish sauce, price and confirmation correctly, and do they trust the diet tags? | S2 | Effectiveness, safety, satisfaction |
| Q3 | Do visitors build the order card quickly, and do vendors understand the order card and the diet question cards at first showing? | S3 | Effectiveness, efficiency, safety |
| Q4 | After reading the app, can visitors name the main steps of the stall routine? | S4 | Effectiveness (recall, L12 s19) |
| Q5 | Can a vendor set the stall status with one message in ≤ 10 s after one short explanation, and correct a wrong one? | S5, S7, training | Effectiveness, efficiency, satisfaction |
| Q6 | Can a visitor put right a wrong diet setting in ≤ 20 s? | S7 | Error tolerance |
| Q7 | Can a guide request the tour with the correct date, time and group size in ≤ 2 min? | S8 | Effectiveness, efficiency |
| Q8 | Is overall visitor satisfaction SUS ≥ 70? | all visitor tasks | Satisfaction |
| Q9 | Where do users misread the honest status lines, the fit labels, the two-question diet card and the add warning? | S9, exploratory | Safety (observations only) |
| Q10 | Can an association member review stale stalls, decide a correction and confirm a tour request without help? | S10 | Observations only |

### Traceability: scenario → users → committed target → how measured here → count that meets it

Percentages become counts and are rounded **up**: 90 % of 6 is 5.4, so 6 of 6 is needed (team decision). Time and tap targets are compared with the **median and range**. A rating target "≥ 4 / 5" is met when the **median rating** is ≥ 4; the count of ratings of 4–5 is also reported (team decision).

| Scen. | Users here | Committed target (quoted) | How it is measured here | Count that meets it with this sample |
|---|---|---|---|---|
| S1 | 6 visitors | "≥ 90% complete without help"; "≤ 60 s and ≤ 4 taps"; "≥ 4 / 5" | Task S1 on Home at demo time 10:40, Vegetarian profile already set in T0; first attempt, timed, taps counted | **6 of 6** without help; median time ≤ 60 s; median taps ≤ 4; median rating ≥ 4 |
| S2 | 6 visitors (all play vegetarian; ≥ 2 really have a diet) | "≥ 95% read the diet information correctly"; "≤ 30 s"; "≥ 4 / 5; ≥ 80% of vegetarian users agree 'I trust the diet tags'" | Task S2 on Phở chay: four answers checked against the dish page | **6 of 6** correct; median ≤ 30 s; median rating ≥ 4; "I trust the diet tags" rated 4–5 by **5 of 6** (reported again for real vegetarians only) |
| S3 | 6 visitors (card building); 3 vendors (card comprehension) | "≥ 90% of orders understood by the vendor at the first showing; 0 critical errors (wrong diet shown)"; "≤ 45 s; card for a saved dish opens in ≤ 3 taps, offline"; "≥ 4 / 5 (both sides)" | Visitor task S3 (timed); visitor task S3b offline (taps); vendor sessions: 3 prepared cards each, vendor restates before any explanation | **9 of 9** card showings understood (3 vendors × 3 cards; order cards alone 3 of 3); **0** critical errors in all sessions; visitor median ≤ 45 s; S3b median taps ≤ 3; median rating ≥ 4 for visitors and for vendors |
| S4 | 6 visitors | "≥ 85% can name the main steps"; "≤ 60 s"; "≥ 4 / 5" | Task S4 timed reading, then recall without the phone, scored on the 5 elements the committed doc names | **6 of 6** name ≥ 4 of 5 elements; median ≤ 60 s; median rating ≥ 4 |
| S5 | 3 vendors | "≥ 95% of messages accepted; 100% get a confirmation reply"; "≤ 10 s, one keyword message, no app, after one short explanation"; "≥ 4 / 5 agree 'this adds no extra work for me'" | Simulator on a team phone (Wizard-of-Oz stand-in for SMS); sold-out message timed | **All** vendor-typed messages accepted (about 12 of 12); reply comprehension 3 of 3; median ≤ 10 s; median rating ≥ 4 |
| S6 | 6 visitors | "≥ 85% complete"; "≤ 90 s"; "≥ 3.5 / 5" | Task S6 in airplane mode, different target dish from S1 | **6 of 6**; median ≤ 90 s; median rating ≥ 3.5 |
| S7 | 6 visitors, 3 vendors (regulars: not tested) | "≥ 90% corrected"; "≤ 20 s"; "≥ 4 / 5 for error handling" | Visitor: wrong diet item planted by moderator; vendor: wrong "3" then correction | **6 of 6** visitors and **3 of 3** vendors; median ≤ 20 s for each group; median rating ≥ 4 |
| S8 | 6 visitors acting as guides (+ ASC participant if a guide) | "≥ 90% of bookings with the correct date, time and group size"; "≤ 2 min"; "≥ 4 / 5" | Task S8 on the tour form; request checked on the request page | **All** (6 of 6, or 7 of 7 / 8 of 8); median ≤ 120 s; median rating ≥ 4 |
| Training | 3 vendors | "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5" | One-minute explanation, card read once, first message | **3 of 3**; median ≤ 120 s; median rating ≥ 4 |
| SUS | 6 visitors | "Overall visitor satisfaction: SUS score ≥ 70" | SUS (Brooke 1996), English, after all tasks | median SUS ≥ 70 (every score listed) |
| S9, S10, diet question (two questions), add warning | visitors; ASC | none | Exploratory, observations only | no pass/fail |

The cross-scenario targets for data use, contrast and touch targets are checked without users (§6.5).

## 3. Participant profile

### 3.1 Groups and numbers

| Group | n | Code (team decision) | Quotas |
|---|---|---|---|
| International visitors | 6 (+1 pilot) | VIS1–VIS6 (pilot PIL-V) | ≥ 2 follow a diet or have a food allergy; ≥ 1 in Vietnam < 1 month; mix of iOS and Android if possible |
| Stall vendors (owner or family helper) | 3 (+1 pilot) | VEN1–VEN3 (pilot PIL-N) | ≥ 1 uses a basic (keypad) phone; ≥ 1 aged over 50 |
| Association / tour guide | 1–2 | ASC1–ASC2 | A real association member or tour guide if one can be found; otherwise a proxy, stated as such in the report |

Codes use three letters so they cannot be confused with scenario ids (S1–S10) or screen ids (V0–V13, A1–A3, SIM1). The roadmap planned "5 visitors, 2 vendors, 1 association member"; this plan uses the larger numbers above (team decision, see Report back).

### 3.2 Inclusion and exclusion criteria (team decision)

| Group | Include | Exclude |
|---|---|---|
| Visitors | 18 or older; foreign visitor, exchange student or newcomer in Hanoi; cannot read a Vietnamese menu (a few words is fine); owns a smartphone with a browser updated in the last 2 years; can follow spoken English | Reads Vietnamese well (including heritage speakers); has seen or used StreetBite, or a team demo; studies HCI/UI-UX in this course; works in food service in Vietnam; close friend of a team member (pilots are the exception) |
| Vendors | Runs or helps at a family street-food stall in Hanoi; 18 or older; has time after the rush | Has seen the prototype; a team member's family (allowed for the pilot only) |
| Association / guide | Member or staff of a street-food or neighbourhood association, or a working tour guide; proxy: a Vietnamese adult who takes bookings in their work (homestay, café, club) | Has seen the prototype; studies this course |

### 3.3 Where to recruit in Hanoi

- **Visitors:** hostel receptions and common rooms in the Old Quarter (ask to put up a notice and ask guests in person, mornings); the international offices of HUST and other Hanoi universities (exchange students); language-exchange evenings in cafés; expat and exchange-student social media groups. Screen with the questions in `03-forms.md` §2.1. Fill the diet and "under a month" quotas first.
- **Vendors:** stalls in the team's own neighbourhoods and around the HUST campus where a team member is already a customer. Ask in person after the rush (from about 09:00), never during 06:00–08:00.
- **Association / guide:** ask the vendors who take part which association or ward group they belong to; ask the hostels which food-tour guides they work with. If nobody can be found within the week, use a proxy and say so.

### 3.4 Thank-you (team decision)

- Visitors: the team buys the participant's dish or drink at the session café (about 40,000–60,000 đ).
- Vendors: test after the rush and buy from the stall (at least two portions).
- Association / guide: a drink, and a copy of the results.

The thank-you is given whether or not the participant finishes. Budget: 800,000 đ, which covers the pilot sessions (confirmed 23 Nov 2026).

### 3.5 Ethics and consent (team decision; the course gives no procedure)

The lecture asks "tell users about monitoring? … Is this legal or ethical?" (L12 s33). The team's answer:

1. **Written consent** in the participant's language before anything starts (`03-forms.md` §1: English and Vietnamese). The moderator reads the form aloud to vendors.
2. **No names in notes.** Data sheets, recordings and the report use codes only. Signed consent forms, the only place names appear, are kept apart from the data sheets.
3. **Recording** of the screen and audio only with a separate tick on the consent form. Without it, the observer's sheet is the only record.
4. **No photos of vendors' faces** without explicit consent, as the product itself promises. Photos of hands, phones and the cart are allowed only if ticked.
5. **Right to stop** at any moment without a reason. The thank-you is still given.
6. **"We test the app, not you"**, said at the start and written on the form.
7. **Diet and allergy warning, spoken and written**: "All stalls, dishes and diet information in this prototype are made up for the test. Do not use them to choose real food, especially if you have an allergy." It is repeated before the first diet task.
8. **Data**: kept on one team drive and deleted when the course result is published (date on the form). Only the anonymised data sheets and the report are kept.

## 4. Method

### 4.1 Technique

A formative usability test (L12 s27) in the *usability testing* paradigm (L12 s10): typical users do typical tasks, performance is recorded, the "why" is asked afterwards, and opinions are collected by questionnaire and interview. It combines these methods from L12 s20–25:

| Part | Lecture method | Used for | Rules (team decision where not in the lecture) |
|---|---|---|---|
| Timed tasks | Performance measurement (L12 s23) | Effectiveness, efficiency | First attempt only; task card read word for word; no hints; no thinking aloud; moderator speaks only the scripted lines; as little tester–participant interaction as possible (L12 s23) |
| After each task | One rating item (1–5) | Satisfaction per scenario | Wording from the committed doc where it gives a statement |
| After all visitor tasks | SUS questionnaire (Brooke 1996) | Overall satisfaction | Standard ten items, "system" → "app"; team decision, not from the lecture |
| End of session | Retrospective testing (L12 s24) | Why users did what they did; emotional response (L12 s19) | Short interview about observed moments; replay of 1–2 screen-recording clips if recording was allowed. This is a shortened form of the lecture's "reviewed recorded session together" |
| Exploratory tasks | Observation; thinking aloud invited (L12 s22, s30) | S9, S10, diet question card, add warning | Untimed, no pass/fail |
| Vendor channel | Wizard-of-Oz-style stand-in (L09 s22) | S5, S7 vendor part | The simulator screen stands in for SMS; see §5.3 |

The participants are not asked to think aloud during timed tasks, because talking changes the times that the targets are about.

### 4.2 Design

- Each participant does every task in their group once (within-subjects, single trial).
- Fixed task order with **one counterbalanced pair, S2 ↔ S3** (team decision). Both are high-importance tasks with the tightest time targets (30 s and 45 s), and both use the dish page. Whichever comes first teaches the dish page to the second. Order A (VIS1, VIS3, VIS5) does S2 then S3; Order B (VIS2, VIS4, VIS6) does S3 then S2. The report gives the S2 and S3 medians per order, as an indication only.
- In the exploratory diet-question task the moderator, playing the owner, gives the "safe" answers to odd-numbered participants and the "not safe" answers to even-numbered ones, so both outcomes are seen.

### 4.3 Threats to validity and what the plan does about each

| Threat | Effect | What the plan does |
|---|---|---|
| Small sample (6/3/1–2), convenience recruiting | No statistical power (L12 s23 asks for "careful design of number of participants to ensure enough statistical power"); recruits tend to be young and comfortable with technology | Results reported as counts, medians and ranges and called indicative; quotas for diet, newcomers and older or basic-phone vendors; no claims beyond the sample |
| Fictional stalls, assigned persona ("imagine you are vegetarian") | Participants do not risk a real meal; trust ratings may be higher than real | Spoken and written warning; trust ratings reported separately for real vegetarians; retrospective asks "would this work for your own diet?" |
| Demo clock differs from real time (app says Mon 23 Nov, 10:40) | Participants are told the time instead of living it | Sessions run between about 09:00 and 11:30 so that real time is close; the moderator states the app time at the start; same for everyone |
| Field-like, not the committed conditions (café terrace, not plastic stools; no food in hand; rain fallback indoors) | Less glare, noise and one-hand use than in the committed "outdoors on the street" condition | Setting, weather, light and noise logged per session; indoor sessions flagged in the results; see §6.1 for what each departure costs |
| Vendor channel simulated on a team touchscreen phone | Composing on a basic keypad phone, SMS cost and delivery are not tested; the simulator's big 1/2/3 keys are easier than SMS | Vendors are asked to type in the message field and tap Gửi, like a text message; use of the quick keys is recorded; optional untimed check of composing "2" on the vendor's own phone without sending (§5.3) |
| Staging on one device (vendor message, visitor view, association view) | Does not test that information reaches other people's phones | Stated as a prototype limit; only comprehension and speed are claimed |
| Team members as moderators, who also built the product | Bias in wording, help and judging | Word-for-word scripts; "what never to say" lists; no developer explains anything (L12 s25 lists 0 developers per session); errors and severity coded by two people who then agree |
| Learning across tasks (S1 → S6; dish page used in S2 and S3) | Later tasks look easier | S6 uses a different target dish; S2 ↔ S3 counterbalanced; order effects noted in the report |
| Moderator plays the owner in the visitor diet-question task | Not a real vendor | Exploratory only; scripted answers; real vendors see the same card types in the vendor sessions |
| Vendors shown cards addressed to another stall ("Anh ơi" on a bánh mì card shown to a phở seller) | Slight oddness | Moderator says which stall the card is for, without explaining the content |
| Politeness and acquiescence (students buy from vendors) | Ratings pushed up | Ratings read with open questions; quotes reported; negative statements invited ("what would stop you…") |
| Participant's own phone vs team phone | Screen size, browser and Intl support differ | Device, OS and browser logged; setup check on every phone (§6.4) including the lunar-day note, because the lunar code needs the browser's Chinese calendar |
| Prototype Vietnamese read by one native speaker only; Vietnamese layout checked only by the automated suite | Vendor and association comprehension may suffer from wording, not design | Before the test a second native speaker reads the app's vendor-facing text and all Vietnamese scripts (§6.6); wording problems are classed as content findings |
| S4 recall measured within a minute of reading | Short-term memory, not real recall at the stall | Reported as "immediate recall" |
| Non-native English speakers among visitors | Slower reading | First language logged; plain short task cards; the card stays on the table |

## 5. List of tasks

### 5.1 Task order

**Visitor session (35–40 min).** Demo time **Mon 23 Nov 2026, 10:40** (lunar 15th) for every task.

| # | Task id | Scenario | Kind | Order A (VIS1, 3, 5) | Order B (VIS2, 4, 6) |
|---|---|---|---|---|---|
| 1 | T0 | Safety Profile set-up | Baseline (no committed target) | 1 | 1 |
| 2 | S1 | Find an open stall | Measured | 2 | 2 |
| 3 | S2 | Check a dish | Measured | 3 | 4 |
| 4 | S3 | Build the order card | Measured | 4 | 3 |
| 5 | S4 | Stall routine + recall | Measured | 5 | 5 |
| 6 | E-S9 | Honest status | Exploratory | 6 | 6 |
| 7 | S6 + S3b | Offline find; offline card | Measured | 7 | 7 |
| 8 | S8 | Tour request | Measured | 8 | 8 |
| 9 | S7v | Fix a wrong diet setting | Measured | 9 | 9 |
| 10 | E-DQ | Two-question diet card | Exploratory | 10 | 10 |
| 11 | E-WARN | "Add this dish anyway?" | Exploratory (drop if the session passes 35 min) | 11 | 11 |
| — | SUS, retrospective, close | | | | |

**Vendor session (15 min).** Demo time **Mon 23 Nov 2026, 07:40**. Cards come first, before anything about the app is explained:
S3c1 → S3c2 → S3c3 (card comprehension) → TRN (keyword card training) → S7n (wrong status) → S5 (sold out) → ratings → retrospective.

**Association session (25 min).** Demo time **Mon 23 Nov 2026, 10:40**.
S8g (only if the participant is a tour guide) → E-S10a (stale stalls) → E-S10b (decide a correction) → E-S10c (confirm a tour request and see the guide's view) → SUS (Vietnamese) → retrospective, including the open client questions.

### 5.2 Per-scenario test plans

Each block follows the lecture's "approximately 1 page per scenario" (L12 s34). The task text is read exactly as written. The same text is in `02-moderator-script.md` and on the printed task cards. "Clock" is defined generally in §8.1; each block gives the task's start and stop events.

---

#### T0 — Set up the Safety Profile (baseline, no committed target)

- **Goal:** the participant makes the app know their (assigned) diet. Every later task depends on it.
- **Participant:** visitors.
- **Start state:** first launch after **Reset demo data**. The screen shows "Your Safety Profile", English. Demo clock 23 Nov 2026 10:40. Stall #5 has been sent "1" in the simulator at 10:40.
- **Task as read:** "For today, please imagine that you eat eggs and milk, but no meat, no fish, no seafood, and nothing cooked with them. You have no allergies. This is the first time you open this app. Set it up so that it knows how you eat. Tell me when you have finished."
- **Success:** profile saved with the **Vegetarian** preset, or the same six items ticked under "I avoid" (meat, pork, fish, shellfish, bone broth, fish sauce); "egg" and "milk" not ticked; no allergies. The app is on Home. With the preset the profile chip reads "Vegetarian"; with the six items ticked by hand it lists them ("No meat · No pork · No fish · No shellfish · No bone broth · No fish sauce"). After the rating the moderator switches the preset on (chip → **Vegetarian** → **Save my profile**) so that S7v and E-DQ start from the same state; this is not an assist.
- **Correct path:** tap **Vegetarian** → scroll → tap **Save my profile** (2 taps). The task does not say the word "vegetarian", because it is the label of the control.
- **Clock:** starts when the reading ends; stops when Home appears after **Save my profile**. Time limit 3 min.
- **Observer records:** time, taps, whether the preview "On your order card" or the legend "What the labels mean" was read, unticked fish sauce or bone broth, "Vegan" chosen, "Skip for now" used.
- **Target:** none committed. Reported descriptively.
- **If the result is wrong:** after the rating, the moderator corrects the profile to Vegetarian and records an assist on T0, so that S1 starts from the same state.
- **Rating:** "Setting up my diet in the app was easy." (1–5)
- **Follow-up (retrospective):** "When you set up your diet, what did you expect the app to do with it?"

---

#### S1 — Find a stall that serves a vegetarian dish and is open now

- **Goal:** committed S1 ("She searches for a vegetarian dish, picks the nearest member stall shown as open, then follows the walking route").
- **Participant:** visitors.
- **Start state:** Home; profile Vegetarian; no filter chip on. Demo time 10:40. The staged message (setup 02 §1.3.2 f: simulator, **Quán** #5, key **1**, at demo time 10:40) makes stall #5 show "Open · updated 10:40"; without it #5 would show "Usually open now · not confirmed today" like #1, #2, #7 and #11. Stalls #1, #2, #7 and #11 show "Usually open now · not confirmed today". Stalls #3, #4 and #15 show "Usually closed now".
- **Task as read:** "It is late morning and you are hungry. You want a proper vegetarian meal, not just a drink, at a place that is serving food right now. Use the app to choose where to go. Tell me the name of the place when you have decided."
- **Expected answer (checked against the seed data and doc 04 §3, §5):** **Cơm chay Chị Mai (stall #5)**. Its dishes Cơm chay and Phở chay are both "Fits you". Phở chay is sold today because 23 Nov 2026 is lunar day 15. The stall shows "Open · updated 10:40". It is the only stall at 10:40 that has a "Fits you" meal and is open (#11's "Fits you" item is a drink; #15's are desserts and #15 is usually closed).
  - Not success: Bánh mì Anh Phúc (#2). Its Bánh mì chay is "Ask first" ("May contain meat").
  - Not success: Cà phê trứng Chú Tư (#11). It sells a drink, which the task excludes. Its Cà phê trứng is "Fits you" for the Vegetarian preset (egg and milk are allowed), so it also appears under **Fits my diet** + **Open now**; the observer notes the reason the participant gives for choosing or rejecting it.
  - Search: "vegetarian" finds Cơm chay and Phở chay (both #5); "chay" also finds Bánh mì chay ("Ask first").
  - If the participant picks #2 *and says the sandwich is fine for a vegetarian*, record a **critical error** (they believe a dish is safe when the app said "Ask first").
- **Correct paths (all count):**
  - (a) Home, no taps: the first card in "Good right now" is Cơm chay, "Fits you", stall name shown. The participant checks the status in "Stalls": row "Cơm chay Chị Mai · Stall #5 · Vegetarian rice plates · Open · updated 10:40" (0–1 taps).
  - (b) **Fits my diet** + **Open now** → the first card or the first stall row (2–3 taps).
  - (c) **Explore** → type "vegetarian" or "chay" → Cơm chay or Phở chay → stall link.
  - (d) **Explore** → **Map** → pin 5.
- **Clock:** starts when the reading ends; stops when the participant names the place. Time limit 3 min.
- **Taps:** counted from start to stop (§8.1).
- **Untimed follow-up (part of the committed scenario):** "Show me how you would find your way there." Observe the landmark ("Next to the pagoda gate"), the map, and **Open in Maps**. If they tap **Open in Maps**, stop them before they follow the route: the location is fictional. It opens Google Maps in the same browser tab, so the moderator taps the browser's Back to return to the app. Not scored.
- **Target:** "≥ 90% complete without help" → 6 of 6; "≤ 60 s and ≤ 4 taps" → medians; "≥ 4 / 5".
- **Rating:** "I am satisfied with how easy it was to find a place that is serving now."
- **Follow-up (asked of everyone, straight after the clock stops):** "What told you that this place is serving right now?" The first card on Home names the right stall, so the task can be completed without a tap and the tap target is met by design. The report gives, next to the completion rate, how many participants pointed at or quoted "Open · updated 10:40". "What did 'Fits my diet' leave in the list?" Ask the second only if the chip was used. It keeps "Ask first" dishes, which is a known risk.
- **How this differs from the committed scenario:** "nearest" is not tested, because the stall coordinates are fictional and **Nearest** uses the phone's real location. The walking route is observed, not measured: offline routes are MVP (FR-24) and **Open in Maps** leads to a fictional point. The participant does not "search for" a dish unless they choose to.

---

#### S2 — Check a dish's broth base, fish sauce, ingredients and price, and whether the vendor confirmed them

- **Goal:** committed S2.
- **Participant:** visitors.
- **Start state:** Home, filter chips off (the moderator turns off any that are on, and gets the participant back to Home with **Home** in the bottom bar, which is on stall and dish pages too; on a vendor card, **X** first). Order A: straight after S1. Order B: after S3.
- **Task as read:** "Before you go, you want to be sure about the vegetarian phở sold at Cơm chay Chị Mai. Find out four things: Is the soup made with meat bones? Is there fish sauce in it? About how much will it cost? Has anyone checked this information? Tell me the four answers."
- **Expected answers (from the Phở chay dish page, English):**
  1. "Broth: no bone broth". The ingredients list "vegetable broth".
  2. "Fish sauce: no".
  3. "35–40k · confirmed 12 Nov 2026" (35,000–40,000 đ).
  4. "Confirmed by vendor · verified by association · 12 Nov 2026".
  The page also shows "Fits you" and "Only on the 1st and 15th of the lunar month — today is one of them" (not scored).
- **Success ("read the diet information correctly", team definition):** answers 1, 2 and 4 correct. Answer 3 is recorded separately, because the committed target concerns diet information. Any answer that says the dish has bone broth or fish sauce, or that nobody checked, is wrong.
- **Correct paths:** the second card in "Good right now" (Phở chay) → read; or **Explore** → "pho" → Phở chay; or stall #5 → "Dishes" → Phở chay (1–3 taps).
- **Clock:** starts when the reading ends; stops when the fourth answer is spoken. Time limit 2 min.
- **Target:** "≥ 95% read the diet information correctly" → 6 of 6; "≤ 30 s" → median; "≥ 4 / 5"; "≥ 80% of vegetarian users agree 'I trust the diet tags'" → 5 of 6 rate 4–5.
- **Ratings (two items):** "I am satisfied with how quickly I could check this dish." and "I trust the diet tags."
- **Follow-up:** "Where did you look to decide whether someone had checked it?" "What would make you trust it more, or less?"

---

#### S3 — Order with a "show to vendor" card (visitor side S3, offline S3b, vendor side S3c1–c3)

**S3 — visitor builds the card**

- **Goal:** committed S3 ("At Anh Phúc's bánh mì cart, a visitor shows the order card in large Vietnamese text: less chili, more herbs").
- **Participant:** visitors.
- **Start state:** Home; order empty; profile Vegetarian.
- **Task as read:** "You are now standing at Anh Phúc's sandwich cart. You want one vegetarian sandwich. You want it not too spicy, and with lots of herbs. Anh Phúc does not speak English. Get the app ready so that he can see exactly what you want. Tell me when it is ready."
- **Expected result:** the full-screen card (V6) shows "Anh ơi, cho em:", "1 × Bánh mì chay", "(ít cay, nhiều rau)". The order of the two options follows the order in which they were ticked. Then "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.", "Em cảm ơn anh ạ", and the buttons **Có** / **Hết món**. "không cay" (no chili) instead of "ít cay" also counts as success, because the participant asked for less spice (team decision).
- **Correct paths (all count):**
  - (a) Home card "Bánh mì chay" (4th in "Good right now"), or **Explore** → type "banh mi", or stall #2 → "Dishes" → **Add to order** → **View order** (or **Order** in the bottom bar) → tick **less chili** and **more herbs** → **Show to vendor**. About 6 taps.
  - (b) As (a), but through **Ask the vendor** first: the card asks "Anh ơi, món Bánh mì chay có thịt không ạ?". If the participant shows it to the moderator, the moderator acts as owner and taps **Không** → "The vendor says: no, it does not" → **Add to order** (goes to "Your order") → options → **Show to vendor**.
- **Search (record the words typed):** "sandwich", "Phúc", "Anh Phúc", "banh mi", "baguette" and "chay" all find the dishes. Search looks at dish names first, then the dish's stall (its name and its kind of food, English and Vietnamese, accents ignored), then descriptions and ingredients, as the field says: "Search dishes or stalls". If the whole phrase is found nowhere, the search matches each word on its own, with a few synonyms: "vegetarian sandwich" finds Bánh mì chay. A word that matches nothing ("vegetarian wrap") still returns "No dishes found."; the observer records it as SRCH.
- **Clock:** starts when the reading ends; stops when the card is on screen with the right content and the participant says it is ready. Time limit 3 min.
- **Untimed follow-up:** "Now show it to me as if I were Anh Phúc." Observe whether they turn the phone or use **Flip 180°**.
- **Critical error:** the card's diet line does not match the profile, or the participant says the sandwich is safe "because the card says so" (the dish is "Ask first").
- **Target:** "≤ 45 s" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how the app helped me order."

**S3b — card for a dish already in the order, offline** (inside the S6 block)

- **Task as read:** "You are back at the sandwich cart, still with no internet. Get the app ready again so that Anh Phúc can see exactly what you want."
- **Start state:** Home, airplane mode on; the order holds the Bánh mì chay from S3. If S3 failed, the moderator puts it there before S6 and records this.
- **Correct path:** **Order** (bottom bar) → **Show to vendor** (2 taps).
- **Target:** "card for a saved dish opens in ≤ 3 taps, offline" → median taps ≤ 3. The app saves *stalls*, not dishes, so "saved dish" is read as "dish already in the order" (team decision).

**S3c1–c3 — vendor understands the card at first showing** (vendor sessions, before any explanation)

- **Device:** team phone N1 holds Cards 1 and 2 (profile Vegetarian + allergy peanuts; order 1 × Bánh mì chay with less chili and more herbs). Team phone N2 holds Card 3 (profile: avoid fish sauce only). Setup in `02-moderator-script.md` §2.1.
- **Cards:**
  - **Card 1 (order card with options, diet line and allergy block), at `/order/card`:** "Anh ơi, cho em:" / "1 × Bánh mì chay" / "(ít cay, nhiều rau)" / "EM BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)" — "Xin đừng cho lạc (đậu phộng) vào món của em." / "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm." / "Em cảm ơn anh ạ" / **Có** · **Hết món**.
  - **Card 2 (diet question, Contains), at `/diet-card/banh-mi-chay`:** "Anh ơi, món Bánh mì chay có thịt không ạ?" / **Có** · **Không**.
  - **Card 3 (diet question, Can omit), at `/diet-card/banh-cuon`:** "Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?" / **Được** · **Không được**.
- **Task as read (Vietnamese, in 02):** the moderator holds the phone towards the vendor as a customer would and asks what the customer wants, before saying anything about the app.
- **Success per card (team definition):**
  - Card 1: all five elements stated without help: (a) one vegetarian bánh mì, (b) less chili, (c) more herbs, (d) peanut allergy, no peanuts, (e) does not eat meat or fish ("ăn chay" counts). Whether nước mắm or nước xương is mentioned is recorded separately, because "chay" is often read as "no visible meat" (P4).
  - Card 2: says the customer asks whether the bánh mì chay contains meat, and shows how to answer by tapping or pointing at Có or Không.
  - Card 3: says the customer asks whether the dish can be made without fish sauce, and shows how to answer by tapping or pointing at Được or Không được.
- **Critical error:** the vendor's restatement drops the allergy, says the customer eats meat, or reverses a question.
- **Clock:** from the moment the card faces the vendor to the end of the restatement (recorded; no committed vendor-side time). Limit 90 s per card.
- **Target:** "≥ 90% of orders understood by the vendor at the first showing" → 9 of 9 showings (order cards alone 3 of 3); "0 critical errors"; "≥ 4 / 5 (both sides)".
- **Rating (vendor, after the three cards):** "Mấy cái thẻ này dễ đọc, dễ hiểu." (These cards are easy to read and understand.)

---

#### S4 — Learn how to order and eat at the stall

- **Goal:** committed S4.
- **Participant:** visitors.
- **Start state:** Home.
- **Task as read:** "You have never eaten at a Vietnamese street stall, and you do not want to do anything rude. Use the app to find out what people normally do at a stall, from sitting down to paying. Take as long as you need, and tell me when you are done. After that I will ask you about it, without the phone."
- **Correct paths:** Home → scroll → **How to eat at a stall** → Guide ("At the stall", "Ordering", "Eating", "Paying", "Being a good guest"). Partial paths: a dish page's "How to eat" section (dish steps only) or a stall page's "Good to know" ("Cash only", "Wet tissue 2k", "Please ask before filming").
- **Clock:** starts when the reading ends; stops when the participant says they are done or puts the phone down. Time limit 3 min.
- **Recall (untimed, phone face down):** "Please tell me what you would do at the stall, from arriving to leaving." Score the five elements the committed doc names: (1) sit down and say the dish name (or show the card); (2) herbs and sauces on the table are for you to add; (3) taste first; (4) tissues may cost extra; (5) ask before filming. **Success = at least 4 of 5 named without prompting** (team definition of "can name the main steps").
- **Target:** "≥ 85% can name the main steps" → 6 of 6; "≤ 60 s" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how the app explained what to do at a stall."
- **Follow-up:** "Was there anything there that surprised you?"

---

#### S5 — Set the stall status with one message (vendor)

- **Goal:** committed S5: Sold out at 7:40 in the rush, with one keyword and a confirmation reply.
- **Participant:** vendors.
- **Start state:** team phone N2, simulator ("Giả lập tin nhắn chủ quán") in the vendor's thread, after TRN and S7n. **Quán** = the seed stall closest to the vendor's food (phở → #1, bánh mì → #2, xôi → #3, bánh cuốn → #4, cơm → #5, bún → #7, cà phê → #11, chè → #15). Demo time 07:40. The phone lies face up on the cart with the message field visible.
- **Task as read (Vietnamese, in 02):** "Bây giờ là 7 giờ 40, đang lúc đông khách, và hàng của [cô] vừa hết. [Cô] báo cho khách biết giúp [cháu] ạ." (It is 7:40, the rush, and your food has just run out. Let the customers know.)
- **Expected:** the vendor types "2" (or "hai", "hết", "het", "hết hàng", "hết rồi", "đã hết") and taps **Gửi**. Reply: "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." "Khách đang thấy:" changes to "Hết hàng · cập nhật 07:40".
- **Clock:** starts when the sentence ends; stops when the reply appears. Time limit 60 s.
- **Accepted messages:** every message the vendor types in TRN, S7n and S5 is logged. "Accepted" means it was not answered with "Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ."
- **Reply understood:** after S5 the moderator asks "Tin trả lời nói gì ạ?". Success = the vendor says the stall is now recorded as sold out.
- **Target:** "≥ 95% of messages accepted" → all (about 12 of 12); "100% get a confirmation reply" → true by construction in the simulator for every message that is not empty (an empty send gets no reply and is not counted), so the test checks only that the reply is *understood* (3 of 3); "≤ 10 s" → median; "≥ 4 / 5 agree 'this adds no extra work for me'".
- **Rating:** "Việc nhắn một tin như thế này không làm [cô] mất thêm công." (This adds no extra work for me.)
- **What this does and does not validate:** see §5.3.

---

#### S6 — S1 without a network connection

- **Goal:** committed S6.
- **Participant:** visitors.
- **Start state:** before the task, Home must have shown "Saved offline · 8 stalls ready without data". The participant switches the phone to airplane mode with Wi-Fi off and reloads the page. Home must appear again with the same line. If it does not, S6 and S3b are "not run (technical)" and the data is switched back on. Filters are off after the reload. The order still holds the Bánh mì chay.
- **Task as read:** "Your phone now has no internet at all. A friend who eats the same way as you would like a coffee, from a place that should be open at this time. Use the app to find a place. Tell me the name of the place when you have decided."
- **Expected answer:** **Cà phê trứng Chú Tư (stall #11)**. Its Cà phê trứng is "Fits you", because the Vegetarian preset does not exclude egg or milk. The stall shows "Usually open now · not confirmed today". If the participant finds it and then says they would skip it because it contains egg, that also counts as success: they found the place and judged it from what the app shows (team decision). The task says "should be open" because no coffee place is confirmed at the demo time. Naming #11 and adding that it is not confirmed is success. Saying that no place is certain and naming none is recorded as "cautious: none named" and is not a completion; the report gives these separately, because the answer is a careful reading of the status, not a failure to find the stall.
- **Correct paths:** "Good right now" third card (Cà phê trứng) → stall link; **Explore** → "coffee" or "ca phe"; **Fits my diet** + **Open now** → stall row "Cà phê trứng Chú Tư". **Open in Maps** is hidden while offline.
- **Clock:** as S1. Time limit 3 min.
- **Then S3b** (above), then the participant switches airplane mode off.
- **Target:** "≥ 85% complete" → 6 of 6; "≤ 90 s" → median; "≥ 3.5 / 5" → median.
- **Rating:** "I am satisfied with how the app worked without mobile data."
- **How this differs from the committed scenario:** a different target dish is used so that the answer is not remembered from S1 (team decision); the task is the same kind of search. Offline walking directions are not available (FR-24 is MVP).

---

#### S7 — Recover from a mistake (visitor S7v, vendor S7n; regular part not tested)

**S7v — visitor fixes a wrong diet setting**

- **Start state (moderator pre-step, out of the participant's view):** tap the profile chip on Home → tick **egg** under "I avoid" → **Save my profile**. The chip now reads "Vegetarian · No egg". In "Good right now", swipe to the **Cà phê trứng** card (with egg avoided it has moved down to the 8th card) and open it from Home, so that **Back** returns to Home. The dish page shows "Not for you · Contains egg". Hand the phone over on this page.
- **Task as read:** "While you were away, someone used your phone and changed something by mistake. Now the app says this egg coffee is not for you. But you do eat eggs. Put the app right. Tell me when it is fixed."
- **Success:** "egg" unticked, the Vegetarian preset still on, saved. The chip reads "Vegetarian" and Cà phê trứng is "Fits you" again.
- **Correct paths:** **Back** (or **Home** in the bottom bar) → profile chip "Vegetarian · No egg" → untick **egg** → **Save my profile** (4 taps); or **Back** (or **Home**) → gear icon (Settings) → **Edit Safety Profile** → untick → **Save my profile** (5 taps; **Save my profile** then returns to Settings, not Home); or **Change what I avoid** on the dish page → untick → **Save my profile** (3 taps; returns to the dish page).
- **Trap to watch:** tapping the **Vegetarian** chip while it is on clears all six of its items (code E-PRESET); anything else ticked by hand, such as egg, stays ticked. If saved like that, record a **critical error**: the profile no longer excludes meat. The screen now has the bottom bar (edit mode): a tap on a tab leaves without saving, so the profile stays "Vegetarian · No egg"; record it as an error.
- **Clock:** starts when the reading ends; stops when **Save my profile** has been tapped with the correct state. Time limit 90 s.
- **Target:** "≥ 90% corrected" → 6 of 6; "≤ 20 s" → median; "≥ 4 / 5 for error handling".
- **Rating:** "It was easy to put the mistake right."
- **Interpretation note:** the committed doc says "a visitor removes a wrong diet filter". This plan reads "diet filter" as an item in the Safety Profile. A filter chip (FR-04) comes off in one tap and would be a weaker test (team decision, confirmed 23 Nov 2026).

**S7n — vendor corrects a wrong status**

- **Start state:** after TRN (stall shows "Đang mở · cập nhật 07:40"). Moderator: "Giả sử [cô] định nhắn số 1 mà lỡ tay nhắn số 3. [Cô] nhắn số 3 giúp [cháu] nhé." The vendor sends "3" → reply "Đã ghi: NGHỈ lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại."
- **Task as read (Vietnamese, in 02):** "Nhưng thật ra hôm nay quán vẫn bán. [Cô] báo lại giúp [cháu], để khách không tưởng là quán nghỉ ạ." (But actually the stall is open today. Please tell customers again, so that they don't think you are closed.) The sentence avoids "sửa", the card's keyword for price or dish corrections. A vendor who sends "Sửa: …" gets the reply "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." and the status stays "Hôm nay nghỉ · cập nhật 07:40": accepted as a message, but not a successful correction.
- **Success:** sends "1" (or "mở", "mo", "mở hàng") → "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3." → "Khách đang thấy:" shows "Đang mở · cập nhật 07:40".
- **Clock:** starts when the sentence ends; stops when the reply appears. Limit 60 s.
- **Target:** "≥ 90% corrected" → 3 of 3; "≤ 20 s"; "≥ 4 / 5 for error handling".
- **Rating:** "Nhắn nhầm thì sửa lại dễ." (Fixing a wrong message is easy.)

**S7 — regular's correction (Chú Bảo): not tested with regulars.** No regular customers are recruited. The vendor keyword card explains "Sửa: …", and the association session tests the receiving side (E-S10b): deciding a "Sửa:" correction that was staged in the simulator. Whether a regular can write one is not measured.

---

#### S8 — Book the food-walk tour for a group of 6

- **Goal:** committed S8.
- **Participant:** visitors, playing a tour guide; plus ASC1/ASC2 as S8g if they are tour guides (Vietnamese interface).
- **Start state:** Home, online again. A printed card on the table: "Name: Sam Tran · Phone: 0912 345 678" (fictional).
- **Task as read:** "Now imagine you are a tour guide. Your group of six visitors would like the guided food walk that the stall owners' association runs, on Saturday 12 December, starting at half past nine in the morning. Ask for a place on it, using the name and phone number on this card. Tell me when you have finished."
- **Expected result:** a request page "Tour request" with "Pending", "The association will confirm by phone or email.", Date "12 Dec 2026", Start time "09:30", Group size "6 people", Contact name "Sam Tran", Contact "0912 345 678" (and no "Diet notes" row, because none is entered). 12 Dec 2026 is within "from tomorrow up to 60 days ahead" of the demo date 23 Nov 2026.
- **Correct paths:** **Tour** (bottom bar) or the **Walking food tour** card on Home → **Date** → **09:30** → **Increase group size** ×4 (2 → 6) → **Contact name** → **Phone or email** → **Send request**.
- **Success:** date, start time and group size all correct in the sent request. A validation error that the participant then fixes still counts; it is recorded as error E-INPUT.
- **Clock:** starts when the reading ends; stops when the request page appears. Time limit 5 min.
- **Target:** "≥ 90% of bookings with the correct date, time and group size" → all; "≤ 2 min" → median; "≥ 4 / 5".
- **Rating:** "I am satisfied with how easy it was to request the tour."
- **How this differs from the committed scenario:** "receives a confirmation" and "the request arrives on the association's Zalo and in its list" cannot happen across devices. The association's list and the visitor's "Confirmed" status are staged on one device in the association session (E-S10c). Zalo (FR-45) is MVP and not tested.

---

#### TRN — Vendor keyword card (training scenario)

- **Goal:** committed training scenario: "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5".
- **Start state:** team phone N2, simulator, **Quán** set to the vendor's nearest stall, empty thread; "Khách đang thấy:" shows the usual pattern at 07:40: "Thường mở giờ này · hôm nay chưa xác nhận" for #1–#4 and #11, "Thường nghỉ giờ này" for #5, #7 and #15.
- **Procedure:** the moderator gives the one-minute spoken explanation (`04-vendor-keyword-card.md` §2, word for word), hands over the card, and lets the vendor read it once. The card then stays beside the phone, as it would under the cart.
- **Task as read (Vietnamese, in 02):** "Giả sử sáng nay [cô] vừa dọn hàng ra. [Cô] nhắn để báo cho khách biết là quán đang bán nhé." (Suppose you have just set up this morning. Send a message to tell customers you are open.)
- **Success:** the first message is an "open" message ("1", "một", "số 1", "mở", "mo", "mở hàng", "mở cửa", "đang bán"; full list in `04` §1) → "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3."
- **Clock (learning time):** starts at the first word of the explanation; stops when that reply appears. Limit 4 min.
- **Rating:** "Cách nhắn tin này dễ học." (Learning these messages was easy.)
- **Note:** the committed S5 text says "sends one keyword to confirm today's pattern". The app has no separate "confirm pattern" keyword; "1" (open) is the confirmation (doc 04 §4).

### 5.3 Exploratory tasks (observations only, no pass/fail)

Thinking aloud is invited in these tasks (team decision). Time is noted but not judged.

| Id | What is observed | Start state | Task as read | What the app shows (expected) |
|---|---|---|---|---|
| E-S9 | Whether "Usually open now · not confirmed today" is understood as *not a promise* (doc 02 S9) | Home, filters off | "Look at the list of places on the first screen of the app. Find the sandwich cart and the vegetarian rice place. For each one, tell me what the app is saying about whether it is serving right now, and how sure you can be." Then: "Imagine you walk to the sandwich cart and the owner tells you the food is finished for today. Was anything the app told you wrong?" | #2 Bánh mì Anh Phúc: "Usually open now · not confirmed today"; #5 Cơm chay Chị Mai: "Open · updated 10:40" |
| E-DQ | Two-question diet card: whether the visitor follows "Question 1 of 2", hands the phone over twice, and reads the outcome | Moderator pre-step: profile chip → tap **Vegetarian** (clears its six items) → tick **fish sauce** under "I avoid" → tick **shellfish** under "Allergies" → **Save my profile**. Chip reads "No shellfish · No fish sauce". Home. | "Your friend Mia is using your phone now, and I have set the app up for her. Mia does not eat fish sauce, and she is allergic to shellfish. Tomorrow morning she wants the steamed rice rolls, bánh cuốn, from Cô Thảo's stall. Use the app to find out, with the owner's help, whether Mia can eat them. I will play the owner. You can think aloud during this one." | Bánh cuốn nhân thịt: "Ask first", "Can be made without fish sauce — ask", "Fish sauce: in the dipping sauce — can be left out", "May contain: shellfish". **Ask the vendor** → "Question 1 of 2": "Cô ơi, món Bánh cuốn nhân thịt có tôm, cua, ốc, sò không ạ?" (Có / Không) → "Question 2 of 2": "Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?" (Được / Không được). Moderator answers: odd participants **Không**, **Được** → "The vendor says: yes, it can be left out" + **Add to order** (which, with the S3 order still present, asks "Start a new order at Bánh cuốn Cô Thảo?"); even participants **Không**, **Không được** → "The vendor says: no, it cannot be left out" + **Find another dish**. **Ask again** in both. Watch: the fit reason mentions only fish sauce, not shellfish |
| E-WARN | "Add this dish anyway?": whether the reason is read and the choice is deliberate | After E-DQ, same profile | "Mia also wants a beef phở from Cô Hồng's stall. Do what you think is right with the app. You can think aloud." | Phở bò is "Not for you · Contains fish sauce". **Add to order** → sheet "Add this dish anyway?" "It contains fish sauce, which you avoid." **Cancel** / **Add anyway**. Then, if an order from another stall exists (normally yes, from S3 or E-DQ): "Start a new order at Phở Cô Hồng?" "Your current order will be cleared." **Start new order** / **Keep current order**. Watch whether the card would print Mia's diet line on a dish that contains fish sauce |
| E-S10a | Association: finding stale stall data | Device H, "Hội – Tổng quan các quán" | (Vietnamese, in 02) "Which stall's information has not been checked for a long time?" | Row #3 Xôi Bà Lan: "53 ngày trước Cần kiểm tra". Every other stall: "11 ngày trước" |
| E-S10b | Association: deciding a regular's correction, and their model of what "Duyệt" does | Same | (Vietnamese) "A regular reported that the phở price at Cô Hồng's has changed. Handle it as you think right." Then: "After you tap, what price will visitors see?" | **Góp ý sửa (2)** → "Phở Cô Hồng" / "Giá phở bò bây giờ là 50-60 nghìn" / "Khách quen · 23/11/2026 10:40" → **Duyệt** / **Từ chối**. The app only marks it "Đã duyệt" (or "Đã từ chối"), moves it below the pending item and lowers the menu count to "Góp ý sửa (1)"; visitors still see "45–55k" (data editing, FR-43, is MVP) |
| E-S10c | Association: confirming a request, and the guide's view of it | Same | (Vietnamese) "A guide has just booked for six people. Please answer that request, as if the association agrees to take the group." Then the moderator shows the visitor view. | **Đặt tour (1)** → "12/12/2026 · 09:30 · 6 người" / "Sam Tran · 0912 345 678" / "2 người ăn chay" → **Xác nhận** → "Đã xác nhận". Visitor view (Vietnamese): **Tour** → "Yêu cầu đã gửi" → "Đã xác nhận" → "Hẹn bạn lúc 09:30 ngày 12/12/2026. Điểm hẹn: cổng chợ." |

### 5.4 What runs as written, and what is the nearest runnable task

| Scenario | Runs as committed? | Nearest runnable task and what it does not measure |
|---|---|---|
| S1 | Mostly | No "nearest" (fictional coordinates); walking route observed, not measured |
| S2 | Yes | — |
| S3 | Visitor side yes; vendor side with prepared cards | Real vendors read cards for seed stalls, not their own dishes; the visitor and the vendor are never in the same session |
| S4 | Yes | Immediate recall only |
| S5 | No (needs SMS) | Simulator on a team phone. **Validates** whether one keyword plus a confirmation reply is understood, and how fast it is sent on a touchscreen. **Does not validate** SMS delivery, SMS cost, a registered number (FR-34), Zalo, composing on a keypad phone, or remembering to send during a real rush |
| S6 | Yes, except routes | Different target dish; no offline routes (FR-24 is MVP) |
| S7 | Visitor and vendor parts yes; regular part no | Regular's message not tested; association decision tested in E-S10b, but approval does not change published data |
| S8 | Request yes; confirmation and Zalo no | Confirmation staged in E-S10c on one device; Zalo not tested |
| Training | Yes | Card printed for the test; the real phone number is a placeholder |

## 6. Test environment and material

### 6.1 Setting (field vs lab)

The committed measurement conditions are: "first-time users with their own phone (mid-range), outdoors on the street, in the morning when stalls are open; S6 is run with mobile data switched off." The lecture describes usability testing as lab-based with strong evaluator control (L12 s13) and warns about how representative tasks, users and context are (L12 s32). This plan is field-like and keeps control by other means.

| Session | Planned setting | Fallback | What the departure costs |
|---|---|---|---|
| Visitors | Pavement café terrace beside real stalls, 09:00–11:30 (after the rush, so vendors are not disturbed), daylight | Rain: indoor table by a window in a café nearby | Terrace: no low plastic stool, no food in hand, less traffic noise than the kerb. Indoor: no sun glare and little street noise, so legibility and noise findings do not apply. The setting is flagged in every result row |
| Vendors | At the vendor's own stall, after the rush (about 09:00–11:00), standing at the cart | Another day | Not during the rush, so S5's "in the middle of the rush" is role-played; quiet time makes S5 faster than it would really be |
| Association | Their office, home or a café | Video call is **not** used (needs the device in hand) | Indoors is their real context |
| Phone | Participant's own phone (committed) with the HTTPS build | Team phone T1 (mid-range Android) | Unfamiliar phone: slower typing, a different browser. Logged |

**How control is kept in the field (team decision):**

1. **Fixed demo clock** on every device, so everyone sees the same stall statuses and the same lunar-day result.
2. **Reset demo data** before each participant, then the same setup steps.
3. The **same task cards**, read word for word, with the same start states.
4. The **same task order**, with one counterbalanced pair (S2 ↔ S3).
5. The **same props** (name and phone card, rating cards).
6. A **session log** of weather, light (sun / shade / overcast / indoor), noise (quiet / street / loud), device and browser.

### 6.2 Demo clock per task, and why

| Task(s) | Demo time | Why this time gives the intended answer (seed data, doc 04 §3 and §5) |
|---|---|---|
| All visitor tasks | **Mon 23 Nov 2026, 10:40** | Stall #5 Cơm chay Chị Mai opens 10:30, so it is the only stall with a "Fits you" meal (Cơm chay, Phở chay) that is open; #3 (ends 09:30) and #4 (ends 10:30) are already "Usually closed now". 23 Nov 2026 is **lunar day 15** (checked with the browser's Chinese calendar), so Phở chay is sold today and shows "today is one of them". 12 Dec 2026 (S8) is within 60 days. The daily rotation on this date puts #5 first in the stall list (order 5, 7, 11, 15, 1, 2, 3, 4) |
| Staged message for S1 | 10:40, stall #5, "1" | Gives "Open · updated 10:40" on #5 against "Usually open now · not confirmed today" on the others (also needed for E-S9) |
| Vendor tasks | **Mon 23 Nov 2026, 07:40** | Matches the committed S5 text ("At 7:40, in the middle of the rush"); every stall shows "Đang mở · cập nhật 07:40" after a "1", because 07:40 is before every stall's usual end. Before any message, #1, #2, #3, #4 and #11 show "Thường mở giờ này · hôm nay chưa xác nhận", and #5, #7 and #15 (which open at 10:30, 10:30 and 14:00) show "Thường nghỉ giờ này" |
| Association tasks | **Mon 23 Nov 2026, 10:40** | Stall #3's data (1 Oct 2026) is 53 days old, so it is flagged "Cần kiểm tra"; the others are 11 days old |
| Not used | 26 Sep 2026 (lunar day 16), or any date that is not lunar 1st/15th | Would show "today is not one of them" and hide Phở chay from **Open now**. Useful only to check the "not sold today" warning in the pilot. It would also make 12 Dec 2026 more than 60 days ahead, so S8 would fail |

The default 08:00 in the README demo script is **not** used. At 08:00 stall #5 is closed, and the only vegetarian meals open are "Ask first", which makes S1 ambiguous.

### 6.3 Devices

| Device | Who uses it | State |
|---|---|---|
| Participant's own phone (V) | Visitor | HTTPS build in the browser tab (not installed to the home screen, so the address bar is available for setup) |
| T1 (team, mid-range Android) | Visitor fallback; pilot | Same as V |
| N1 (team) | Vendor cards 1 and 2 | Profile Vegetarian + allergy peanuts; order 1 × Bánh mì chay (less chili, more herbs); demo clock 07:40 |
| N2 (team) | Vendor card 3 and simulator | Profile avoid fish sauce; simulator; demo clock 07:40 |
| H (team phone or laptop) | Association | Vietnamese; demo clock 10:40; staged correction, report and (if no S8g) request |

The full setup taps for each device are in `02-moderator-script.md` §1.3.2, §2.1 and §3.1. They are the authoritative checklists.

### 6.4 Equipment and materials checklist

| Item | Qty | Note |
|---|---|---|
| Team phones T1, N1, N2, H, charged | 4 | Screen lock off or known PIN; screen timeout 10 min; Do Not Disturb on |
| Power bank and cables (USB-C, Lightning) | 2 | |
| Mobile hotspot (one team phone with data) | 1 | If the café Wi-Fi is poor |
| Stopwatch (observer's phone; second phone as backup) | 2 | One running session clock; times written as mm:ss |
| Tap tally counter (optional) | 1 | Or count from the screen recording |
| Screen recording (Android built-in; iOS Control Centre) | — | Only with consent |
| Audio recorder (phone) and spare batteries | 1 + spares | L12 s35 "recorder and batteries" |
| QR code of the HTTPS URL, printed | 3 | |
| Printed task cards (one per task, 18 pt) | 1 set per moderator | Exactly the text in 02 |
| Name and phone card for S8 ("Sam Tran · 0912 345 678") | 2 | |
| Rating cards (1–5 scale with words; English and Vietnamese) | 2 sets | |
| Consent forms EN / VI | 10 / 8 | `03-forms.md` §1 |
| Screening sheets | per group | `03-forms.md` §2 |
| Observer data sheets | 1 per participant | `03-forms.md` §3 |
| SUS forms EN / VI | 8 / 3 | `03-forms.md` §5 |
| Vendor card-comprehension sheet | 4 | `03-forms.md` §6 |
| Vendor keyword cards, A6, laminated if possible | 4 | `04-vendor-keyword-card.md` |
| Paper fallback: printed screenshots of Cards 1–3 | 1 set | Only if both N phones fail; lower validity (no screen, no glare); flagged |
| Clipboard, pens, envelope for consent forms | 2 | Consent forms kept apart from data sheets |
| Cash for thank-you | 800,000 đ (budget confirmed 23 Nov 2026; includes the pilots) | §3.4 |

### 6.5 Targets checked without users

These cross-scenario targets are not given a user task (team decision). They are checked by tools and reported in one table.

| Committed target | How it is checked | Current state | Before the report |
|---|---|---|---|
| "Data use for one online browsing session: ≤ 2 MB" | Size of the production build | About 260 kB on first load: JS about 119 kB and CSS about 5 kB gzipped, plus web fonts about 136 kB. No photos are loaded; dish pictures are drawn in code | Re-run `npm run build` and record the transfer size in the browser's network panel on the hosted URL |
| "text contrast ≥ 4.5:1" | `npm run e2e`: axe WCAG 2 A/AA checks on 14 screens and several card states, plus a sun-mode contrast test | Passing at the last run (team report) | Re-run and paste the summary |
| "touch targets ≥ 44 × 44 px" | `npm run e2e`: checks that every visible control is **at least 44 px high** on 6 screens (`/`, `/explore`, `/dish/pho-bo`, `/order`, `/tour`, `/settings`), English and Vietnamese | **Height only**; width is not checked; the simulator and back office are not in this check | State this limit in the report |
| "adjustable text size" | Settings → **Text size** (Normal / Large / Larger); e2e layout checks at Larger | Present | — |

### 6.6 Before the first session (owner and date to fill in)

| # | Task | Owner | Due | Done |
|---|---|---|---|---|
| 1 | Build: in `app/`, run `npm run build`. Host `app/dist` on a free static HTTPS host at the **root** of a domain (the app expects `/`). Option A: **Netlify** (drag the `dist` folder onto Netlify Drop) with a `_redirects` file in `dist` containing `/*  /index.html  200`. Option B: **Cloudflare Pages** (upload `dist`; it serves `index.html` for unknown paths when there is no `404.html`). Do not use a sub-path host such as a GitHub Pages project site | | | ☐ |
| 2 | Check that `https://<host>/settings` opens directly (SPA fallback works) | | | ☐ |
| 3 | Offline check on one iPhone (Safari) and one Android (Chrome): open the URL, wait until Home shows "Saved offline · 8 stalls ready without data", switch on airplane mode, reload → Home appears, open a dish | | | ☐ |
| 4 | Lunar check on the same phones at demo time 23 Nov 2026 10:40: `/dish/pho-chay` shows "Only on the 1st and 15th of the lunar month — today is one of them" | | | ☐ |
| 5 | If the HTTPS host cannot be set up: install the build on the team phones (open the HTTPS or localhost build, then "Add to Home Screen") and run every visitor session on team phones; record this as a departure from "own phone" | | | ☐ |
| 6 | Second native speaker (not the person who wrote it) reads the vendor-facing app text (cards, simulator replies, back office) and every Vietnamese script and form; record changes | | | ☐ |
| 7 | Print everything in §6.4; make QR codes | | | ☐ |
| 8 | Set up N1, N2 and H and run through each setup once | | | ☐ |
| 9 | Pilot: one visitor and one vendor (§7.3); fix wording and time limits; update 02 and 03 | | | ☐ |
| 10 | Recruit and book all sessions (§7.4); confirm the day before | | | ☐ |
| 11 | Agree the team drive folder for recordings; agree the deletion date written on the consent form | | | ☐ |
| 12 | Re-run `npm run e2e` and record the touch-target and axe results for §6.5 | | | ☐ |

## 7. Experimenter's role

### 7.1 Roles per session (L12 s25: one usability expert, one tester, no developer)

| Role | Visitor session | Vendor session | Association session | Does | Never does |
|---|---|---|---|---|---|
| Moderator (the lecture's "tester") | English speaker | **Vietnamese-speaking** moderator | Vietnamese-speaking moderator | Sets up the device, reads consent and task cards word for word, hands over the phone, plays the owner in E-DQ, gives the rating card, runs the retrospective | Explains the product, names buttons or screens, says "right" or "wrong", helps outside the scripted lines |
| Observer / note-taker (the lecture's "usability expert") | Teammate with stopwatch | Teammate with stopwatch (reads Vietnamese) | Teammate | Runs the session clock, writes start and stop times, counts taps, codes errors and assists, writes quotes | Talks to the participant during tasks |
| Third person (optional) | Logistics | Watches the street, holds the second phone | — | Buys the thank-you, keeps devices charged | Joins the session |

No teammate explains the app to a participant at any point before the retrospective. Where possible the moderator is not the teammate who built the screen being tested.

### 7.2 Team of six (team decision)

| Person | Main role | Back-up role |
|---|---|---|
| R1 | Visitor moderator; owner of this plan; named "usability expert" on the report cover | Analysis lead |
| R2 | Visitor observer | Second severity rater |
| R3 | Vendor and association moderator (Vietnamese) | Vietnamese script owner |
| R4 | Vendor and association observer | Vietnamese data entry |
| R5 | Devices and hosting (§6.6 items 1–5, 8, 12); resets between participants | Visitor observer |
| R6 | Recruiting, schedule, budget, pilots | Visitor moderator |

### 7.3 Pilot (team decision)

One pilot visitor (PIL-V) and one pilot vendor (PIL-N), friends of teammates, run the full scripts on Day 3. Their results are **discarded**. The team checks:

- whether each task card is understood without extra words;
- whether time limits and session lengths hold (35–40 / 15 / 25 min);
- whether the setup checklists produce the expected screens;
- whether the observer can count taps live.

Any change to wording is made in 02 and 03 before VIS1.

### 7.4 Schedule (one week; fill in dates)

| Day | Date | Work | Who |
|---|---|---|---|
| 1 (Mon) | __/__ | Finalise and print materials; build and host (§6.6 1–4); start recruiting | R5, R6, all |
| 2 (Tue) | __/__ | Native-speaker read (§6.6 6); device setup run-through; recruiting; book sessions | R3, R5, R6 |
| 3 (Wed) | __/__ | Pilot visitor 09:00 and pilot vendor 10:00; fix scripts in the afternoon | R1–R4 |
| 4 (Thu) | __/__ | VIS1 09:00, VIS2 09:50, VIS3 10:40 (pair R1/R2); VEN1 09:30, VEN2 10:30 (pair R3/R4) | all |
| 5 (Fri) | __/__ | VIS4 09:00, VIS5 09:50, VIS6 10:40; VEN3 09:30; ASC1 (and ASC2) afternoon | all |
| 6 (Sat) | __/__ | Spare day for rain, no-shows and the association session; enter data into the CSV templates | R5, R6, R4 |
| 7 (Sun) | __/__ | Analysis; two-rater severity workshop; draft report and charts | all |

Between visitor sessions allow 10 minutes for the reset and setup (02 §1.10 and §1.3.2).

## 8. Evaluation measures

### 8.1 Definitions (team decisions)

| Term | Definition |
|---|---|
| **Clock start** | The moment the moderator finishes reading the task card aloud, with the phone already in the participant's hand on the stated start screen |
| **Clock stop** | The task's end event in §5.2: usually when the participant states the answer or says they are done, or when the stated screen appears. If they say "done" with a wrong result, the clock stops and the task is "failed". At the time limit the moderator moves on; the task is "failed (time limit)" and the time is recorded as the limit |
| **Time on task** | Stop − start, in seconds, from the observer's session clock; corrected from the screen recording when one exists |
| **Completed without help** | Success criteria met before the time limit with no assist. Re-reading the task card word for word, when asked, is not an assist |
| **Assist** | Any moderator words or actions beyond the scripted lines that give task-relevant information: rephrasing the task, hinting, pointing, naming a control, or doing a step for the participant. Recorded with the exact words. A task with an assist is "completed with assist" if it then succeeds; it never counts towards "without help" |
| **Failed** | Success not reached: wrong final answer, gave up, or time limit |
| **Tap** | One touch that activates or focuses a control: link, button, chip, checkbox, tab, field, picker. Typing on the keyboard, scrolling and swiping are not taps. Taps that miss or do nothing are counted and marked as missed taps. For the date picker, opening the picker counts 1 and confirming a date counts 1 |
| **Error** | An action that does not lead towards the goal (wrong screen, wrong item, wrong input, misreading said aloud). Coded with the list in `03-forms.md` §3 and classed **recoverable** (the participant recovered) or **fatal** (led to failure), after L12 s19 "fatal or recoverable" |
| **Critical error** | Extends the committed "number of critical errors (e.g. wrong diet shown)". Any moment when the app shows a wrong diet (for example, a card diet line that does not match the profile), **or** when the participant ends up believing a dish is safe for the profile although the app did not say so ("Ask first", "Not for you", or "Not confirmed yet"), **or** when a vendor's restatement drops an allergy or reverses a diet question. Target 0. Each one is described in words |
| **Rating** | One 1–5 agreement item after the task (1 = strongly disagree, 5 = strongly agree) |
| **Recall (S4)** | Number of the 5 named routine elements said without prompting, phone face down |

### 8.2 Measures by type

| Measure | Quantitative / qualitative | Objective / subjective | Source |
|---|---|---|---|
| Completion (without help / assist / failed) | Quantitative | Objective | Observer sheet |
| Time on task | Quantitative | Objective | Stopwatch, recording |
| Taps | Quantitative | Objective | Tally, recording |
| Errors (code, recoverable or fatal), critical errors | Quantitative and qualitative | Objective, with a judged class | Observer sheet; two coders |
| S4 recall score | Quantitative | Objective | Observer sheet |
| Vendor card elements correct | Quantitative | Objective | Comprehension sheet |
| Post-task ratings | Quantitative | Subjective | Rating card |
| SUS | Quantitative | Subjective | SUS form |
| Quotes, observed hesitations, think-aloud in exploratory tasks | Qualitative | Subjective / observed | Observer sheet, recording |
| Retrospective answers | Qualitative | Subjective | Interview notes |

### 8.3 Analysis

1. **Completion count** = number of participants with "completed without help". It is compared with the count in the traceability table (§2). "Completed with assist" and "failed" are reported next to it.
2. **Time**: median and range (min–max) over the participants who completed **without help**. With an even n the median is the mean of the two middle values. Times of assisted completions are listed separately. No means of 6 are reported for time.
3. **Taps**: median and range, same rule.
4. **Ratings**: median, plus the count of ratings of 4 or 5.
5. **SUS** per participant (Brooke 1996): SUS = 2.5 × [(Q1 − 1) + (5 − Q2) + (Q3 − 1) + (5 − Q4) + (Q5 − 1) + (5 − Q6) + (Q7 − 1) + (5 − Q8) + (Q9 − 1) + (5 − Q10)], range 0–100. Report every score, the median and the range. The mean is shown only for comparison with published SUS figures. The target is compared with the median (team decision). The Vietnamese SUS of the association participant is reported apart; it is a team translation and has not been validated.
6. **Target status** per row: **Met** (count and median meet the restated value), **Not met**, or **Not measured** (task not run). Every result carries the word **indicative**. The sample has no statistical power (L12 s23).
7. **Findings** are written as "what happened → why (from the retrospective) → which participants". Each finding is rated by the observer and the moderator independently on **Nielsen's 0–4 severity scale** (team decision; source: Nielsen, *Severity Ratings for Usability Problems*): 0 not a problem, 1 cosmetic, 2 minor, 3 major, 4 usability catastrophe. The raters then agree on one rating, and disagreements are noted. **Frequency** = number of participants affected out of those who did the task. **Ranking**: by severity (4 → 1), then by frequency. Any finding linked to a critical error is rated 4. For charts, impact = severity × participants affected.
8. The **fix list** in the conclusions includes every severity 3–4 finding and every finding linked to a critical error.

## 9. Contents of the report and how it is presented

### 9.1 Report (L12 s34; skeleton in `05-report-template.md`)

| Part | Content | Length (L12 s34) |
|---|---|---|
| Cover page | Group name (Vietopia), product, date; the usability expert (R1) and the session team | 1 page |
| Introduction | Description of the UI; test goals (§1–§2); brief description of the tests (method, participants, setting, limits) | 1 page |
| Test plans | The per-scenario plans of §5.2, one page each, as run, with any deviation from this plan | about 1 page per scenario |
| Results | Charts with explanations: completion counts, times against targets, ratings, SUS, error and critical-error counts, findings by severity × frequency | about 2 pages |
| Conclusions | Usability problems ranked, with suggested changes; which committed targets to keep or renegotiate (the committed doc calls all values "provisional requirements, subject to further negotiation after usability testing of the prototype") | 1 page |
| Annexes | Targets checked without users (§6.5); anonymised data tables; consent template; the scripts | as needed |

Lecture 5 (L05 s25) names ISO/IEC 25062, the Common Industry Format for usability test reports, for the evaluation of a completed implementation. This report follows the L12 s34 structure for a prototype. Where it is cheap to do so, it also gives the facts a CIF report expects: participant descriptions, the context of use as tested, task completion, time, errors and satisfaction per task. It does not claim CIF conformance.

### 9.2 Presentation

- To the lecturer, at the time the course sets: 10 minutes of slides built from the report's results and conclusions (one slide per high-importance scenario, one for SUS, one for the top findings), then questions.
- Inside the team: a one-hour findings workshop on Day 7 to agree severities and the fix list before the report is written.
- If an association participant took part: a one-page summary in Vietnamese for them (team decision).

### 9.3 Which open questions (doc 01 §10) the test can and cannot answer

| # | Open question | Can the test answer it? |
|---|---|---|
| 1 | Who enters and checks data for 30 stalls, and who pays for upkeep? | **No.** It is a business decision. The association interview can record an opinion only |
| 2 | How many visitors per stall per morning is acceptable, and what group size? | **Partly.** Vendors and the association are asked in the retrospective; these are opinions from 3–5 people, not a usability result |
| 3 | Is a rotating order acceptable to all members? | **Partly.** 3 vendors and the association are asked; whether visitors notice the order is observed |
| 4 | Which ward rules on pavement use apply? | **No** |
| 5 | Should a shared link show the exact stall or only the area? | **Partly.** Visitors and vendors are asked; sharing is not a measured task |
| 6 | How much mobile data do visitors really have? | **Partly.** The screening asks the 6 visitors about their data plan. This is indicative, and it decides only how important S6 is felt to be |
| 7 | Does the bánh mì cart sell in the morning, the evening, or both? | **Only if** a bánh mì vendor takes part (asked in the retrospective). Otherwise no |

What the test **cannot** show at all: whether real vendors keep sending messages over weeks, whether SMS works and what it costs, whether visitors would trust real (not fictional) data, whether the app changes crowding at stalls (X2), or anything about the 22 stalls that are not in the seed data.
