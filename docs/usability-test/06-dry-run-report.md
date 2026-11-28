# Dry-run report: what to fix before the pilot

> **Note (28 Nov 2026): this report is history.** It reviews the first version of the test kit against the **prototype** (the 8 fictional stalls, the visitor demo clock and `/sim/vendor`), as it stood on 23 Nov 2026. The kit was then rewritten for the MVP at `https://streetbite.pages.dev` (see "Changes from the prototype version" in `README.md`). **The MVP kit has not been dry-run yet**, and it has not been piloted. Findings below that name the simulator, the visitor demo clock, the seed stalls (#1–#8 of the prototype) or the prototype's hosting no longer apply; the Vietnamese-wording findings may still apply to the parts of the kit that were kept (the keyword card and the consent forms). Do not read this report as evidence about the MVP kit.

23 Nov 2026 · production build served the way Cloudflare Pages serves it (`wrangler pages dev`)

## 1. What this report is

Five checks were run on the test kit and the prototype before any participant is recruited. They are an **expert review**: scripted walkthroughs of the three sessions, a technical check of the deployed build, and a read of the Vietnamese materials. They were done by AI agents with Playwright, not by people.

This report therefore contains **no participant data**: no completion times, error rates, satisfaction ratings or SUS scores. `results-template.csv` and `sus-template.csv` are untouched, and `05-report-template.md` is still to be filled from the real sessions. In the terms of Lecture 12, this is evaluation without users (cognitive walkthrough and review), done to make the test with users worth its cost.

| # | Check | How |
|---|---|---|
| T1 | Deployment and setup | Deep links, offline, demo clock, lunar note, headers, manifest, reset. Chromium (Pixel 7 profile) and WebKit (iPhone 14 profile) |
| T2 | Visitor session | Script 02 §1 run as moderator and as first-time visitor; wrong turns tried; each screen looked at |
| T3 | Vendor session | Script 02 §2; about 60 malformed messages; the three cards checked against the comprehension sheet |
| T4 | Association session | Script 02 §3 on a phone and a laptop viewport; wrong turns tried |
| T5 | Vietnamese read | Script, forms, keyword card and app strings: correctness, register, fidelity to the English, match with the app |

Finding ids keep their source: F (T1), V (T2), N (T3), A (T4). Severity is Nielsen's scale, 0 (not a problem) to 4 (must fix before release). "Observed" means the behaviour was seen in the running app; "predicted" is a reviewer's judgement about a first-time user.

## Status on 23 Nov 2026, after the fixes

- **App, fixed and covered by tests:** V-01 / N-01 (a new page opens at its top), V-02 (search falls back to matching each word, with synonyms), N-02 / N-04 (word digits, "số 1", "hết rồi", "hôm nay nghỉ", "đang bán" are accepted), V-11 ("Change what I avoid" on a dish that is not for you).
- **A-04 is handled in the script, not on the screen.** A note on the corrections page would have answered the question the session asks ("what price will visitors see?"). The moderator now reads a debrief sentence to every participant in the retrospective (script §3.7).
- **Test materials:** every change in §4 is made in `01`–`04` and the results template, including the four Vietnamese "must change" items and the "should change" list. Requirements doc 04 §4 lists the new keywords.
- **"Fix if time allows" table, also fixed:** N-10 (the unknown reply says the status has not changed), N-03 (the thread scrolls by itself), N-06 (answer buttons on the diet card have no colour), N-07 (larger simulator text), N-05 (a bare "Sửa" gets its own reply), A-03 (the stall table fits a phone), A-07 ("Hoàn tác" on a decided item), A-06 (a waiting correction shows what visitors see now), A-14 (column renamed "Báo trạng thái hôm nay"), V-08 ("View order" and "Add one more" after adding), V-09 (the tour form keeps its input, limits the date, lists requests first), V-05 (a confirmed-open pin is green and filled), V-13 (the first answer is repeated with the outcome; "Your order was not changed."), V-16 (search results are compact rows with the stall's status), F2 (a status stamped later than the demo clock is not shown), A-13 (Back in a fresh tab goes Home), V-17 ("Clear search" when no filter is on), V-19 (a dish or stall page marks the tab it was opened from), F1 (`/stall/5` works).
- **Not changed, on purpose:** V-14. Ticking the six items by hand does not light the Vegetarian preset, and a preset is set only by pressing it. This is the behaviour agreed with the product owner for the preset fix, and tests hold it in place. "Save my profile" below the fold is also unchanged.
- **Partly:** V-13 shows the first answer with the outcome, not under the second question, because an old answer under a new question was removed earlier as misleading.
- **Still open:** the optional wording changes, and everything in §6.

The sections below are the findings as they were before these fixes.

## 2. What held up

- **The build works on Pages.** Deep links load directly and after a reload; the service worker installs; all 12 dish pages and 8 stall pages open offline on both engines, including a deep link opened cold while offline; the headers and the manifest are right.
- **Every expected answer in the plan matches the app at the demo times.** Stall #5 shows "Open · updated 10:40" after the staged message, `/dish/pho-chay` shows the lunar note, and the 07:40 patterns for the vendor session are as the plan lists them.
- **The setup and reset steps of all three sessions produce what the script promises.** Reset returns an identical start state.
- **The texts agree.** The three vendor cards, every reply, status line and admin label quoted in the plan, script, forms and keyword card match the app character for character. No spelling or diacritic error was found in the Vietnamese.

## 3. App problems, in order of priority

### Fix before the pilot

| Id | Problem | Why it matters for the test | Sev. | Fix |
|---|---|---|---|---|
| V-01, N-01 | **A new page keeps the previous page's scroll position** (observed, found independently in two sessions). The Guide opens at its bottom, the tour form opens with Date off screen, a stall opens at "Where to find it", and the "can you leave it out" card opens with its greeting cut off | It distorts S4, S8, S1, T0 and the card-comprehension task S3c3. Participants would be timed on a defect we already know | 3 | Scroll to the top on every forward navigation; keep the browser's restoration for Back |
| V-02 | **Search matches the whole phrase in one field.** "vegetarian sandwich" (the words on the S3 task card), "cafe", "bread", "beef pho", "coffee Chu Tu" all give "No dishes found" (observed) | S3, S1 and S6 search paths fail for the most natural queries | 3 | Match each word across dish name, stall name and description; add a few synonyms |
| N-02, N-04 | **The vendor parser rejects what the materials tell vendors to say.** The spoken explanation says "nhắn số một"; typed "một", "số 1", "nhắn 1" get "Chưa hiểu". So do "hết rồi", "hết hàng rồi", "nghỉ hôm nay", "đang bán" (observed) | Threatens the committed "first message accepted" target for a reason that is ours, not the vendor's | 3 | Accept word digits, "số 1", "nhắn 1", and a keyword followed by "rồi" / "hôm nay"; or change the materials (§4) |
| A-04 | **"Duyệt" marks a correction as approved but nothing says the visitor data is unchanged** (observed; a known prototype limit) | The participant leaves believing a price was published | 3 | One line on the screen ("Bản thử: giá khách thấy chưa đổi"), and a debrief sentence in the script |
| V-11 | **The dish page that says "Not for you · Contains egg" has no way to the profile.** The only control that fits "the app is wrong" is "Report wrong information" (wrong turn observed) | S7v has a 20 s target; a dead end here is likely | 3 | "Change what I avoid" inside the fit box; an edit icon on the profile chip |

### Fix if time allows; otherwise observe in the test

| Id | Problem | Sev. |
|---|---|---|
| N-10 | The "Chưa hiểu tin nhắn" reply does not say the status stayed the same | 2 |
| N-03 | The simulator thread does not scroll to the newest message; after 3–4 messages the reply and the input are off screen | 2 |
| N-06 | Vendor answer buttons are coloured for the visitor: green "Có" means "it contains meat". A vendor may read green as "fine" | 2 |
| N-07 | Simulator text is 12–16 px, small for older vendors; the field has no hint | 2 |
| N-05 | "Sửa" alone, or "Sửa:" with nothing after it, is answered with the 1/2/3 hint | 2 |
| A-03 | The back-office stall table is wider than its box on phone and laptop; two columns are cut off with no scroll cue | 2 |
| A-07 | "Duyệt" / "Từ chối" and "Xác nhận" / "Từ chối" sit side by side, with no confirmation and no undo | 2 |
| A-06 | A vendor correction card shows no dish and no current value to compare with | 2 |
| A-14 | Column "Tin nhắn gần nhất" shows only the time of today's status message, never a correction | 2 |
| V-08 | "Add to order" looks the same after adding; a second tap makes "2 ×". "View order" is a small text link | 2 |
| V-09 | Tour form: leaving it loses the input; the date field allows past dates; "Send request" is below the fold | 2 |
| V-05 | On the map, the confirmed-open pin looks the same as the unconfirmed ones | 2 |
| V-13 | Diet card: the first answer disappears when the second question appears; "Keep current order" gives no feedback | 2 |
| V-14 | Profile: six items ticked by hand do not light the Vegetarian preset; Save is below the fold | 2 |
| V-16 | Search results are tall cards, about 1.5 per screen, with no stall status | 2 |
| F2 | A status sent at 10:40 survives when the demo clock is moved back to 07:40 | 2 |
| A-13, V-17, V-19, F1 | Back arrow in a fresh `/admin` tab leaves the app; "Clear filters" shown with no filter on; wrong tab highlighted on pages opened from Home; `/stall/5` is not an address (`/stall/s05` is) | 1 |

**V-12 is not listed as a defect.** Tapping the active Vegetarian preset clears its six items. The product owner asked for this behaviour on 23 Nov 2026. The reviewer still rates the silent clearing as risky (3), so the script keeps it as a trap to observe in S7v.

## 4. Test-material problems

### Plan and success rules

| Id | Problem | Change |
|---|---|---|
| V-04 | **S1 cannot fail.** The right stall is named on the first Home card at 0 taps, so a pass does not show that the participant saw "Open · updated 10:40" | Score the sheet's existing "status line read aloud or pointed at" box, or ask "How do you know it is serving?" before stopping the clock |
| V-06 | **S6 asks for a place "serving right now"**, but the only right answer shows "not confirmed today", straight after E-S9 probed that wording | Stage "1" for stall #11 in setup, or reword the card to "should be open now"; add an outcome for "none is confirmed" |
| V-03 | The plan says no known search word fails in S3. "vegetarian sandwich" does | Correct the sentence; expect SRCH errors |
| N-09 | "Every message gets a reply" is not true for an empty send | Say "every non-empty message"; code empty sends as MISS |
| V-07, V-10, N-11 | S2 answer 4 can come from the price line; S8 date-picker taps are not defined; card element (e) "no meat or fish" is open to interpretation | Add a tick box for the source of answer 4; count the date as a fixed 2 taps; define (e) as "names thịt or says ăn chay" |
| A-05 | E-S10a is answered at a glance (first row, red) | Keep it as a warm-up; drop the time |
| V (§3.13) | Visitor time limits add up to about 24.5 min before ratings, three exploratory tasks, SUS and the retrospective | Decide in the pilot what is dropped first |

### Moderator script

- **Reset before changing the clock** for a vendor session (F2), and finish the welcome step before looking for "Saved offline" (F3).
- **One tab at a time.** An open tab does not refresh, and a stale `/admin` tab overwrote a tour confirmation made in another tab (A-09, N-08, observed). Close all tabs before each reset.
- **Card 3:** open `/diet-card/banh-cuon` by address or reload the tab, until V-01 is fixed (N-01).
- **Vendor tasks:** clear the simulator thread before each task so the reply is on screen (N-03); reload the stall page to show the visitor side (N-08).
- **Association session:** name the device (phone or laptop) and add the laptop way of typing the demo clock (A-01); list the Vietnamese validation messages for S8g (A-11); add a debrief line about "Duyệt" (A-04) and how to restore after a mis-tapped "Từ chối" (A-07).
- **Path lists:** add the Home search field (V-18). Until V-01 is fixed, "scroll Home to the top" before each task (V-15).
- **Learning clock:** script and keyword card start it at different sentences (T5). Pick one.

### Vietnamese wording (T5)

Must change before the pilot:

1. **Keyword card:** "Nhắn **một số** đến" reads as "send several". Use "Nhắn **một con số** (1, 2 hoặc 3) đến số máy".
2. **Card tasks (script §2.4):** "Cô đọc giúp cháu" asks for reading aloud, and "một cô bán bánh cuốn" next to the participant's "cô" confuses who answers. Use "một người bán…" and "Cô xem rồi nói cho cháu biết: người khách này muốn gì ạ?".
3. **Consent form:** it promises "quà cảm ơn"; the plan's thank-you is buying two portions (vendors) or a drink (association). Say what is actually given.
4. **Consent form read aloud:** it is written for the eye ("chúng tôi", "anh/chị/cô/chú"). Add a moderator note on how to say it in a cô/cháu conversation, and add "bác".

Should change: the address rule in the script (older than your parents is *bác*, not *cô*); "thử cô" → "kiểm tra cô"; the three rating statements built as "… là dễ"; "tin sau cùng được tính" (heard as "charged") → "máy chỉ lấy tin sau cùng"; "Sáng nào cô đông khách nhất" (means "which morning"); SUS items 2 and 7; the S5 statement is a negative on an agree scale, so add a spoken check after the number; screening questions Q3 and Q9 have no spoken wording. The reviewer also listed about twenty optional wording changes; they are not repeated here.

## 5. What this means for the committed targets

| Target | Risk seen | Cause |
|---|---|---|
| S1 ≤ 60 s, ≤ 4 taps | Met trivially | V-04: the measure does not discriminate |
| S3 ≤ 45 s | At risk | V-02 search failure; options only on the order page; V-08 |
| S4 ≤ 60 s, recall of 5 elements | At risk | V-01: the Guide opens at its end, and step 2 holds element 1 |
| S6 ≤ 90 s | Ambiguous outcome | V-06 |
| S7v ≤ 20 s | At risk | V-11; the chip does not look like a button |
| S8 ≤ 2 min | At risk | V-01, V-09 |
| Vendor first message accepted (≥ 95%) | At risk | N-02, N-04 |
| Keyword learning ≤ 120 s | Tight | The explanation alone takes 60–70 s (N-12, not timed with a person) |
| Card comprehension | No risk seen in the cards themselves | N-01 for Card 3 until fixed; N-06 worth recording |

These are predictions. Only the sessions can confirm or refute them, and a prediction that turns out wrong is itself a result for the report.

## 6. Not verified

- **Real phones.** Safari on a real iPhone, the native date-and-time picker (the checks typed into the field), real airplane mode, "Add to Home Screen", "Open in Maps". WebKit on Windows is not iOS Safari.
- **The real host.** HTTPS, headers and compression on the `pages.dev` address.
- **Real people.** Whether "mở hàng" is read as "open" or as "the first sale of the day"; whether the spoken 1–5 scale works for stall owners; whether the cards are legible in sunlight; how long the one-minute explanation really takes. The T5 read does not replace the second native reader in plan §6.6.

## 7. Recommended order of work

1. Fix the five app problems in §3 "Fix before the pilot" (V-01 first: it is small and affects four tasks).
2. Apply the plan, script, form and card changes in §4.
3. Deploy to Cloudflare Pages and do the real-phone checks in §6.
4. Have a second native speaker read the changed Vietnamese.
5. Run the two pilots. Then run the sessions and write the report from `05-report-template.md`.
