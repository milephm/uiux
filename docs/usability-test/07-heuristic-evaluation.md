# Expert review of the MVP: heuristic evaluation and cognitive walkthrough

12 Dec 2026, on branch `uiux-note-fixes`, after the fixes from the team's review notes (`uiux note.pdf`). This is an **inspection by an evaluator, not a test with users** (HCI Lecture 12): it finds likely problems cheaply before the usability test in `01-test-plan.md`, and does not replace it. Each finding below was fixed in the code unless its status says otherwise.

## 1. Method

- **Heuristic evaluation** against Nielsen's ten heuristics (L12), numbered H-1 … H-10 here so they are not confused with the hidden items H1–H8 of the requirements: H-1 visibility of system status, H-2 match with the real world, H-3 user control and freedom, H-4 consistency and standards, H-5 error prevention, H-6 recognition rather than recall, H-7 flexibility and efficiency, H-8 aesthetic and minimalist design, H-9 help users recognise, diagnose and recover from errors, H-10 help and documentation.
- **Cognitive walkthrough** of the committed scenarios S3 (order card at a stall), S7/S8 (diet question, tour request), the vendor's day on `/vendor`, and the association's tour form. At each step: will the user know what to do, see the control, link it to the goal, and understand the feedback?
- **Mobile context** (L11): one hand, sun, a vendor with busy hands, patchy mobile data in the Old Quarter.
- **Where the evidence came from**: screenshots of every main screen at 390 px and 360 px, in English and Vietnamese, at text sizes Normal and Larger (taken with Playwright); the e2e checks for clipped text and tab labels; the requirements' hidden items H1–H8 and conflicts X1/X2 (doc `requirements/01` §2–3).
- **Severity** (Nielsen, 0–4): 4 catastrophe (must fix), 3 major, 2 minor, 1 cosmetic, 0 not a problem.

## 2. Findings

| # | Where | Problem | Heuristic | Sev. | Fix | Status |
|---|---|---|---|---|---|---|
| R1 | V6 order card | The vendor can only answer **Có** or **Hết món**. When the card asks for something the kitchen cannot do (no fish sauce, a peanut allergy), the vendor has no true answer and may tap **Có** to be polite. For an allergy this is the most dangerous wrong answer in the app (P4, H4). | H-2, H-5 | 4 | A third answer **Không làm được** across the width, shown only when the card asks for something. The visitor reads "The vendor says: they cannot make it this way", with an allergy warning, **Change my order** and "Find another dish". | Fixed |
| R2 | V7 diet card | Only yes/no. A vendor who does not know whether the broth has fish sauce must guess. | H-2, H-5 | 4 | **Không chắc** (not sure) under the two answers; it always ends in "not safe": "The vendor is not sure. For an allergy or a diet, treat this as not safe." | Fixed |
| R3 | V8 tour date chips | Chips showed weekday and day only: "Sun 29" then "Tue 1" reads like going back in time. | H-1, H-2 | 2 | The month on each chip ("Sat / 5 / Dec"), and the screen-reader name "Sat 5 Dec". | Fixed |
| R4 | V8 price | "Total 1800k" is hard to read and means little to a foreign visitor. | H-2 | 2 | Grouped digits and a dollar estimate: "Total 1,800k (about $69)"; the button reads "Send request · 1,800k". | Fixed |
| R5 | V3 stall map | The walk result was printed below the buttons and the privacy line, far from the map it describes, and the button still said "Show walking route" after the route was drawn. | H-1, H-4 | 2 | The result sits right under the map; once a route or line is drawn the button reads "Update the route". | Fixed |
| R6 | VD1 vendor hours | Two time fields side by side at 20 px text: on a phone with a 12-hour clock "10:30 AM" was cut to "10:30 AI". | H-1, H-8 | 3 | One field per row on a phone, two side by side from 480 px. | Fixed |
| R7 | A-Tour form | In the two-column grids a field with a hint made its neighbour stretch to the same height, so input boxes had different heights. | H-4, H-8 | 1 | The grids align their fields to the top. | Fixed |
| R8 | V8, V13 offline | Sending a report or a tour request needed a connection: the button was disabled with "This needs a connection". In the Old Quarter mobile data comes and goes (L11), so the visitor had to remember to come back. | H-3, H-6, H-9 | 3 | Send works offline. The item is kept on the phone, the screen says "Saved on this phone…", V8 shows it under "My requests" as "Waiting for a connection" and V12 lists what waits, each with **Remove**. It goes out by itself when the phone is back online; if the server then refuses it (date full, too many requests), the row says why. At most 10 items wait. | Fixed |
| R9 | Bottom bar (vi) | "Trang chủ" was 65 px wide in a 64 px tab and touched the edge at 390 px and at Larger 360 px. | H-8 | 1 | Tabs may be 68 px wide and the bar's side padding is smaller. | Fixed |
| R10 | V1 greeting | At text size Larger the greeting "Breakfast time. What's cooking?" overflowed its column at 390 px. | H-8 | 1 | The word may break and hyphenate instead of overflowing. | Fixed |
| R11 | V3 offline | If the map's code had not been saved on the phone, opening a stall offline left a blank page (the lazy map failed to load and took the page with it). | H-9 | 3 | The map area shows its empty frame instead; the rest of the stall page works. | Fixed (commit 5a00f1a) |
| R12 | A-Zalo | Each reply appeared twice in the simulated thread: once as the reply and once as an outbox row. | H-8 | 1 | Outbox rows that repeat a reply are left out. | Fixed (commit 5a00f1a) |
| R13 | Radio pills, address cards | The tappable area of the pill was only the drawn pill, under 44 px on some; the address cards had a small native radio. | H-7 (NFR-02) | 2 | The whole pill and the whole card are the target, at least 44 px. | Fixed (commit 5a00f1a) |
| R14 | V4 add button | A long label ("Add 2 more to order") was kept on one line and cut at Larger. | H-8 | 1 | The label wraps, balanced. | Fixed (commit 5a00f1a) |
| R16 | V4 dish facts | Every demo dish said its facts came from published recipes, and there was no way for the vendor to say "this is right": the warning could never go away, so visitors learn to ignore it (H5). | H-1, H-5 | 3 | On VD1, "Khách đang thấy món có gì" lists each dish's facts with **Đúng** / **Sai, báo Hội**; a confirmed dish says "Confirmed by the stall on …" and drops the recipe warning. | Fixed |
| R17 | A7 accounts | Every back-office account could do everything, including reset the live data, and no one could see who changed what (H-5 error prevention, H-9 recovery). A forgotten password needed a developer. | H-5, H-9 | 3 | Roles (Quản lý / Nhân viên): reset, the tour and accounts need a manager; "Nhật ký thay đổi" lists every change; a manager gives a one-time password; everyone changes their own. | Fixed |
| R18 | VD1, A6 channels | A vendor's Zalo or SMS message and the vendor page looked the same in the thread, and the vendor had no way to learn how to use their own phone. | H-1, H-10 | 2 | "· qua Zalo" / "· qua SMS" after the time; once a channel is on, VD1 says to send **MA <số quán> <mã PIN>** once; A6 lists the real messages apart from texts to visitors. | Fixed |
| R15 | V5 order | A dish option ("less chili") and the order note "Less spicy" ask the same thing in two places. | H-4 | 1 | Not changed: the option belongs to one dish, the note to the whole order; merging them needs a decision on the data model. | Open |

## 3. Cognitive walkthrough: what changed in the steps

- **S3, at the stall.** Step "the vendor answers": before, the vendor had no answer for "I can't leave the fish sauce out" (R1). Now each possible answer has its button and each gives the visitor a next step.
- **S7, diet question.** Step "the vendor answers": "not sure" is now an answer, and it is treated as unsafe (R2), which matches the safety rule of FR-13.
- **S8, tour request.** Step "choose a date": the month removes the doubt at a month boundary (R3). Step "send": offline the visitor no longer has to remember to come back (R8).
- **Vendor's day.** Step "change my hours": the times are readable at once (R6). Step "check what visitors read": the facts are on the same page, with one tap to confirm or to report a mistake (R16).
- **Association's day.** Step "a staff member resets by mistake": now only a manager can, and the log shows who did what (R17).

## 4. Limits

- One evaluator; Nielsen recommends three to five. The team should repeat the heuristic pass independently before the pilot.
- Hidden items H7 and H8 (review notes A1 and A2) were not heard in our own interview; the fixes that follow them should be checked in a follow-up interview.
- Severity is the evaluator's estimate. The usability test (`01-test-plan.md`) decides which problems real visitors, vendors and the association actually meet.
