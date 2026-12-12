# StreetBite — Information Architecture and Screens

Version 0.6 · 2026-12-12: changes from the UI/UX review notes (V3 "Còn ít" banner and recipe line, V5 typed note, V6 typed note, V8 places per day and price, V11 "Ăn gì?", V12 address cards and demo location, VD1 key 4, tour questions, own edits, A3 asks the stalls, new A3b Tour editor, A6 SMS). Version 0.5 · 2026-12-10: checked against the code after the "Redesign v2" pass (V0 picks a dish each visit, V1 layout and starting filters, V3 menu +, V5 notes and tip, V6 card layout, V12 form of address, red tab bar and dark "View order" bar; settings button back in the V1 header and the phone frame on wide screens, 10 Dec). Version 0.4 · 2026-12-08: the screens follow the Figma design "StreetBite – Thiết kế mới" (V0 is two screens, V1 header and rows, V3 status card and busy hours, V4 tiles and dollar estimate, V5 notes and tip, V6 bar and question, V8 one configured tour, VD1 greeting, A1 overview; the sections below say what changed). Version 0.3 · 2026-11-24 (redesign: navigation, V1–V5, V12, the back-office frame, A1, A4, A5). Rules and exact copy referenced here are in `04-data-and-content-model.md`; visual rules in `05-design-system.md`.

## 1. Sitemap

```
StreetBite
├── Visitor app
│   ├── V0  Welcome                         /welcome
│   ├── V0b Safety Profile                  /welcome/profile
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
│   ├── V11 Guide                           (sheet over any visitor screen; /guide opens V1 with it open)
│   ├── V12 Settings                        /settings
│   └── V13 Report wrong information        (sheet over V3 or V4)
├── Vendor
│   ├── VD1 Vendor page (PIN sign-in)       /vendor   (/vendor?stall=5 fills in the stall)
│   └── VD2 Register a stall                /vendor/register
└── Association back office (signed in)
    ├── A0  Sign-in                         /admin/login
    ├── A1  Overview                        /admin
    ├── A1b Stalls                          /admin/stalls
    ├── A2  Corrections                     /admin/corrections
    ├── A3  Tour requests                   /admin/bookings
    ├── A3b Tour editor                     /admin/tour
    ├── A4  Stall editor                    /admin/stalls/:stallId, /admin/stalls/new
    ├── A5  Dish editor                     /admin/dishes/:dishId, /admin/dishes/new?stall=:stallId
    ├── A6  Zalo, SMS (simulated + real)    /admin/zalo
    ├── A7  Demo tools                      /admin/tools
    └── A8  Stall registrations             /admin/registrations
```

In the MVP the prototype's vendor message simulator, `/sim/vendor` (SIM1), is gone: vendors use VD1, and A6 plays a vendor's Zalo message or a basic phone's SMS. Every A page except A0 sends a signed-out user to A0.

## 2. Navigation

- **Bottom bar**: Home · Explore · Order · Tour · Saved, five tabs on a red bar (the current one in a cream pill; look in doc 05 §5); Order carries the number of items as a badge. It is on every visitor screen except V4, V6, V7 and the first-launch V0 (see below): V1, V2, V3, V5, V8, V9, V10, V12, V0 when opened in edit mode, and the Not-found page. Current tab: V1, V2, V5, V8 and V10 mark their own tab; V3 marks the list tab it was opened from (Explore by default); V9 marks Tour; V12, V0 in edit mode and Not found mark none.
- **Order bar**: while the order has at least one item, a dark bar with a red receipt icon, "View order · {n} dishes" and the total in amber floats above the bottom bar on V1, V2, V3 and V10 and opens V5. It is not on the vendor page or the back office (VD1, A0–A7).
- V4 is a detail page with no bottom bar: its own bar, pinned to the bottom of the screen, holds the quantity and "Add to order". V5 pins "Show card to the vendor" above the bottom bar; its total is in the summary card. Every screen keeps its last content clear of whatever is pinned at the bottom.
- **Header** on V1: the place (the area of the nearest stall, such as "Old Quarter, Hà Nội", or just "Hà Nội"), a greeting by the hour, the Safety Profile chip (opens V0b in edit mode) and a round settings button (→ V12).
- **Sheets** (V11, V13) open over the current screen and leave it as it was: Close, Escape or a tap outside puts them away, and focus returns to what opened them. V11 can be opened from V1 and V6; its open state is kept in one place and App draws it once, so it is the same sheet wherever it is opened, and it follows the app's normal mode even over the always-light V6. The old address `/guide` stays valid: it opens V1 with V11 open, and closing it leaves the visitor on `/`. Before the Safety Profile is done, `/guide` leads to V0 with no sheet.
- **Back arrow** on V3 and V4 (a round button on the photo), V6, V7, V9, V12 and the two editors A4 and A5.
- V6 and V7 are full-screen with no bottom bar: the vendor must see only the card. V0 on first launch has none either, because the visitor has to finish or skip it first.
- VD1 and the back office are reached from V12 → "Prototype tools" → "For vendors" and "For the association". The back-office pages share one frame: from 900px wide a fixed sidebar ("StreetBite · Hội ẩm thực phường", then Tổng quan (A1), Quán (A1b), Góp ý (A2), Tour (A3, A3b), Cài đặt (A7, with A6 and A8), and Đăng xuất at the bottom); below that width the same links as a row of tabs under the page title. Quán, Góp ý, Tour and Cài đặt show the number of items waiting.
- The visitor app is a column at most 480px wide, centred on a wide screen; the vendor page too. The back office uses the width. On a window at least 700px wide (except the back office, and unless the address has `?frame=off`) the app is shown inside a phone frame: a bezel and status bar around the same page in an iframe, with a phone-model picker and zoom (Fit, 100%, 75%, 50%), for laptops and projectors.
- First launch with no saved profile redirects `/` → `/welcome`. "Skip for now" stores an empty profile and does not redirect again; "Let’s eat" goes on to `/welcome/profile`.

## 3. Screen inventory

### V0 Welcome — FR-01
- The app's name, an EN / VI switch, a round photo of a dish with two tags (its name and "from {price}k"), and "Hà Nội · {n} family stalls". The dish is picked at random each time the screen opens, among dishes with a photo at least 640px wide that is not a logo; with none, no photo.
- "Eat street food like you live here." and one sentence on what the app does.
- Actions: **Let’s eat** (goes to V0b), Skip for now (stores an empty profile and opens V1).

### V0b Safety Profile — FR-01, FR-02, FR-20
- "One step · 30 seconds", "What do you not eat?" and one line saying every dish is labelled and the order card is written in Vietnamese. A back button (to V0 on first launch, out of the screen when editing).
- "I eat": Vegetarian, Vegan, Everything (no preset). Picking a preset ticks its substances below; pressing it again, or Everything, unticks them. A profile saved earlier with "No pork" still loads.
- "I avoid" chips: meat, pork, fish, shellfish, bone broth, fish sauce, egg, milk, and "+ Other".
- "Allergies" chips: peanuts, tree nuts, shellfish, egg, gluten, soy, milk, sesame, and "+ Other".
- "Your order card will say": the warning block and the diet line exactly as the card prints them, in Vietnamese.
- Small print (exact copy in doc 04 §7). Action: **Save and find food**, pinned to the bottom.

### V1 Home — FR-04, FR-05, FR-06, FR-22
Top to bottom:
- **Header**: the place, then a greeting by the hour ("Breakfast time. What’s cooking?", lunch, snack or dinner); on the right the Safety Profile chip (a leaf, then "Vegetarian · No peanuts" or "Set my diet") and a round settings button (→ V12).
- Search field → V2 with focus, with the filter bar under it.
- The stale-data line when the data is old or the phone is offline; the offline line ("{n} stalls · saved offline", or "{n} stalls loaded" before the offline copy is ready) while the offline copy is not ready or the phone is offline.
- **Kinds of food**: a row of round photos, one per kind (Noodle soup, Bánh mì, Rice, Snacks, Sweets, Rolls, Porridge); a tap turns that kind filter on or off (the same filter as in the sheet).
- **Hero card**: the first dish of "Good right now" that has a photo at least 640px wide, on a turmeric-yellow card with "Good right now · {meal}" (breakfast, lunch, afternoon snack or dinner, by the hour), the dish, its stall, its price and its fit label. Tapping it opens the dish. With no such dish there is no card.
- **Starting filters**: the first time Home opens in a session, "Open now" is turned on if any stall is open or usually open now, and "Fits my diet" if the Safety Profile is not empty. After that the visitor's choices are kept; "Clear all" also stops the defaults.
- **Filter bar** (the same on V1 and V2): a "Filters" button that says how many filters are on ("Filters · 2"; its accessible name "Filters, 2 on") and opens the filter sheet, then one chip per filter that is on, with a cross (a tap turns that filter off). Nothing else sits in the bar: every filter is chosen in the sheet. The filters are shared by V1 and V2 and are not kept across a reload.
- **Filter sheet** (a bottom sheet; each section a group with a heading):
  1. *Open*: "Open now" (stalls open or usually open now, dishes sold today).
  2. *My diet*: "Fits my diet" (hides dishes that are "Not for you"). With an empty profile, a line that says the Safety Profile is needed, with a link to V0.
  3. *Price of a dish*: one of Any · Under 30k · Under 50k · Under 100k (the dish's highest price).
  4. *Kind of food*: any of Noodles and soups · Bánh mì · Rice, sticky rice and porridge · Rolls and snacks · Drinks and desserts (the stall's `foodKind`, set in the back office; not its drawing). None chosen: every kind.
  5. *Distance*: one of Any · Within 500 m · Within 1 km. Choosing a distance asks for the location at that moment; if it is refused or unavailable, the choice goes back to Any and the sheet says "Could not get your location — showing every distance."
  6. *Order of the list*: Fair order (default) · Nearest. Only V2's list uses it. "Nearest" asks for the location the same way; if refused, back to Fair order with "Could not get your location — showing the fair order."
  - A footer that stays in view: "Clear all" and "Show {n} stalls" (n: the stalls the choices leave), which closes the sheet. Choices apply as they are made, so closing the sheet any other way keeps them.
  - A dish passes when it passes every filter that is on; a stall is shown when it passes the stall filters (kind, distance, open) and at least one of its dishes passes. There is no order by popularity, rating or price: only the fair order and nearest.
- "Open now · n", then "Not open now · n": stall rows, each group in the fair rotating order. The second group is hidden while "Open now" is on.
- A stall row: photo, name, kind, one short status line, and how far it is, once the visitor has shared a location (by choosing a distance or "Nearest"). No price and no street address: prices are on the stall page, and the price filter still works on them. (The rows of Explore and Saved also show the price range, the number and the place.)
- "More to try": the other "Good right now" dishes as square photo tiles with fit label, name, stall and price, in a row that scrolls sideways. (Headed "Good right now" when there is no hero.)
- Quiet rows at the end: "How to eat at a stall" (opens V11 over Home), "Walking food tour" → V8.
- Empty state when filters match nothing: "Nothing matches right now" plus a "Clear filters" button.
- Nothing ranks, stars or promotes a stall.

### V2 Explore — FR-03, FR-04, FR-06, FR-23
- Search field (accent-insensitive; matches dish names first, then the dish's stall name or kind, then descriptions and ingredients), then the filter bar of V1 (same filters, same sheet).
- Segmented control: List · Map.
- List: dishes as rows with their photo when a query is typed (they follow the filters); otherwise stalls in the two groups of V1. The order comes from the sheet's "Order of the list": with "Nearest" and a location, each group is ordered by distance. Every row shows how far the stall is once the location is known.
- Map: district map with one pin per stall that the filters leave; each pin carries the stall number and a status icon; tapping a pin shows a stall row. The map is our own vector map of Hà Nội (light, dark, or plain for sun mode, following Appearance and Sun mode); outside its area it uses OpenStreetMap tiles when online. Under the map, until the map is saved, a short card shows "Map of Hà Nội · 8 MB" with **Save the map for offline**: nothing is downloaded before the button is pressed, and offline the button waits for a connection.
- The location is asked for only when a distance or "Nearest" is chosen; if refused, that choice goes back to Any or Fair order and the sheet (or, once it is closed, the line under the filter bar) says why.
- Empty states: "No stalls match right now" with "Clear filters"; for a search, "No dishes found. Try another word or clear the filters."

### V3 Stall — FR-05, FR-15, FR-16, FR-17, FR-18, FR-23
- **Cover**: the stall's photo (the shop's logo or banner; else a dish photo; else the drawing) with its credit, and round buttons on it: Back, Save, Share.
- **Summary card** over the cover: name, "Stall #n · kind", one short status line, then up to three facts: the price range ("Price range: 30–40k", with "Cash ·" before it for a cash-only stall); the walk ("about 600 m · 8 min walk"), only once a walking route from the visitor's own place is known; how busy it is ("Busy now · quieter after 08:00" or "Quiet now · busy 11–13h"), only for a stall with busy hours recorded.
- **Not-open banner**, directly under the summary card, only when the stall is not open and not usually open: an amber `role="status"` box with an icon and two lines. "Few portions left" + "At {t} the stall said the rest is kept for its regulars. Please try another stall for now; groups especially." (hourglass icon; also shown when the stall is open, FR-37); "Sold out today" / "Closed today" + "The stall reported it at {t}."; "May be sold out" + "It is past the time this stall usually sells out."; "Not open yet" + "Usually opens about {opens}." (before the usual opening time); otherwise "Not open now" + "Usually closed at this hour." The menu and the add-to-order warnings are unchanged.
- Where: the address or landmark, with **Directions** (opens Maps, online only, in the same tab so Back returns to the app).
- Links to the three sections of the page: Menu · Good to know · Map.
- **Menu**: a row per dish with name, one line of description followed by the price, fit label and photo. The row opens the dish; a round **+** adds one to the order, through the same warnings as "Add to order" (for a dish that is *Not for you*, "Add this dish anyway?" first).
- **Good to know**: the usual-hours sentence ("Opens about 05:00, until sold out, usually before 11:30"), the busy-hours chart when there is data, cash only, extra charges, "Please ask before filming" / "No photos of the owner, please", the line "Stall details last confirmed {date} · may have changed" only when the stall's data was confirmed more than 180 days ago, and for a demo place (facts from published recipes) the line "Ingredients follow the usual recipe · not yet confirmed by this stall", always.
- **Map**: the map (the same vector map as V2; once saved on the phone it needs no connection), its result right under it (distance and minutes, the straight-line fallback or "Turn on location…"), then "Show walking route"; once a route or line is drawn the button reads "Update the route". When the browser already lets this site use the visitor's location (Permissions API says `granted`), the route is drawn by itself when the page opens, with one request (offline: the saved route, if it starts within 150 m of the visitor, else the straight line); for "ask", "denied" or no Permissions API the page asks for nothing and the button is the only way. The route is drawn with a named dot where it starts ("You are here") and reaches the stall's pin. A route always starts where the visitor is, however far: with location off, refused or unavailable no route or line is drawn, and the page says "Turn on location to see the walking route from where you are." With the demo location on (V12, the default), the route starts from Hoàn Kiếm Lake, is drawn by itself, the start is labelled "Demo start: Hoàn Kiếm Lake", and a line says where to change it.
- "Report wrong information" as a text link at the end.

### V4 Dish — FR-07 to FR-11, FR-14
- Photo across the screen with its credit and a Back button; the drawing when there is no photo.
- Vietnamese name, "Say it: …", the stall (a link), a **Listen** button that plays the name in Vietnamese (FR-25; a second tap stops it; offline it says "Needs a connection" unless the sound was played before or the phone has a Vietnamese voice), the English description.
- Price range, with "confirmed 12 Nov 2026" or the price's source and date.
- **Fit panel**, tinted by the label: the label with its reason ("Contains bone broth", "Not confirmed by the vendor yet", "Can be made without pâté — ask"), the confirmation badge ("Confirmed by vendor · verified by association", with no date; more than 180 days after confirmation, "Last confirmed {date} · may have changed, ask the vendor" in amber), or "Not confirmed yet" when the reason does not already say so; on a demo place, "From published recipes · not confirmed by this stall" with a book icon instead of the badge, and an allergic visitor always gets **Ask the vendor**, and **Ask the vendor** (→ V7) when the label is *Ask first*, or "Change what I avoid" (→ V0) when it is *Not for you*.
- **Four facts**: fish sauce (yes / no / in the dipping sauce / not confirmed), broth, spice level, contains. "May contain: …" follows as one line when there is something to say.
- Availability note for lunar-day dishes, including whether today qualifies.
- **Ingredients** (Vietnamese name with English gloss; no quantities) and **How to eat** (numbered steps), folded away at first.
- "Report wrong information" as a text link.
- **Pinned at the bottom** (no bottom bar on this page): the quantity (1–9) and **Add to order · {price for that quantity}**. After adding: "Added to your order", "In your order: n ×" and a link "View order". For a dish that is *Not for you* the bar says what it contains that the visitor avoids and its main action is "Find another dish"; a plain text button still lets the visitor add it, after the "Add this dish anyway?" warning.

### V5 Order — FR-11
- One stall per order. "Your order", then the stall's name (a link to V3) and "· pay cash at the stall"; three steps Pick · Show card · Pay cash, the first marked current; the not-open banner of V3 when the stall is not open.
- Lines: the dish with its round photo, its price, a quantity stepper (0–9; 0 removes the line), its fit label, "Not sold today" for a lunar-day dish on another day, and the option chips offered by that stall.
- "Add more from this stall" (→ the menu on V3).
- Adding a dish from another stall asks: "Start a new order at {stall}? Your current order will be cleared."
- **Clear order** (a text button, right-aligned), which asks "Clear your order?" first. V5 is where the visitor settles the order, so it has no Listen button and no phrases; both are on V6, the card they show.
- "Note for the cook": chips Less spicy · No herbs · Extra herbs · No spring onion · No MSG · Sauce on the side · Extra lime · Small portion · No ice · Less sugar · Take away (translated in advance, so they work offline; "No herbs" and "Extra herbs" clear each other); they are printed on the card (doc 04 §6). Below them a field for the visitor's own words (up to 120 characters, any language): **Translate to Vietnamese** (also on leaving the field, online) shows the Vietnamese the vendor will read; offline it is printed as typed under "not translated", with a line pointing to the ready-made chips above. A line says the text is sent to a translation service.
- Summary card: "{n} dishes" with the price range, and "Total, cash" as a range with an estimate in dollars at the configured rate.
- A yellow panel "No app at the stall": "Show your phone. The card is in big Vietnamese." (with "…with your allergies at the top." when there are allergies).
- Pinned above the bottom bar: **Show card to the vendor**, which opens V6 and counts one anonymous card view for the stall.
- Empty state: "Your order is empty" plus "Browse dishes" (→ V2).

### V6 Show-to-vendor card — FR-12
- Dark top bar (small, English): close, "Turn phone to vendor" and Flip.
- Vendor area (Vietnamese, large; doc 04 §6): the allergy panels first, then the greeting, the lines with their option notes, a ruled block with "Cháu ăn chay" (vegetarian or vegan), the diet line, the note line and the typed note, then the question "{Term} có làm được không ạ?". The form of address follows V12.
- **Nghe câu gọi món** (FR-25), under the lines: reads the short sentence "Cho em …" aloud, so the vendor can hear it; absent when the sentence is longer than 100 characters.
- Vendor answer buttons: **Có** (green) and **Hết món** (outlined), and, when the card asks for something (an allergy or diet line, a note for the cook), a third **Không làm được** across the width; before an answer the visitor reads "For you: their answer will show here in English." Tapping one shows the visitor an English explanation and the next step. After **Có**: "The vendor says: yes, we can make it", "Take a seat. You pay the vendor when you have eaten.", **Done · clear my order** (empties the order and returns to V1) and a button "How to eat at a stall" that opens V11 over the card (the order and the card are untouched). After **Hết món**: "The vendor says: sold out", a line that one gone dish can be taken off the order, **Order from this stall again** (→ V5, the order is kept) and "Find another dish" (→ V2, which clears the order; nothing is cleared before the visitor taps it). After **Không làm được**: "The vendor says: they cannot make it this way", a line that they have the dish but not as the card asks (with an allergy, do not eat it), **Change my order** (→ V5, the order is kept) and "Find another dish" (→ V2, which clears the order).
- The whole page is light in every mode, dark included.
- Visitor area (small, "For you · English"): the same order as a sentence.
- Flip 180° rotates only the vendor area.
- Below the visitor area, a **Useful phrases** button (FR-14a) opens a sheet over the card: the phrases of V11, large, with Listen buttons. It is outside the vendor area, so the vendor does not see it. Opening it online keeps the recordings on the phone.
- Disclaimer at the bottom.

### V7 Diet question card — FR-13
- Same layout as V6. Vendor area asks up to two questions, one after the other, each naming the substances: **Contains** ("does the dish contain …?", answers **Có** / **Không**) and **Can omit** ("can it be made without …?", answers **Được** / **Không được**). Under both, **Không chắc** (not sure) across the width: it ends in the "not safe" outcome with "The vendor is not sure. For an allergy or a diet, treat this as not safe." Doc 04 §6 says when each is asked; a substance asked about in the first question is not asked again in the second.
- Between two questions the screen shows only the progress line "Question 2 of 2"; the answer to the first question is cleared.
- After the last answer there is an outcome. English explanation and next step: safe → "Add to order"; not safe → "Find another dish". The two answer areas are then disabled (muted, still readable) until the visitor taps "Ask again".
- A dish that is *Not for you* (it contains something avoided that cannot be left out) is not askable: the screen shows "This dish contains {list}, which you avoid." with a link "Find another dish" → V2, and no questions.

### V8 Tour — FR-19
- What the tour is (the tour the association set in A3b): title, stops, start time and duration, the price, and why it starts then ("after the morning rush, so regulars keep their seats"). The hero's plates sit to the right of the text and never cover it.
- Form: date chips (the next dates the tour runs, each with weekday, day and month, "Sat / 5 / Dec", named "Sat 5 Dec" for a screen reader; a full date is marked "Full" and cannot be picked, a nearly full one says "{n} left"), group size stepper (its top is the smaller of the group limit and the places left; a line says why the size is limited and that coming alone is fine when the minimum is 1), contact name, phone or email, diet note. A price box shows the price per person or per group and the total with grouped digits and a dollar estimate ("Total 1,800k (about $69)"); the button reads "Send request · {total}". Offline the button still works: the request is kept on the phone ("Saved on this phone…"), shown first under "My requests" as "Waiting for a connection" with **Remove**, and sent by itself when the phone is back online; if the server then refuses it (date full, too many requests, invalid) the row says why.
- Errors appear next to the field (copy in doc 04 §6); if the date filled up meanwhile, the server's "full" answer is shown on the date.
- When the association has decided on one of this phone's requests, a notice appears once on any visitor screen ("Your walking tour on {date} is confirmed." / "The association cannot take your group on {date}."), with "See the request" (V9) and Close.
- Action: **Send request**. Below: "My requests" with status chips.

### V9 Tour request — FR-19
- Summary of the request (date, start time, group size, contact name, phone or email as entered, and the diet note when there is one) and a status: Pending / Confirmed / Declined, each with one sentence on what happens next.

### V10 Saved — FR-17
- Saved stalls as stall rows; remove with one tap; Share.
- Empty state: "No saved stalls yet."

### V11 Guide — FR-14
- A bottom sheet titled "How to eat at a stall" with a Close button, opened from V1 (the "How to eat at a stall" row) and from V6 (after **Có**).
- "At the stall" steps (ordered diagram; one step says a short "Ăn gì?" is the normal friendly question, not rudeness), then tips grouped as: Ordering · Eating · Paying · Being a good guest, then **Useful phrases** (FR-14a): groups When you order · Changing a dish · Diet and allergies · Prices and paying · Being friendly, each phrase in large Vietnamese with its English meaning (English interface only) and a Listen button. In the visitor's language; quoted Vietnamese phrases inside English text are marked as Vietnamese for screen readers.
- Long content scrolls inside the sheet; the title and Close stay in view.
- Close, Escape or a tap outside closes it; the screen below is unchanged and focus returns to the opener.

### V12 Settings — FR-20, FR-21, FR-22
- Language · Text size (Normal / Large / Larger) · Sun mode · Appearance (System / Light / Dark; while sun mode is on the app stays light and the page says so) · Edit Safety Profile.
- "Demo location" (on by default): "near me" and walking routes start from a point in the Old Quarter instead of the phone's real place, for demos away from Hà Nội.
- "Waiting to send" (only when something waits): each saved report or tour request with its state and **Remove**.
- Offline status and data date.
- Offline map: "Map of Hà Nội · 8 MB" and **Save the map for offline**. While saving: a progress bar, the megabytes done and **Cancel**. Once saved: "Map saved on this phone. The street map works without a connection." and **Remove the saved map**. After a failure: "The map did not finish saving. Check your connection and try again." and **Try again**. A browser that cannot keep files says so and tells the visitor to open the app in Chrome or Safari.
- Prototype tools: For vendors (VD1), For the association (A1), Clear this phone's data. In the MVP the demo clock and the data reset are in A7 and apply to every device.

### V13 Report wrong information — FR-18
- Bottom sheet: what is wrong (price / hours / ingredients / other), short text (max 280 characters), Send.
- Confirmation: "Thank you. The association checks reports before changing anything." Offline, or when the server cannot be reached, Send still works: "Saved on this phone. The report is sent by itself when you are back online." (at most 10 items wait on one phone).

### VD1 Vendor page — FR-30 to FR-34, FR-36, FR-37, FR-42
- Signed out: stall number, 6-digit PIN, **Vào**; "Chưa có mã? Hỏi Hội."; "Chưa có quán trên StreetBite? Đăng ký" (to VD2). Five wrong PINs lock that stall's sign-in for 15 minutes.
- Signed in: "#5 Cơm chay Chị Mai" with **Thoát**; "Khách đang thấy:" with the line visitors see; today's thread (vendor messages and replies; a message texted from Zalo or SMS shows "· qua Zalo" / "· qua SMS" after its time; once the association has connected a real channel, a line above the thread says "Nhắn từ Zalo của Hội hoặc tổng đài SMS của Hội cũng được. Lần đầu, nhắn **MA 5 <mã PIN>** để gắn số của bạn với quán."); quick-send keys 1 Mở bán · 2 Hết hàng · 3 Nghỉ hôm nay · 4 Còn ít (each with its own colour, icon and word).
- A question from the association about a tour group ("Đoàn 4 khách, ngày 26/11 … tiếp được mà vẫn đủ phần cho khách quen không ạ?") with large **Có** / **Không** buttons and "Không chắc thì bấm Không"; the reply shows after a tap. "Tin từ Hội": the last three messages the association sent this stall (decisions on groups, the registration).
- **Sửa giá, giờ bán, món** opens: "Giá món" (one box per dish, `50` or `50-65` nghìn, **Lưu**: live at once), "Giờ bán" (opening and usual end, **Lưu giờ bán**: live at once), "Thành phần, món chay, dị ứng" (dish picker, text, **Gửi Hội duyệt**, and the list "Đang chờ Hội duyệt"), then the message thread and the free-text field. Between "Giờ bán" and the change form, "Khách đang thấy món có gì": per dish its ingredients and what it contains, may contain and can leave out, "Quán đã xác nhận ngày …" or "Quán chưa xác nhận", and **Đúng** (**Vẫn đúng** once confirmed) / **Sai, báo Hội** (picks the dish in the change form and puts the cursor there). The card that opens all this says how many dishes are not confirmed yet.
- Replaces the prototype's SIM1 message simulator (`/sim/vendor`).

### VD2 Register a stall — FR-35
- Public, Vietnamese, the same look as VD1. Fields: tên quán, tên chủ quán, số điện thoại, địa chỉ hoặc chỗ dễ tìm, loại món (the same kinds as the stall editor), giờ bán thường ngày (free text); checkboxes "Đồng ý cho StreetBite hiển thị quán" (required) and "Cho phép chụp ảnh chủ quán". **Gửi đăng ký**.
- Each error is shown under its field and linked to it. Success (`role="status"`): "Hội sẽ gọi lại trong vài ngày để xác nhận…" and a link back to VD1. At most 5 registrations an hour from one address.

### A0 Sign-in — FR-44
- User name, password, **Đăng nhập**. Several staff accounts (`hoi`, `lan`, `minh`, `thu`; roles in A7); five wrong passwords lock that account only, for 15 minutes; a session lasts 12 hours. After sign-in the frame shows "Đang đăng nhập: {name}", and the name is recorded as `resolved_by` on corrections, tour requests and registrations.

### A1 Stalls overview — FR-40
- Four summary tiles: stalls shown to visitors · open now · stalls whose data needs checking (confirmed more than 30 days ago) · items waiting (pending corrections plus pending tour requests).
- The stalls, oldest confirmation first. From 900px wide a table: number, stall with its photo, what visitors see now, the last vendor message of today, data last confirmed (days ago, with "Cần kiểm tra" when older than 30 days), Sửa. Below that width the same stalls as cards; a tap opens the editor.
- "Thêm quán" in the page header.

### A2 Corrections — FR-41
- Pending first. Each item: stall, dish (if any), text, source (Chủ quán / Du khách; Khách quen only on old items), time, and what visitors see now. Actions: **Sửa và duyệt** (opens A5 or A4 with the correction at the top; saving approves it) / **Từ chối**, with **Hoàn tác** after a rejection.

### A3 Tour requests — FR-42
- The places held per date (pending and confirmed people against the tour's places per day), and a link **Sửa tour** (A3b).
- Pending first. Each item: date, slot, group size, contact, diet note. **Hỏi các quán** sends each stop of the tour a question (to its Zalo and VD1); the item then shows each stop's answer (Tiếp được / Không tiếp được / Chờ trả lời). Actions: Xác nhận / Từ chối; the decision is sent to the stops and to the requester (SMS or e-mail; sent for real once the channels are connected, e-mail only recorded).

### A3b Tour editor — FR-46
- Title (Vietnamese, English), guide, start time, hours, smallest and largest group ("1 = khách đi một mình cũng đặt được"), places per day, price and "Mỗi người" / "Cả nhóm", weekdays, days ahead, and the stops (pick a stall, a note in both languages, move up or down, remove). **Lưu** checks everything and visitors see the new tour at once.

### A4 Stall editor — FR-35, FR-43
- Every stall field, the photo group ("Ảnh": the address of the picture, its source, the page it came from, the date, and whether it is a logo; a preview; emptying the address removes the photo; above them "Tải ảnh lên": pick or take a picture, or drop one, and it is shrunk, sent and the address, source ("Hội tải lên") and date are filled in, with a preview and the line "Bấm Lưu ở cuối trang để giữ ảnh này"; typing an address still works), a map to set the position by tapping (the latitude and longitude fields stay editable), "Đang hiển thị cho khách", "Cho phép ảnh chủ quán", "Xác nhận hôm nay", **Lưu**.
- For an existing stall: its dishes with "Sửa" and "Thêm món", and **Tạo mã PIN mới**, which shows the PIN and the vendor link once.

### A5 Dish editor — FR-43
- Every dish field: names, the photo group as in A4 (without the logo box), price range with its date and source, spice, ingredients, contains / may contain / removable, options, availability, confirmation dates, how to eat, listed. **Lưu**.

### A6 Zalo, SMS (simulated, and the real channels) — FR-30, FR-34, FR-45
- "Chủ quán nhắn Hội": "Chủ quán nhắn bằng" Zalo (điện thoại thông minh) · SMS (điện thoại cơ bản), a stall picker (a mock sender per stall), the thread of that channel, keys 1 · 2 · 3 · 4 and a free-text field, and "Khách đang thấy:". With SMS a line says the real service would use an SMS short number and that replies go without diacritics.
- "Tin gửi khách và người đăng ký": the texts and e-mails the service would send to visitors (tour decisions) and to registering vendors (approved or rejected).
- "Tin thật qua Zalo OA và SMS": each reply the service sent through the real channels, newest first: "Zalo <id>" or "SMS +84…", the stall when the sender is linked, "Chủ quán: …" (what the vendor wrote) and "Trả lời: …". Empty until the channels are connected: "Chưa có tin thật nào. Khi Hội cấu hình Zalo OA và cổng SMS, chủ quán nhắn thật sẽ hiện ở đây."
- "Zalo của Hội": the messages the service sends to the association's Zalo account, such as "Yêu cầu tour mới: 26/11, 08:30, 4 người — Alex" (sent for real once the OA and the association's Zalo id are set).

### A7 Demo tools
- The shared demo clock (Vietnam time) with **Đặt giờ** and **Dùng giờ thật**, and **Đặt lại dữ liệu mẫu** after a confirmation (it also clears registrations).
- **Đặt lại dữ liệu mẫu** is for a manager only; staff see it disabled with "Chỉ tài khoản quản lý đặt lại được."
- "Mật khẩu của tôi": current password, new password (at least 10 characters, not containing the user name; checked as it is typed) and the new password again, **Đổi mật khẩu**; the account's other sessions end.
- "Tài khoản": each account with its role (Quản lý / Nhân viên), the last sign-in and whether it is locked. A manager also has, on every account but their own, **Đặt mật khẩu mới** (a one-time password shown once, the account signed out everywhere), **Mở khoá** when locked, **Đổi thành quản lý / nhân viên** and **Xoá** (after a confirmation); and "Thêm tài khoản" (user name, role, **Thêm và tạo mật khẩu**). There is always at least one manager. Staff read "Quên mật khẩu? Nhờ một tài khoản quản lý đặt mật khẩu mới."
- A link to A9.

### A9 Change log ("Nhật ký thay đổi") — FR-44
- The latest 200 back-office changes, newest first, grouped by day: time, who, what (Sửa món, Xử lý góp ý, Quyết định yêu cầu tour, Tạo mã PIN mới, Đặt lại mật khẩu, …), on what, and a short detail. A "Người làm" filter when more than one person appears. Passwords and PINs are never recorded.

### A8 Stall registrations — FR-35
- Menu entry "Đăng ký quán (n)" with the number pending. Pending first (oldest first), then decided (newest first). Each item: stall, owner, phone, address, kind of food, hours, photo permission, time.
- **Duyệt** creates a stall with the next free number, `listed: false` (the position on the map is a stand-in until the association sets it), the details copied, and opens A4. **Từ chối** asks for an optional reason. A decided item shows who decided and when. A new registration also posts a message to "Zalo của Hội" (A6); approving or rejecting it texts the vendor (FR-47; sent once the SMS gateway is connected).

## 4. Storyboard (S1 → S3, Sarah)

| Frame | Where | What she sees | What she does |
|---|---|---|---|
| 1 | Dorm, 10:40 | V1: "Vegetarian" chip; "Fits my diet" and "Open now" already on | Scrolls the open stalls |
| 2 | Dorm | Dish cards: Cơm chay — *Fits you*; Bánh mì chay — *Ask first* | Taps Cơm chay |
| 3 | Dorm | V4: no bone broth, no fish sauce, 30–40k, confirmed by vendor | Taps the stall name |
| 4 | Dorm | V3: "Open · updated 10:35", busy 11:30–12:30, landmark "next to the pagoda gate" | Walks over |
| 5 | Stall | Locals sitting; no queue | Opens V5, sets 1 × Cơm chay, taps "Show to vendor" |
| 6 | Stall | V6 in large Vietnamese with "Em không ăn: thịt, cá, nước xương, nước mắm" | Turns the phone to Chị Mai |
| 7 | Stall | Chị Mai taps **Có** | Sits down, pays the posted price |

## 5. Screen ↔ requirement coverage

Every FR marked **P** in doc 01 appears on at least one screen above: FR-01–02 (V0), FR-03–04 (V1, V2), FR-05–06 (V1–V3), FR-07–10 (V4), FR-11 (V5), FR-12 (V6), FR-13 (V7), FR-14 (V4, V11), FR-15–18 (V3, V10, V13), FR-19 (V8, V9), FR-20–22 (V0, V12), FR-23 (V2, V3), FR-30–33 (VD1, A6; SIM1 in the prototype), FR-36–37 (VD1, V3, V5), FR-35 (V3, A4), FR-40–42 (A1–A3, VD1), FR-46 (A3b), FR-47 (A6, A8), FR-50 (V8, A3, VD1). The MVP adds FR-34 (VD1, A6), FR-43 (A4, A5), FR-44 (A0) and FR-45 (A6).
