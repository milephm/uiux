# StreetBite — Task Analysis and User Flows

Version 0.3 · 2026-12-12 (review notes: the vendor, not the regular, sends corrections; stalls are asked before a group; "Còn ít"). Version 0.2 · 2026-11-22. Requirement IDs (FR-xx) refer to `01-product-requirements.md`; screen IDs (V/A/SIM) refer to `03-information-architecture-and-screens.md`.

## 1. User scenarios

Scenarios S1–S8 and their target values are defined in the *Usability Requirements Document* and are not repeated here. Two scenarios are added for behaviour that document does not cover.

| # | Scenario | Actor |
|---|---|---|
| S1 | Find a stall that serves a vegetarian dish and is open now | Sarah |
| S2 | Check a dish's broth base, fish sauce, ingredients, price and confirmation | Sarah |
| S3 | Order with a "show to vendor" card, including a diet request or adjustments | Visitor + Anh Phúc |
| S4 | Learn how to order and eat at the stall | Visitor |
| S5 | Set the stall status with one message | Anh Phúc |
| S6 | S1 with no network | Visitor |
| S7 | Recover from a mistake (wrong status, wrong data, wrong filter) | Vendor, visitor |
| S8 | Book the walking food tour for six people | Tour guide |
| **S9** | Arrive at a stall with no vendor update today: Alex sees "Usually open until …" ("usually" means the stall has not confirmed today), decides to walk over anyway, and finds it sold out. He is not misled, because the app never said "open". | Alex |
| **S10** | Chị Liên opens the back office after the rush, sees two stalls not confirmed for 40 days, approves Cô Hồng's price correction (sent by message), asks the tour's stalls about a new group and confirms it once they say yes. Chú Bảo, the regular, still gets his breakfast: the tour starts after the rush. | Chị Liên |

## 2. Hierarchical task analysis

Plans are written as `Plan n:`. Leaf tasks name the screen where they happen.

### T1 — Visitor: eat a dish that fits my diet (S1, S2, S6, S9)

```
0. Eat a dish that fits my diet at an open stall
   1. Tell the app what I avoid                      [V0]  (once)
      1.1 Pick a preset or individual items
      1.2 Mark allergies
      1.3 Save
   2. Find candidate dishes                          [V1 / V2]
      2.1 Turn on "Fits my diet"
      2.2 Turn on "Open now"
      2.3 (optional) Search by dish name
   3. Judge one dish                                 [V4]
      3.1 Read the fit label and its reason
      3.2 Read broth base, fish sauce, allergens
      3.3 Read price range and confirmation date
      3.4 Check lunar-day availability
   4. Judge the stall                                [V3]
      4.1 Read the status line and its time
      4.2 Read busy hours
      4.3 Read extras and "cash only"
   5. Get there                                      [V3]
      5.1 Read landmark and position on the district map
      5.2 (online) Directions (opens Maps)

Plan 0: do 1 on first launch only; then 2 → 3 → 4 → 5.
        If 3.1 is "Not for you", return to 2.
        If 3.1 is "Ask first", continue and do T2 step 3 at the stall.
        If 4.1 is "Sold out" or "Closed", return to 2.
```

### T2 — Visitor: order without a shared language (S3)

```
0. Order at the stall
   1. Add dishes to the order                        [V4 → V5]
      1.1 Tap "Add to order"
      1.2 Set quantity
      1.3 Tick options the stall offers
   2. Show the card                                  [V6]
      2.1 Tap "Show to vendor"
      2.2 Turn the phone to the vendor (or tap Flip 180°)
   3. (if "Ask first") Ask the diet questions        [V7]
      3.1 Show the question card
      3.2 Contains: vendor points at Có or Không
      3.3 Can omit (if the dish has something I avoid that can be left out): vendor points at Được or Không được
   4. Read the vendor's answer on the card           [V6]
      4.1 Vendor taps "Có" (have it) or "Hết món" (sold out)
   5. Pay cash at the posted range

Plan 0: 1 → (3 if the dish is "Ask first") → 2 → 4 → 5.
        If 3.2 is "Có" (it contains what I avoid), 3.3 is "Không được" or 4.1 is "Hết món", go back to T1 step 2.
        A dish that is "Not for you" is not asked about: V7 says so and offers T1 step 2.
```

### T3 — Visitor: eat respectfully (S4)

```
0. Eat the way locals expect
   1. Read the stall routine                         [V11 or V4 "How to eat"]
   2. Sit down, say the dish name
   3. Taste before adding chili or sauce
   4. Leave the seat when finished at busy times
   5. Ask before filming

Plan 0: 1 before arriving; 2–5 at the stall, in order.
```

### T4 — Vendor: tell visitors the stall status (S5, S7)

```
0. Keep my status true
   1. Before opening: send "1"
   2. When the food runs out: send "2"
   3. On a day off: send "3"
   4. Read the confirmation reply
   5. (if wrong) send the right digit
   6. When only a few portions are left for my regulars: send "4"
   7. When the association asks about a tour group: answer "có" or "không"   [VD1 or SMS/Zalo]

Plan 0: 1 or 3 once a day if I remember; 2 or 6 only if a hand is free; 4 after each; 7 when asked, after the rush.
        Doing nothing is allowed: the app falls back to my usual pattern.
```

### T5 — Guide or visitor: book the walking food tour (S8)

```
0. Book the tour for a group
   1. Open Tour                                      [V8]
   2. Choose a date (full dates cannot be picked; the start time is fixed)
   3. Enter group size (the form says the limits and why), name, contact, diet note
   4. Send the request
   5. Read the confirmation screen                   [V9]
   6. Later: check the request status                [V9]

Plan 0: 1 → 2 → 3 → 4 → 5; 6 when the association has answered.
```

### T6 — Association: keep data correct and handle bookings (S10)

```
0. Run the back office
   1. Review stall freshness                         [A1]
   2. Decide each pending correction                 [A2]
   3. Ask the tour's stalls about each new request   [A3 → VD1/SMS/Zalo]
   4. Decide each tour request                       [A3]
   5. (when needed) change the tour                  [A3b]

Plan 0: any order, once a day after the rush; 4 only after the stalls answered in 3.
```

### T7 — Vendor: fix my stall's data (S7)

```
0. Get a wrong price, hours or dish fixed
   1. Price or hours: change them on the vendor page          [VD1]  (live at once)
   2. Ingredients, diet, anything else: send "Sửa <what>"     [VD1, SMS/Zalo]
      or the change form on the vendor page                  [VD1]
   3. Read the reply

Plan 0: 1, or 2 → 3. For 2 the association decides (T6 step 2). The regular (Chú Bảo) is not asked to do this.
```

## 3. User flows

### Flow A — Find and judge (T1)

```mermaid
flowchart TD
  start([Open app]) --> first{First launch?}
  first -- yes --> V0[V0 Safety Profile]
  V0 --> V1
  first -- no --> V1[V1 Home]
  V1 -- "Fits my diet + Open now" --> list[Filtered dishes]
  V1 -- search --> V2[V2 Explore]
  V2 --> list
  list -- tap dish --> V4[V4 Dish]
  V4 --> fit{Fit label}
  fit -- "Not for you" --> list
  fit -- "Fits you / Ask first" --> V3[V3 Stall]
  V3 --> st{Status line}
  st -- "Sold out / Closed" --> list
  st -- "Open / Usually open / May be sold out" --> go([Walk there])
```

### Flow B — Order (T2)

```mermaid
flowchart TD
  V4[V4 Dish] -- "Add to order" --> V5[V5 Order]
  V5 -- "other stall's dish already in order" --> swap{Replace order?}
  swap -- yes --> V5
  swap -- no --> V4
  V5 --> ask{Any item 'Ask first'?}
  ask -- yes --> V7[V7 Diet question card]
  V7 -- "contains: Có / can omit: Không được" --> back([Back to results])
  V7 -- "contains: Không" --> omit{Can-omit question?}
  omit -- yes --> V7b[V7 can omit]
  omit -- no --> V6
  V7b -- "vendor: Được" --> V6
  V7b -- "vendor: Không được" --> back
  V7 -. "dish is Not for you" .-> back
  ask -- no --> V6[V6 Show-to-vendor card]
  V6 -- "vendor: Có" --> done([Eat, pay cash])
  V6 -- "vendor: Hết món" --> back
```

### Flow C — Vendor status (T4)

```mermaid
flowchart TD
  msg([Vendor sends a message]) --> parse{Understood?}
  parse -- "1 / mở" --> open[Status = Open, time stamped]
  parse -- "2 / hết" --> sold[Status = Sold out, time stamped]
  parse -- "3 / nghỉ" --> closed[Status = Closed, time stamped]
  parse -- "sua ..." --> queue[Correction queued for association]
  parse -- no --> help[Reply lists the three digits]
  open --> reply[Confirmation reply]
  sold --> reply
  closed --> reply
  queue --> thanks[Thank-you reply]
  reply --> app[Visitor app shows status + time]
  none([No message today]) --> fallback[App shows usual pattern, 'not confirmed today']
```

### Flow D — Tour booking (T5, T6)

```mermaid
flowchart TD
  V8[V8 Tour form] --> valid{Valid?}
  valid -- no --> err[Errors next to fields] --> V8
  valid -- yes --> V9[V9 Request: Pending]
  V9 --> A3[A3 Association list]
  A3 --> ask[Ask each stop: VD1 / SMS / Zalo]
  ask --> ans{All stops 'có'?}
  ans -- yes --> conf[A3 confirm]
  ans -- no --> dec[A3 decline or change the route]
  conf --> ok[V9: Confirmed + notice; stops told]
  dec --> no[V9: Declined + notice; stops told]
```

### Flow E — Correction (T7, T6)

```mermaid
flowchart TD
  r([Vendor: 'Sửa ...' or change form]) --> q[A2 Queue: Pending]
  pv([Vendor: price or hours on VD1]) --> live[Live at once; logged as approved in A2]
  v([Visitor: Report wrong info, V13]) --> q
  q -- approve --> pub[Marked approved; association edits data]
  q -- reject --> rej[Marked rejected]
```

## 4. Where errors are likely, and the design response

| Step | Likely slip or mistake | Response |
|---|---|---|
| T1 1.1 | Visitor does not know bone broth is not vegetarian here | Preset includes bone broth and fish sauce (FR-02) |
| T1 3.1 | Reads "vegetarian option" as fully vegetarian | Three explicit labels with the reason shown (FR-08) |
| T1 4.1 | Takes an old status as current | Time next to every status; "may be sold out" after the usual time (FR-05) |
| T2 2.2 | Vendor cannot read the card upside down or in glare | Flip 180°, dark text on plain bright ground, very large type (FR-12) |
| T2 3.2 | Vendor's "yes, no meat" is ambiguous | Question names each substance; vendor points at Có / Không (FR-13) |
| T4 1–3 | Typo, diacritics, wrong digit | Tolerant parser, help reply, latest message wins (FR-31, FR-32) |
| T5 2–3 | Past date, full date, group too large or too small | Only valid dates can be picked, full ones are marked; the stepper stops at the limit and says why; inline validation before sending (FR-19) |
