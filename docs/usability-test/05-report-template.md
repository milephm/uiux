# StreetBite — Usability Testing Report (template)

This is the skeleton of the report, in the structure of Lecture 12, slide 34 (L12 s34): cover page, introduction (1 page), test plans (about 1 page per scenario), results ("plots and charts with explanations", about 2 pages), conclusions (1 page).

How to fill it in:

- Text that is already known is filled in.
- `[…]` marks a gap to fill.
- Tables are shaped for the data in `results-template.csv` and `sus-template.csv`.
- Delete these instructions before submitting.
- Lecture 5 (L05 s25) names ISO/IEC 25062 (Common Industry Format) for evaluation reports of a completed implementation. This report is for the MVP and follows L12 s34. It does not claim CIF conformance.

---

## Cover page

**Usability Testing Report: StreetBite MVP**
Street-food companion app for international visitors and family-run vendors

| | |
|---|---|
| Group | Vietopia (Topic D5) |
| Course | Human-Computer Interaction / UI-UX, HUST, semester 2026.1 |
| Lecturer | Trinh Thanh Trung |
| Usability expert | [name, R1] |
| Session team | Moderators: [names] · Observers: [names] |
| Test dates | [__/__ – __/__/2026] |
| Report date | [__/__/2026] |
| App version | [git commit or build date], tested at `https://streetbite.pages.dev` |

---

## 1. Introduction (1 page)

### 1.1 The user interface tested

StreetBite is an installable mobile web app in English and Vietnamese. It runs on the visitor's phone and talks to one server, with 27 real places in Hà Nội (12 in the Old Quarter, 10 around Bách Khoa, 5 in other districts) whose dishes are marked confirmed by the vendor and the association (28 Nov 2026), with ingredient information taken from published recipes. The tested MVP has three parts:

- **Visitor app.**
  - A **Safety Profile** (diet presets Vegetarian / Vegan / No pork, things to avoid, allergies).
  - **Home** and **Explore**: search, the **Filters** button and sheet (Open, My diet, Price of a dish, Kind of food, Distance, Order of the list) with a chip and a cross for each active filter, a list and a map.
  - **Stall pages** with a walking route from the visitor's location and an honest status line ("Open · updated 07:40", "Usually open now · not confirmed today"), the usual pattern and busy hours.
  - **Dish pages** with a fit label (**Fits you** / **Ask first** / **Not for you**) and its reason, broth and fish-sauce lines, allergens, price with confirmation date, and the "Confirmed by vendor · verified by association" badge.
  - An **order** and a full-screen Vietnamese **"show to vendor" card** with a **Flip 180°** button.
  - A **diet question card** (one or two questions) the vendor answers by tapping Có / Không or Được / Không được.
  - An **"Add this dish anyway?"** warning, a **Guide** to the stall routine, and a **walking food tour** request form with request status.
  - Offline use with the last data after the first visit.
- **Vendor page** (Vietnamese, `/vendor`): sign in with the stall number and a 6-digit PIN, then keys or a short message: 1 = open, 2 = sold out, 3 = closed, and "Sửa: …" for corrections. Each message gets a confirmation reply, and visitors' phones update within about 10 seconds. It stands in for one-digit SMS.
- **Association back office** (Vietnamese, `/admin`): stall overview with the data-freshness flag "Cần kiểm tra", stall and dish editors, a corrections queue (**Sửa và duyệt** / **Từ chối**), tour requests (**Xác nhận** / **Từ chối**), a simulated Zalo page, and the shared demo clock and reset (**Công cụ**).

Vendor messages, association decisions and tour requests travel between devices through the server. Zalo is simulated; there is no real SMS.

[Insert 3–4 screenshots: Home with the Filters sheet, dish page, vendor card, vendor page.]

### 1.2 Test goals

A formative evaluation (L12 s27) of the MVP against the team's committed *Usability Requirements Document* (15 Nov 2026). It covers:

- scenarios S1–S8 and their target values;
- the vendor keyword-card training scenario;
- overall visitor satisfaction (SUS ≥ 70);
- exploratory observation of S9 (honest status), S10 (association review), the two-question diet card and the add warning.

The test questions are Q1–Q10 in `01-test-plan.md` §2.

### 1.3 Brief description of the tests

- **Method:** performance measurement (first attempt, timed, no prompting), a 1–5 rating after each task, the SUS (visitors), and a short retrospective interview (L12 s23, s24, s25).
- **Participants:** [6] international visitors, [3] stall vendors, [1–2] association / guide participants ([real / proxy]). Each session had a moderator and an observer.
- **Setting:** [pavement café terrace beside stalls / indoor fallback for __ sessions], mornings, [own phones for __ of 6 visitors]. Shared demo clock set in the back office to Mon 30 Nov 2026 10:40 (visitors, association) and 07:40 (vendors); one session at a time.
- **Limits:** dish information taken from published recipes and marked confirmed, not checked in each kitchen; a PIN page stands in for a registered phone number, and Zalo is simulated; venue network and public map and routing services; small sample. All results are **indicative**.

---

## 2. Test plans (about 1 page per scenario)

The plans used are `01-test-plan.md` §5.3 (T0, S1, S2, S3/S3b/S3c, S4, S5, S6, S7v/S7n, S8, TRN, E-PIN) and §5.4 (exploratory). Paste each block here as run, one page per scenario, and add the deviations below.

| Scenario | Deviation from the plan | Sessions affected | Effect on the result |
|---|---|---|---|
| [e.g. S6] | [e.g. not run: service worker not ready on iPhone] | [VIS4] | [n = 5 for S6] |
| | | | |

---

## 3. Results (about 2 pages of charts with explanations)

All results are counts out of n, medians and ranges. Rules:

- Times are over participants who completed **without help**. With an even n the median is the mean of the two middle values.
- "Met" means the count and the median meet the restated target (`01-test-plan.md` §2).
- Every status is **indicative**.

### 3.1 Participants

| Code | Group | Relevant profile (diet / allergy; time in VN; phone; age group) | Setting | Phone used | Notes |
|---|---|---|---|---|---|
| VIS1 | Visitor | | | own / T1 | Order A |
| VIS2 | Visitor | | | | Order B |
| VIS3 | Visitor | | | | Order A |
| VIS4 | Visitor | | | | Order B |
| VIS5 | Visitor | | | | Order A |
| VIS6 | Visitor | | | | Order B |
| VEN1 | Vendor | food; keypad / touch; age group | own stall | N1, N2 | |
| VEN2 | Vendor | | | | |
| VEN3 | Vendor | | | | |
| ASC1 | Association / guide | real / proxy | | H | |
| ASC2 | Association / guide | real / proxy (if recruited) | | H | |

Quotas: diet or allergy [__ of 6] (≥ 2) · under 1 month in Vietnam [__] (≥ 1) · keypad-phone vendor [__] (≥ 1) · vendor over 50 [__] (≥ 1).

### 3.2 Visitor scenarios

| Scenario (task) | n | Completed without help | With assist | Failed | Median time (range), s | Median taps (range) | Rating median (count 4–5) | Committed target | Count / value needed | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| T0 Safety Profile | | | | | | | | none | — | baseline |
| S1 Find open stall | | | | | | | | ≥ 90% without help; ≤ 60 s; ≤ 4 taps; ≥ 4/5 | 6 of 6; ≤ 60; ≤ 4; ≥ 4 | [Met / Not met / Not measured], indicative |
| S2 Check a dish | | | | | | | | ≥ 95% read correctly; ≤ 30 s; ≥ 4/5 | 6 of 6; ≤ 30; ≥ 4 | |
| S2 "I trust the diet tags" | | — | — | — | — | — | | ≥ 80% of vegetarian users agree | 5 of 6 rate 4–5 (real vegetarians: __ of __) | |
| S3 Build the card | | | | | | | | ≤ 45 s; ≥ 4/5 | ≤ 45; ≥ 4 | |
| S3b Card offline | | | | | | | — | ≤ 3 taps, offline | median ≤ 3 | |
| S4 Stall routine | | (recall ≥ 4/5: __) | | | | | | ≥ 85% name the main steps; ≤ 60 s; ≥ 4/5 | 6 of 6; ≤ 60; ≥ 4 | |
| S6 Offline find | | | | | | | | ≥ 85% complete; ≤ 90 s; ≥ 3.5/5 | 6 of 6; ≤ 90; ≥ 3.5 | |
| S7v Fix diet setting | | | | | | | | ≥ 90% corrected; ≤ 20 s; ≥ 4/5 error handling | 6 of 6; ≤ 20; ≥ 4 | |
| S8 Tour request | | (date + time + size correct: __) | | | | | | ≥ 90% correct; ≤ 2 min; ≥ 4/5 | all; ≤ 120; ≥ 4 | |

**Counterbalanced pair (indicative only, n = 3 per order):**

| | S2 median (range), s | S3 median (range), s |
|---|---|---|
| Order A (S2 first) | | |
| Order B (S3 first) | | |

**Chart suggestions:**
- **Figure 1:** one horizontal bar per scenario showing the counts *without help / with assist / failed* (stacked to n), with a marker at the count needed.
- **Figure 2:** a dot plot of every participant's time per scenario, a line at the median and a vertical line at the target. Six dots show more than a box plot.
- **Figure 3:** taps per participant for S1 and S3b, with the target line.

Explanation: [2–4 sentences per figure: what the chart shows, which targets were met, and the one or two observations that explain the misses.]

### 3.3 Vendor scenarios and training

| Scenario | n | Completed without help | With assist | Failed | Median time (range), s | Rating median (count 4–5) | Committed target | Count / value needed | Status |
|---|---|---|---|---|---|---|---|---|---|
| S3c Card 1 (order card) | | | | | | (rating for all cards:) | ≥ 90% understood at first showing | 3 of 3 | |
| S3c Card 2 (contains question) | | | | | | | | 3 of 3 | |
| S3c Card 3 (can-omit question) | | | | | | | | 3 of 3 | |
| S3c all cards | 9 showings | | | | | | ≥ 90%; 0 critical errors | 9 of 9; 0 | |
| TRN keyword card | | (first message correct: __) | | | learning: | | ≥ 95% correct after one reading; ≤ 2 min; ≥ 4/5 | 3 of 3; ≤ 120; ≥ 4 | |
| S7n wrong status | | | | | | | ≥ 90% corrected; ≤ 20 s; ≥ 4/5 | 3 of 3; ≤ 20; ≥ 4 | |
| S5 sold out | | (reply understood: __) | | | | ("no extra work":) | ≥ 95% messages accepted; ≤ 10 s; ≥ 4/5 | all messages (__ of __); ≤ 10; ≥ 4 | indicative: PIN page, not SMS |

**Card elements (Card 1):**

| Element | Said by (count of 3) |
|---|---|
| (a) one vegetarian bánh mì | |
| (b) less chili | |
| (c) more herbs | |
| (d) peanut allergy | |
| (e) no meat or fish | |
| mentioned nước mắm / nước xương (not scored) | |

**Chart suggestions:**
- **Figure 4:** a 3 × 3 grid (vendors × cards), each cell understood / not understood. A table-chart works here.
- **Figure 5:** the S5 and S7n times of each vendor against the 10 s and 20 s lines.

Explanation: [what vendors understood at first showing, what they missed, and how the PIN page and the touchscreen team phone limit the S5 result.]

### 3.4 Satisfaction: SUS

| Code | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | SUS |
|---|---|---|---|---|---|---|---|---|---|---|---|
| VIS1 | | | | | | | | | | | |
| VIS2 | | | | | | | | | | | |
| VIS3 | | | | | | | | | | | |
| VIS4 | | | | | | | | | | | |
| VIS5 | | | | | | | | | | | |
| VIS6 | | | | | | | | | | | |
| **Visitors** | | | | | | | | | | | median __ (range __–__); mean __ (shown only for comparison with published SUS figures) |
| ASC1 (Vietnamese version, not validated; reported apart) | | | | | | | | | | | |
| ASC2 (if recruited; same rule) | | | | | | | | | | | |

**Target:** "Overall visitor satisfaction: SUS score ≥ 70". The target is compared with the visitors' median: [Met / Not met], indicative.

**Formula** (Brooke 1996): SUS = 2.5 × [(Q1 − 1) + (5 − Q2) + (Q3 − 1) + (5 − Q4) + (Q5 − 1) + (5 − Q6) + (Q7 − 1) + (5 − Q8) + (Q9 − 1) + (5 − Q10)].

Spreadsheet formula for `sus-template.csv` opened in Excel or Google Sheets (participant_code in A, language in B, q1–q10 in C–L, sus_score in M), for row 2:

```
=2.5*((C2-1)+(5-D2)+(E2-1)+(5-F2)+(G2-1)+(5-H2)+(I2-1)+(5-J2)+(K2-1)+(5-L2))
```

**Chart suggestion:** **Figure 6:** one dot per visitor on a 0–100 axis, a line at 70, and a marker at the median.

### 3.5 Errors and critical errors

| Scenario | Errors (recoverable) | Errors (fatal) | Most frequent codes | Critical errors (count, with the description of each) |
|---|---|---|---|---|
| T0 | | | | |
| S1 | | | | |
| S2 | | | | |
| S3 | | | | |
| S3c | | | | |
| S4 | | | | |
| S6 / S3b | | | | |
| S7v / S7n | | | | |
| S8 | | | | |
| TRN / S5 | | | | |

Target: "0 critical errors (wrong diet shown)", extended in the plan to any moment a participant believed a dish was safe when the app did not say so. Result: [__ critical errors in __ sessions].

**Chart suggestion:** **Figure 7:** a bar per error code (recoverable vs fatal), sorted by count.

### 3.6 Exploratory observations (no targets)

| Task | What was observed (n) | Representative quote (code) |
|---|---|---|
| E-S9 Honest status | [__ of 6 understood "Usually open now · not confirmed today" as not a promise; …] | |
| E-DQ Two-question diet card | [noticed "Question 2 of 2": __ of 6; outcome understood: __ of 6; …] | |
| E-WARN Add warning | [Cancel __ / Add anyway __; read the reason: __; …] | |
| E-S10a Data checks | | |
| E-S10b Correction | [expected visitors to see the new price after **Sửa và duyệt**: yes / no; update delay on the visitor phone: __ s] | |
| E-S10c Tour request | | |
| T0 Safety Profile | [time, taps, preset chosen] | |
| S1 way-finding follow-up | | |

### 3.7 Targets checked without users

| Committed target | How checked | Result at the time of the report |
|---|---|---|
| Data use ≤ 2 MB per online session | Network panel on `https://streetbite.pages.dev` with the cache cleared | [__ kB, with what was counted (photos on demand, map tiles); re-measure on the deployed MVP, the prototype's 260 kB figure does not apply] |
| Text contrast ≥ 4.5:1 | `npm run e2e` (axe WCAG 2 A/AA, sun mode) | [pass / fail, date] |
| Touch targets ≥ 44 × 44 px | `npm run e2e`: height ≥ 44 px on 6 screens, English and Vietnamese | [pass / fail]; width not checked; say whether the vendor page and back office were covered |
| Adjustable text size | Settings → Text size | Present |

---

## 4. Conclusions (1 page)

### 4.1 Usability problems, ranked

Ranking: severity (Nielsen 0–4: 0 not a problem, 1 cosmetic, 2 minor, 3 major, 4 catastrophe), then frequency. Severity was rated by two people who then agreed. Any problem linked to a critical error is rated 4. Impact = severity × participants affected.

| Id | Scenario | What happened (and why, from the retrospective) | Participants affected (of n) | Severity (0–4) | Impact | Evidence (codes, quotes, clip) | Suggested change |
|---|---|---|---|---|---|---|---|
| F1 | | | | | | | |
| F2 | | | | | | | |
| F3 | | | | | | | |
| F4 | | | | | | | |
| F5 | | | | | | | |

**Chart suggestion:** **Figure 8:** findings plotted with severity on the y-axis and participants affected on the x-axis, labelled by id. The top-right corner is the fix-first list.

### 4.2 Fix list

Includes every severity 3–4 finding and every finding linked to a critical error:

1. [F__: change …]
2. […]

### 4.3 Targets

The committed doc calls every target a "provisional requirement, subject to further negotiation after usability testing of the prototype". Prompts:

- Which targets were met on this small sample, and which should stay as they are?
- Which were missed because of the design, and which because the target or the measurement was unrealistic? Use S5 "no app" and the PIN page, and S4 "can name the main steps", as examples.
- Which targets should be re-worded for the next test? For example: count-based targets for small samples; S7's "diet filter"; S3's "saved dish".

### 4.4 What this test does not show

Real SMS or Zalo delivery and cost; vendors' behaviour over weeks; whether stalls will confirm their ingredients; crowding effects (X2); places and stalls that are not in the 27; statistical generalisation beyond [6 / 3 / 1–2] participants.

### 4.5 Answers to the client's open questions (doc 01 §10)

| # | Question | What the sessions suggest (opinion, n) |
|---|---|---|
| 2 | Visitors per stall per morning; group size | |
| 3 | Rotating order acceptable? | |
| 5 | Share the exact stall or only the area? | |
| 6 | Visitors' mobile data | |
| 7 | Bánh mì cart hours (only if a bánh mì vendor took part) | |
| 1, 4 | Data ownership and budget; ward rules | Not answerable by this test |

### 4.6 Next steps

[e.g. fix F1–F3, re-test S1 and S3 with 3 new visitors; connect a real SMS or Zalo gateway before re-testing S5.]

---

## Annexes

- A. `01-test-plan.md` (as run), `02-moderator-script.md`, `04-vendor-keyword-card.md`
- B. Blank consent form and SUS (`03-forms.md` §1, §5)
- C. Anonymised data: `results-template.csv`, `sus-template.csv`
