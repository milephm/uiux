# StreetBite — Information Architecture and Screens

Version 0.2 · 2026-11-22. Rules and exact copy referenced here are in `04-data-and-content-model.md`; visual rules in `05-design-system.md`.

## 1. Sitemap

```
StreetBite
├── Visitor app
│   ├── V0  Welcome + Safety Profile        /welcome
│   ├── V1  Home                            /
│   ├── V2  Explore                         /explore
│   │   ├── V3  Stall                       /stall/:stallId
│   │   └── V4  Dish                        /dish/:dishId
│   ├── V5  Order                           /order
│   │   ├── V6  Show-to-vendor card         /order/card
│   │   └── V7  Diet question card          /diet-card/:dishId
│   ├── V8  Tour                            /tour
│   │   └── V9  Tour request                /tour/requests/:requestId
│   ├── V10 Saved                           /saved
│   ├── V11 Guide                           /guide
│   ├── V12 Settings                        /settings
│   └── V13 Report wrong information        (sheet over V3 or V4)
├── Vendor channel (simulated in the prototype)
│   └── SIM1 Message simulator              /sim/vendor
└── Association back office
    ├── A1  Stalls overview                 /admin
    ├── A2  Corrections                     /admin/corrections
    └── A3  Tour requests                   /admin/bookings
```

## 2. Navigation

- **Bottom bar**: Home · Explore · **Order** (raised centre button with item count) · Tour · Saved. It is on every visitor screen except V6 and V7 and the first-launch V0 (see below): V1, V2, V3, V4, V5, V8, V9, V10, V11, V12, V0 when opened in edit mode, and the Not-found page. Current tab: V1, V2, V5, V8 and V10 mark their own tab; V3 and V4 mark Explore; V9 marks Tour; V11, V12, V0 in edit mode and Not found mark none. It is not on the vendor simulator or the back office (SIM1, A1–A3).
- The pinned "Add to order" strip on V4 sits directly above the bar, clear of the raised Order button; every screen with the bar keeps its last content above the bar and that button.
- **Header** on V1: greeting, Safety Profile chip (opens V0 in edit mode), settings icon (V12).
- **Back arrow** on V3, V4, V6, V7, V9, V11, V12 and every A/SIM screen.
- V6 and V7 are full-screen with no bottom bar: the vendor must see only the card. V0 on first launch has none either, because the visitor has to finish or skip it first.
- SIM1 and A1–A3 are reached from V12 → "Prototype tools". In the MVP the back office moves behind sign-in and SIM1 is replaced by real messages.
- First launch with no saved profile redirects `/` → `/welcome`. "Skip for now" stores an empty profile and does not redirect again.

## 3. Screen inventory

### V0 Welcome + Safety Profile — FR-01, FR-02, FR-20
- Language switch (English / Tiếng Việt).
- Diet presets as chips: Vegetarian, Vegan, No pork. Picking one ticks its substances below.
- "I avoid" checklist: meat, pork, fish, shellfish, bone broth, fish sauce, egg, dairy.
- "Allergies" checklist: peanuts, tree nuts, shellfish, egg, gluten, soy, milk, sesame.
- Live preview of the warning block that will appear on the order card.
- Legend of the three fit labels.
- Disclaimer (exact copy in doc 04 §7).
- Actions: **Save my profile** (primary), Skip for now.

### V1 Home — FR-04, FR-05, FR-06, FR-22
- Greeting by time of day; Safety Profile chip summarising the profile ("Vegetarian · No peanuts" or "Set my diet").
- Offline line: "Saved offline · 8 stalls ready without data".
- Search field → V2 with focus.
- Filter chips: Open now · Fits my diet · Under 50k. ("Fits my diet" is hidden when the profile is empty.)
- "Good right now" — horizontal dish cards (photo, fit label, Vietnamese name, English description, price range, stall).
- "Stalls" — stall rows in rotating order (name, number, kind, status line).
- Cards: "How to eat at a stall" → V11; "Walking food tour" → V8.
- Empty state when filters match nothing: "Nothing matches right now" plus a "Clear filters" button.

### V2 Explore — FR-03, FR-04, FR-06, FR-23
- Search field (accent-insensitive; matches dish names first, then the dish's stall name or kind, then descriptions and ingredients), same filter chips as V1.
- Segmented control: List · Map.
- List: dishes when a query is typed, otherwise stalls. Sort control: Fair order (default) · Nearest.
- Map: district map with one pin per stall; each pin carries the stall number and a status icon; tapping a pin shows a stall row.
- "Nearest" asks for location only when chosen; if refused, stays on Fair order and says why.

### V3 Stall — FR-05, FR-15, FR-16, FR-17, FR-18, FR-23
- Name, number, kind; status line with time; confirmation date of the stall's data.
- Usual pattern sentence ("Opens about 05:00, until sold out, usually before 11:30").
- Busy-hours bar chart with the "quieter after …" hint.
- Dishes of this stall (dish rows with fit labels).
- Good to know: cash only, extra charges, "Please ask before filming" / "No photos of the owner, please".
- Landmark text, mini map, "Open in Maps" (online only; opens in the same tab, so Back returns to the app).
- Actions: Save, Share, Report wrong information.

### V4 Dish — FR-07 to FR-11, FR-14
- Photo (loads on tap when online; placeholder illustration otherwise).
- Vietnamese name, "Say it: …", English description, spice level.
- Price range + "confirmed 12 Nov 2026".
- Fit label with its reason ("Contains bone broth", "Not confirmed by the vendor yet", "Can be made without pâté — ask").
- Confirmation badge or "Not confirmed yet".
- Availability note for lunar-day dishes, including whether today qualifies.
- Ingredients: Vietnamese name with English gloss; no quantities.
- "Broth: beef bones" and "Fish sauce: yes / no / in the dipping sauce".
- How to eat: numbered steps.
- Actions: **Add to order** (primary, the only filled colour button), Ask the vendor (→ V7, shown when the label is *Ask first*), Report wrong information.

### V5 Order — FR-11
- One stall per order. Stall name and status at the top.
- Lines: dish, quantity stepper (1–9), option chips offered by that stall.
- Adding a dish from another stall asks: "Start a new order at {stall}? Your current order will be cleared."
- Estimated total as a range. Note: "You pay the vendor in cash."
- Actions: **Show to vendor** (primary, disabled when empty), Clear order.
- Empty state: "Your order is empty" plus a button to Explore.

### V6 Show-to-vendor card — FR-12
- Top bar (small, English): stall name, close.
- Vendor area (Vietnamese, very large): greeting, lines, option notes, warning block, thanks.
- Vendor answer buttons: **Có** and **Hết món**. Tapping one shows the visitor an English explanation ("The vendor says: yes, we have it" / "The vendor says: sold out").
- Visitor area (small, English): the same order as a sentence.
- Flip 180° rotates only the vendor area.
- Disclaimer at the bottom.

### V7 Diet question card — FR-13
- Same layout as V6. Vendor area asks up to two questions, one after the other, each naming the substances: **Contains** ("does the dish contain …?", answers **Có** / **Không**) and **Can omit** ("can it be made without …?", answers **Được** / **Không được**). Doc 04 §6 says when each is asked; a substance asked about in the first question is not asked again in the second.
- Between two questions the screen shows only the progress line "Question 2 of 2"; the answer to the first question is cleared.
- After the last answer there is an outcome. English explanation and next step: safe → "Add to order"; not safe → "Find another dish". The two answer areas are then disabled (muted, still readable) until the visitor taps "Ask again".
- A dish that is *Not for you* (it contains something avoided that cannot be left out) is not askable: the screen shows "This dish contains {list}, which you avoid." with a link "Find another dish" → V2, and no questions.

### V8 Tour — FR-19
- What the tour is: stops, duration, when it runs and why ("after the morning rush, so regulars keep their seats").
- Form: date, slot (08:30 / 09:30), group size stepper, contact name, phone or email, diet note.
- Errors appear next to the field (copy in doc 04 §6).
- Action: **Send request**. Below: "My requests" with status chips.

### V9 Tour request — FR-19
- Summary of the request (date, start time, group size, contact name, phone or email as entered, and the diet note when there is one) and a status: Pending / Confirmed / Declined, each with one sentence on what happens next.

### V10 Saved — FR-17
- Saved stalls as stall rows; remove with one tap; Share.
- Empty state: "No saved stalls yet."

### V11 Guide — FR-14
- "At the stall" steps (ordered diagram), then tips grouped as: Ordering · Eating · Paying · Being a good guest.

### V12 Settings — FR-20, FR-21, FR-22
- Language · Text size (Normal / Large / Larger) · Sun mode · Edit Safety Profile.
- Offline status and data date.
- Prototype tools: Vendor message simulator, Association back office, Demo clock (set "now"), Reset demo data.

### V13 Report wrong information — FR-18
- Bottom sheet: what is wrong (price / hours / ingredients / other), short text (max 280 characters), Send.
- Confirmation: "Thank you. The association checks reports before changing anything."

### SIM1 Vendor message simulator — FR-30 to FR-33, FR-50
- Stall picker (stands in for the sender's phone number).
- Message thread styled as plain SMS: vendor messages right, replies left.
- Quick-send keys: 1 · 2 · 3, plus a free-text field.
- A line showing how the visitor app now displays that stall.

### A1 Stalls overview — FR-40
- Table: number, stall, status now, last vendor message, data last confirmed (days ago). Sorted by oldest confirmation; rows older than 30 days are flagged "Cần kiểm tra".
- Links to A2 and A3 with pending counts.

### A2 Corrections — FR-41
- Pending first. Each item: stall, dish (if any), text, source (regular / visitor), time. Actions: Duyệt / Từ chối.

### A3 Tour requests — FR-42
- Pending first. Each item: date, slot, group size, contact, diet note. Actions: Xác nhận / Từ chối.

## 4. Storyboard (S1 → S3, Sarah)

| Frame | Where | What she sees | What she does |
|---|---|---|---|
| 1 | Dorm, 10:40 | V1: "Vegetarian" chip, "Saved offline" | Taps "Fits my diet", then "Open now" |
| 2 | Dorm | Dish cards: Cơm chay — *Fits you*; Bánh mì chay — *Ask first* | Taps Cơm chay |
| 3 | Dorm | V4: no bone broth, no fish sauce, 30–40k, confirmed by vendor | Taps the stall name |
| 4 | Dorm | V3: "Open · updated 10:35", busy 11:30–12:30, landmark "next to the pagoda gate" | Walks over |
| 5 | Stall | Locals sitting; no queue | Opens V5, sets 1 × Cơm chay, taps "Show to vendor" |
| 6 | Stall | V6 in large Vietnamese with "Em không ăn: thịt, cá, nước xương, nước mắm" | Turns the phone to Chị Mai |
| 7 | Stall | Chị Mai taps **Có** | Sits down, pays the posted price |

## 5. Screen ↔ requirement coverage

Every FR marked **P** in doc 01 appears on at least one screen above: FR-01–02 (V0), FR-03–04 (V1, V2), FR-05–06 (V1–V3), FR-07–10 (V4), FR-11 (V5), FR-12 (V6), FR-13 (V7), FR-14 (V4, V11), FR-15–18 (V3, V10, V13), FR-19 (V8, V9), FR-20–22 (V0, V12), FR-23 (V2, V3), FR-30–33 and FR-50 (SIM1), FR-35 (V3), FR-40–42 (A1–A3).
