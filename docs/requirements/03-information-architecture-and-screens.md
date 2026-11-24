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
├── Vendor
│   └── VD1 Vendor page (PIN sign-in)       /vendor   (/vendor?stall=5 fills in the stall)
└── Association back office (signed in)
    ├── A0  Sign-in                         /admin/login
    ├── A1  Stalls overview                 /admin
    ├── A2  Corrections                     /admin/corrections
    ├── A3  Tour requests                   /admin/bookings
    ├── A4  Stall editor                    /admin/stalls/:stallId, /admin/stalls/new
    ├── A5  Dish editor                     /admin/dishes/:dishId, /admin/dishes/new?stall=:stallId
    ├── A6  Zalo (simulated)                /admin/zalo
    └── A7  Demo tools                      /admin/tools
```

In the MVP (`mvp` branch) the prototype's vendor message simulator, `/sim/vendor` (SIM1), is gone: vendors use VD1, and A6 plays a vendor's Zalo message. Every A page except A0 sends a signed-out user to A0.

## 2. Navigation

- **Bottom bar**: Home · Explore · **Order** (raised centre button with item count) · Tour · Saved. It is on every visitor screen except V6 and V7 and the first-launch V0 (see below): V1, V2, V3, V4, V5, V8, V9, V10, V11, V12, V0 when opened in edit mode, and the Not-found page. Current tab: V1, V2, V5, V8 and V10 mark their own tab; V3 and V4 mark Explore; V9 marks Tour; V11, V12, V0 in edit mode and Not found mark none. It is not on the vendor page or the back office (VD1, A0–A7).
- The pinned "Add to order" strip on V4 sits directly above the bar, clear of the raised Order button; every screen with the bar keeps its last content above the bar and that button.
- **Header** on V1: greeting, Safety Profile chip (opens V0 in edit mode), settings icon (V12).
- **Back arrow** on V3, V4, V6, V7, V9, V11, V12 and every A screen after A0.
- V6 and V7 are full-screen with no bottom bar: the vendor must see only the card. V0 on first launch has none either, because the visitor has to finish or skip it first.
- VD1 and the back office are reached from V12 → "Prototype tools" → "For vendors" and "For the association". The back-office pages link to each other through one sub-navigation: Quán (A1), Góp ý sửa (A2), Đặt tour (A3), Zalo (giả lập) (A6), Công cụ (A7), and Đăng xuất.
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
- Prototype tools: For vendors (VD1), For the association (A1), Clear this phone's data. In the MVP the demo clock and the data reset are in A7 and apply to every device.

### V13 Report wrong information — FR-18
- Bottom sheet: what is wrong (price / hours / ingredients / other), short text (max 280 characters), Send.
- Confirmation: "Thank you. The association checks reports before changing anything."

### VD1 Vendor page — FR-30 to FR-34, FR-50
- Signed out: stall number, 6-digit PIN, **Vào**; "Chưa có mã? Hỏi Hội." Five wrong PINs lock that stall's sign-in for 15 minutes.
- Signed in: "#5 Cơm chay Chị Mai" with **Thoát**; "Khách đang thấy:" with the line visitors see; today's thread (vendor messages and replies); quick-send keys 1 · 2 · 3 and a free-text field.
- Replaces the prototype's SIM1 message simulator (`/sim/vendor`).

### A0 Sign-in — FR-44
- User name, password, **Đăng nhập**. One shared account; five wrong passwords lock it for 15 minutes; a session lasts 12 hours.

### A1 Stalls overview — FR-40
- Table: number, stall, status now, last vendor message, data last confirmed (days ago). Sorted by oldest confirmation; rows older than 30 days are flagged "Cần kiểm tra".
- Links to A2 and A3 with pending counts.

### A2 Corrections — FR-41
- Pending first. Each item: stall, dish (if any), text, source (regular / visitor), time, and what visitors see now. Actions: **Sửa và duyệt** (opens A5 or A4 with the correction at the top; saving approves it) / **Từ chối**, with **Hoàn tác** after a rejection.

### A3 Tour requests — FR-42
- Pending first. Each item: date, slot, group size, contact, diet note. Actions: Xác nhận / Từ chối.

### A4 Stall editor — FR-35, FR-43
- Every stall field, a map to set the position by tapping (the latitude and longitude fields stay editable), "Đang hiển thị cho khách", "Cho phép ảnh chủ quán", "Xác nhận hôm nay", **Lưu**.
- For an existing stall: its dishes with "Sửa" and "Thêm món", and **Tạo mã PIN mới**, which shows the PIN and the vendor link once.

### A5 Dish editor — FR-43
- Every dish field: names, price range with its date and source, spice, ingredients, contains / may contain / removable, options, availability, confirmation dates, how to eat, listed. **Lưu**.

### A6 Zalo (simulated) — FR-34, FR-45
- "Chủ quán nhắn Hội": stall picker (a mock Zalo sender per stall), thread, keys 1 · 2 · 3 and a free-text field, and "Khách đang thấy:".
- "Zalo của Hội": the messages the service would send to the association's Zalo account, such as "Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex".

### A7 Demo tools
- The shared demo clock (Vietnam time) with **Đặt giờ** and **Dùng giờ thật**, and **Đặt lại dữ liệu mẫu** after a confirmation.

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

Every FR marked **P** in doc 01 appears on at least one screen above: FR-01–02 (V0), FR-03–04 (V1, V2), FR-05–06 (V1–V3), FR-07–10 (V4), FR-11 (V5), FR-12 (V6), FR-13 (V7), FR-14 (V4, V11), FR-15–18 (V3, V10, V13), FR-19 (V8, V9), FR-20–22 (V0, V12), FR-23 (V2, V3), FR-30–33 and FR-50 (VD1; SIM1 in the prototype), FR-35 (V3, A4), FR-40–42 (A1–A3). The MVP adds FR-34 (VD1, A6), FR-43 (A4, A5), FR-44 (A0) and FR-45 (A6).
