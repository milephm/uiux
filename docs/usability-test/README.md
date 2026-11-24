# Usability test: StreetBite prototype

Everything needed to plan, run and report the team's formative usability test (HCI Lecture 12).

**Where the prototype is now.** This kit is written against the prototype. Since 24 Nov 2026 `https://streetbite.pages.dev` serves the MVP, which has no visitor demo clock and no `/sim/vendor`. The prototype is at `https://cabdfc66.streetbite.pages.dev`: use that address wherever the kit says to open the app, or update the scripts for the MVP first (the demo clock and the reset are in the back office under **Công cụ**; vendor messages are sent from `/vendor` or `/admin/zalo`).

| File | What it is for |
|---|---|
| `01-test-plan.md` | The plan, in the order of L12 s35: purpose, objectives and traceability to the committed targets, participants and ethics, method and validity threats, the per-scenario task plans, environment and the demo-clock settings, roles and schedule, measures and analysis, report contents |
| `02-moderator-script.md` | Word-for-word scripts. Visitor session in English; vendor and association sessions in Vietnamese with English glosses. Each has the device setup taps, task wording, moderator notes and reset steps |
| `03-forms.md` | Everything to print: consent forms (EN/VI), screening questions, observer data sheets, rating cards, SUS (EN/VI) with scoring, the vendor card-comprehension sheet, debrief notes |
| `04-vendor-keyword-card.md` | The printable Vietnamese keyword card (1 / 2 / 3, replies, corrections with "Sửa: …") and the one-minute spoken explanation |
| `05-report-template.md` | The report skeleton in the L12 s34 structure, with result tables, SUS formula, findings table and chart suggestions |
| `06-dry-run-report.md` | Expert review done before the pilot (no participants): what passed, the app and test-material problems found, and the order to fix them in |
| `results-template.csv` | One row per participant × task (98 rows, pre-filled with codes, order, demo clock, limits and targets). `position` counts rows within the session, so S6 and S3b are positions 7 and 8 here, although plan §5.1 numbers them as one block (7) |
| `sus-template.csv` | One row per SUS respondent. The score formula is in `05-report-template.md` §3.4 |

## Order of use

1. Read `01-test-plan.md`. Fill in the owners and dates in §6.6 and §7.4.
2. Do the "Before the first session" checklist (plan §6.6).
3. Print `03-forms.md` and `04-vendor-keyword-card.md`. Print the task cards from the read-aloud text in `02`.
4. Run the pilots with `02`. Fix the wording in `02` and `03`.
5. Run the sessions with `02` and `03`. Copy the sheets into the two CSV files the same day.
6. Analyse as in plan §8.3. Write the report from `05-report-template.md`.

## Team decisions

All ten team decisions listed at the top of `01-test-plan.md` (demo times, S2 ↔ S3 counterbalancing, the S6 target dish, the reading of "diet filter" in S7, the success rules, median comparison of SUS and ratings, participant codes, the moderator as owner in the diet-question task, vendors typing their message, and the budget of 800,000 đ for the sessions and pilots) were confirmed by the product owner on 23 Nov 2026.

## Three things that must be true before the first session

1. **The production build is on a free HTTPS host, at the root path, with an SPA fallback** (Netlify or Cloudflare Pages). On one iPhone and one Android it reaches "Saved offline · 8 stalls ready without data" and opens again in airplane mode. Without this there is no S6 and no own-phone testing.
2. **Every test phone passes the setup check at demo time 23 Nov 2026, 10:40** (or 07:40 for vendors). Stall #5 shows "Open · updated 10:40" after the simulator message, and `/dish/pho-chay` shows "today is one of them". The lunar note needs the browser's Chinese calendar.
3. **The pilots have been run, and a second native Vietnamese speaker has read the vendor and association scripts, forms and keyword card.** The changes must be made before VIS1 and VEN1.
