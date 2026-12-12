# StreetBite — Data and Content Model

Version 0.2 · 2026-11-22, updated 2026-12-10 (§6 form of address, notes and question on the card; §9 settings). This document fixes the data shapes, the business rules and the exact wording that carry meaning. All stalls, people and prices in the seed data are fictional.

## 1. Entities

```ts
type Lang = 'en' | 'vi';
type Bilingual = { en: string; vi: string };

type Substance =
  | 'meat' | 'pork' | 'fish' | 'shellfish' | 'bone_broth' | 'fish_sauce'
  | 'egg' | 'dairy' | 'peanut' | 'tree_nut' | 'gluten' | 'soy' | 'sesame';

type OwnerTerm = 'cô' | 'chú' | 'bác' | 'bà' | 'anh' | 'chị';
type StallStatus = 'open' | 'few_left' | 'sold_out' | 'closed'; // few_left: still selling, the rest kept for regulars

interface Stall {
  id: string;                 // 's01'
  number: number;             // 1 — the number painted on the association's sign
  name: string;               // 'Phở Cô Hồng' — as on the stall sign, never translated
  ownerTerm: OwnerTerm;       // how a customer addresses the owner
  kind: Bilingual;            // 'Beef noodle soup' / 'Phở bò'
  art: 'bowl' | 'baguette' | 'glass' | 'plate'; // which flat illustration its dishes get
  foodKind?: 'noodles' | 'banh_mi' | 'rice' | 'snacks' | 'drinks_sweets' | 'rolls' | 'porridge'; // what it mostly sells, for the "Kind of food" filter; a stall saved without one is given the nearest kind to its drawing
  landmark: Bilingual;
  pos: { x: number; y: number };      // 0–100, position on the district map
  geo: { lat: number; lng: number };
  pattern: { opens: string; usuallyEndsBy: string; untilSoldOut: boolean }; // 'HH:mm'
  busyHours: number[];        // hours of the day, e.g. [6, 7] means 06:00–08:00
  busyProfile?: Partial<Record<number, 1 | 2 | 3>>; // usual busy level per hour (1 quiet, 2 getting busy, 3 busiest); the chart is drawn from `busyHours` when absent
  area?: 'old_quarter' | 'bach_khoa' | 'other'; // for the line under the Home greeting
  foundedYear?: number;       // only where a source states it
  ownerName?: string;         // set in the back office only; never part of the demo data
  cashOnly: boolean;
  extras: Bilingual[];        // known extra charges
  allowOwnerPhotos: boolean;
  listed: boolean;            // vendor opted in
  dataConfirmedOn: string;    // 'YYYY-MM-DD'
}

interface Ingredient { vi: string; en: string }
interface OrderOption { id: string; vi: string; en: string }

interface Dish {
  id: string;                 // 'pho-bo'
  stallId: string;
  nameVi: string;
  sayIt: string;              // 'fuh baw'
  desc: Bilingual;
  price: { min: number; max: number; confirmedOn: string };   // thousands of đồng
  spice: 0 | 1 | 2 | 3;
  ingredients: Ingredient[];  // never quantities
  contains: Substance[];
  mayContain: Substance[];
  removable: Substance[];     // subset of `contains` the stall will leave out on request
  options: OrderOption[];
  availability: 'daily' | 'lunar_1_15' | 'on_request';
  vendorConfirmedOn?: string;
  associationVerifiedOn?: string;
  stallConfirmedOn?: string;      // the owner confirmed these facts on /vendor; dropped when the association changes ingredients, may contain, removable or availability
  howToEat: Bilingual[];
  facts?: { fishSauce?: Bilingual; broth?: Bilingual; spiceNote?: Bilingual }; // the Dish page tiles; each falls back on the fields above
}

interface Profile {
  preset?: 'vegetarian' | 'vegan' | 'no_pork';
  avoid: Substance[];
  allergies: Substance[];
}

interface StatusUpdate { stallId: string; status: StallStatus; at: string /* ISO */; source: 'vendor' | 'association' }
interface OrderLine { dishId: string; qty: number; optionIds: string[] }
interface Correction { id: string; stallId: string; dishId?: string; text: string; category?: 'price' | 'hours' | 'ingredients' | 'other'; source: 'vendor' | 'visitor' | 'regular' /* old rows only */; status: 'pending' | 'approved' | 'rejected'; createdAt: string }
interface BookingRequest { id: string; date: string; slot: string /* the tour's start time */; groupSize: number; contactName: string; contact: string; dietNote: string; status: 'pending' | 'confirmed' | 'declined'; createdAt: string }
```

**Photos (redesign, 24 Nov 2026).** A stall and a dish may each carry an optional `photo`:

```ts
interface Photo {
  src: string;        // the large image: a path under /photos/ or an https address
  thumb?: string;     // the small image for lists; src is used when absent
  width?: number;     // width of the large image in px; the Home hero only uses photos of 640 or more
  kind?: 'photo' | 'logo';  // a logo is shown whole on a plain ground, never cropped
  source: string;     // "beFood", "shop website", …
  sourceUrl?: string; // the page it was taken from (https)
  fetchedOn: string;  // 'YYYY-MM-DD'
}
```

- A stall's photo is the shop's logo or banner. A stall without one is shown with the photo of its first listed dish that has one, and failing that with the drawing named by `art`.
- A dish's photo is a photo of that dish at that shop, never of a similar dish from elsewhere.
- An address is accepted when it starts with `/photos/` (and has no `..`) or with `https://`, up to 500 characters; `source` is required, up to 80 characters; `width` is a whole number from 1 to 10 000. Anything else is refused with a message on that field, and the stall or dish is not saved.
- The app's own photo files are `/photos/{id}-thumb.webp` (about 240px) and `/photos/{id}-large.webp` (at most 800px, at most 80 KB). Thumbnails are kept on the phone with the app; a large photo is fetched when its page is opened and then kept.
- Uploaded photos (back office): an address `/api/photos/{id}` (32 hex characters) is also accepted. They live in the D1 table `uploads (id, kind 'thumb'|'large', mime, bytes BLOB, width, height, created_at, created_by)`, one row per image: `POST /api/admin/photos?kind=&width=&height=` (admin session, same-origin, the raw image as body; JPEG, PNG or WebP checked by its bytes; at most 60 KB for a thumb and 400 KB for a large image) and a public `GET /api/photos/{id}` with `Cache-Control: public, max-age=31536000, immutable`. The browser sends a thumb of at most 240px and a large image of at most 800px (WebP, else JPEG). The snapshot holds only the addresses. "Đặt lại dữ liệu mẫu" keeps `uploads`, so a photo stays available; only the stall and dish documents are reseeded. Unused uploads are not cleaned up. The storage sits behind `PhotoStore` (`app/server/photoStore.ts`) so R2 can replace D1.
- Where the demo photos come from: `docs/demo-data/README.md`, "Photos".

**Server tables added for staff accounts and registration (migration `0003_registrations.sql`).**

- `admins` gains `last_sign_in` (ISO time of the latest sign-in, null if never). Each account has its own `failed_attempts` and `locked_until`, so a lock-out affects one user name only.
- `bookings` gains `resolved_by` (the user name that confirmed or declined; null while pending).
- Migration `0006_roles_audit.sql`: `admins` gains `role` (`manager` or `staff`, default `staff`; `hoi` becomes `manager`). `audit_log(id, at, username, action, target, detail)`: one row per back-office change, written in the same batch as the change; `action` is one of `AUDIT_LABEL` in `app/src/domain/accounts.ts`; `at` is real time. "Đặt lại dữ liệu mẫu" keeps it, like the accounts.
- `registrations(id, stall_name, owner_name, phone, address, food_kind, hours, allow_owner_photos, status, reject_reason, stall_id, created_at, resolved_at, resolved_by)`: `status` is `pending`, `approved` or `rejected`; `food_kind` is one of the five stall kinds; `stall_id` is set when approval created the stall. Phone numbers live only here, never in a stall document. "Đặt lại dữ liệu mẫu" deletes the rows.

Data invariants: every `dish.stallId` exists; `price.min ≤ price.max`; `removable ⊆ contains`; `pork ∈ contains ⇒ meat ∈ contains`; `contains ∩ mayContain = ∅`; option ids are unique within a dish.

## 2. Substances

| Key | English | Vietnamese (as printed on cards) | Offered under |
|---|---|---|---|
| meat | meat | thịt | I avoid |
| pork | pork | thịt lợn | I avoid |
| fish | fish | cá | I avoid |
| shellfish | shellfish | tôm, cua, ốc, sò | I avoid, Allergies |
| bone_broth | bone broth | nước xương | I avoid |
| fish_sauce | fish sauce | nước mắm | I avoid |
| egg | egg | trứng | I avoid, Allergies |
| dairy | milk | sữa | I avoid, Allergies |
| peanut | peanuts | lạc (đậu phộng) | Allergies |
| tree_nut | tree nuts | các loại hạt cây (hạt điều, óc chó, hạnh nhân) | Allergies |
| gluten | gluten | bột mì | Allergies |
| soy | soy | đậu nành | Allergies |
| sesame | sesame | vừng (mè) | Allergies |

Notes on the Vietnamese names. They are printed on cards for vendors, so each must be a word a vendor uses. "Bột mì" (wheat flour) is the word vendors know for gluten, but it is narrower: gluten is also in soy sauce and in wheat-gluten products such as mì căn. "Lạc" is the usual word in the north; "đậu phộng" is added for vendors from the south. "Tôm, cua, ốc, sò" names the whole shellfish group, molluscs included.

Presets (set `avoid`; the user may then untick any item):

| Preset | Avoids |
|---|---|
| vegetarian | meat, pork, fish, shellfish, bone_broth, fish_sauce |
| vegan | vegetarian + egg, dairy |
| no_pork | pork |

## 3. Status rules

All clock and calendar arithmetic uses `Asia/Ho_Chi_Minh`. "Today" is the Vietnamese calendar day.

Given a stall, its latest `StatusUpdate` (if any) and `now`:

| Condition (first match wins) | State | Confirmed |
|---|---|---|
| Latest update is from today and is `sold_out` | `sold_out` | yes |
| Latest update is from today and is `closed` | `closed` | yes |
| Latest update is from today and is `open` or `few_left`, and `now ≥ usuallyEndsBy` | `may_be_sold_out` | yes |
| Latest update is from today and is `few_left` | `few_left` | yes |
| Latest update is from today and is `open` | `open` | yes |
| No update today and `opens ≤ now < usuallyEndsBy` | `usually_open` | no |
| Otherwise | `usually_closed` | no |

"Open now" filter keeps `open` and `usually_open` only.

**Short status line** (redesign): the one line shown for a stall in lists, on Home, on Explore, on the Order page and in the Stall summary. `{t}` is the time of the update, `{opens}` and `{endsBy}` the stall's usual hours.

| State | English | Vietnamese |
|---|---|---|
| open | Open · updated {t} | Đang mở · cập nhật {t} |
| few_left | Few left · kept for regulars | Còn ít · để cho khách quen |
| sold_out | Sold out · {t} | Hết hàng · {t} |
| closed | Closed today | Hôm nay nghỉ |
| may_be_sold_out | May be sold out | Có thể đã hết |
| usually_open | Usually open until {endsBy} | Thường mở đến {endsBy} |
| usually_open, a stall that sells until sold out | Usually open · until sold out | Thường mở · bán đến khi hết |
| usually_closed, before {opens} | Usually opens about {opens} | Thường mở khoảng {opens} |
| usually_closed, otherwise | Usually closed now | Thường nghỉ giờ này |

"Usually" is what tells the visitor that the stall has not confirmed today. No line promises a time: "Usually open until 21:00" is allowed, "Open until 21:00" is not. A confirmed "Open" and an unconfirmed "Usually open" also differ by the shape of their icon (filled dot, empty circle), not by colour alone.

`few_left` also shows a banner on the stall page and a warning before a dish is added (the last portions are kept for regulars; come back another day or pick another stall), and counts as selling on the association's dashboard.

**Groups.** Home and Explore show stalls in two groups: "Open now" (`open` and `usually_open`) and "Not open now" (every other state). Inside each group the stalls keep the fair rotating order, or the order by distance when the visitor chose "Nearest".

**Long status line.** The back office, the vendor page, the Zalo stand-in and the map pins' names keep the longer wording below (`{t}` = time of the update, `HH:mm`):

| State | English | Vietnamese |
|---|---|---|
| open | Open · updated {t} | Đang mở · cập nhật {t} |
| few_left | Few left, kept for regulars · updated {t} | Còn ít, để cho khách quen · cập nhật {t} |
| sold_out | Sold out · updated {t} | Hết hàng · cập nhật {t} |
| closed | Closed today · updated {t} | Hôm nay nghỉ · cập nhật {t} |
| may_be_sold_out | May be sold out · opened {t} | Có thể đã hết · mở lúc {t} |
| usually_open | Usually open now · not confirmed today | Thường mở giờ này · hôm nay chưa xác nhận |
| usually_closed | Usually closed now | Thường nghỉ giờ này |

Usual-pattern sentence: if `untilSoldOut`, "Opens about {opens}, until sold out, usually before {usuallyEndsBy}" / "Mở khoảng {opens}, bán đến khi hết, thường trước {usuallyEndsBy}"; otherwise "Usually {opens}–{usuallyEndsBy}" / "Thường {opens}–{usuallyEndsBy}".

## 4. Vendor messages

Normalise the message before matching: trim, lower-case, remove Vietnamese diacritics (including `đ → d`), drop leading/trailing punctuation, collapse inner spaces.

| Normalised text | Meaning |
|---|---|
| `1`, `mot`, `mo`, `mo hang`, `mo cua`, `mo lai`, `ban`, `dang ban`, `van ban`, `open` | status `open` |
| `4`, `bon`, `con it`, `sap het`, `gan het`, `few left` | status `few_left` |
| `2`, `hai`, `het`, `het hang`, `het mon`, `da het`, `da het hang`, `sold out` | status `sold_out` |
| `3`, `ba`, `nghi`, `nghi ban`, `khong ban`, `dong`, `dong cua`, `closed` | status `closed` |
| one of the above with `nhan`, `so`, `quan` or `hom nay` in front, or `roi`, `hom nay`, `a`, `nhe`, `nha` at the end (repeated as needed) | the same status: `nhan so 1`, `het roi a`, `hom nay nghi` |
| starts with `sua` followed by a space or `:` | correction; the text is everything after the keyword, with its original diacritics. If nothing is left after the keyword (`sua`, `sua:`, `Sửa: `), nothing is queued and the vendor gets the reply `Chưa có điều cần sửa. Viết ngay sau chữ Sửa, trong cùng một tin. Ví dụ: Sửa: phở bò giá 50 nghìn.` |
| `co`, `duoc`, `ok`, `tiep duoc`, `yes` / `khong`, `ko`, `khong duoc`, `no` | answer to the stall's oldest open question about a tour group (yes / no). With no open question: the reply `Hội chưa hỏi gì…` and nothing changes |
| anything else, or empty | unknown |

Replies (`{t}` = `HH:mm`):

| Case | Reply |
|---|---|
| open | `Đã ghi: MỞ HÀNG lúc {t}. Hết hàng nhắn 2, nghỉ nhắn 3.` |
| sold_out | `Đã ghi: HẾT HÀNG lúc {t}. Nhắn nhầm? Nhắn 1 để mở lại.` |
| closed | `Đã ghi: NGHỈ lúc {t}. Nhắn nhầm? Nhắn 1 để mở lại.` |
| few_left | `Đã ghi: CÒN ÍT lúc {t}. Khách lạ được báo phần còn lại để cho khách quen. Hết hẳn nhắn 2.` |
| correction | `Cảm ơn. Hội sẽ kiểm tra trước khi sửa.` |
| unknown | `Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.` |

A correction (`Sửa: …`) is stored with source `vendor` (older rows say `regular`), tied to the dish whose name it contains (the longest whole name, else the one dish sharing most words; none when unclear) and given a category (diet words first, then price, then hours; dish names are removed first so "cà phê trứng" is not an egg question). An SMS reply (FR-30, simulated or through the real gateway) is the same text without diacritics.

**Vendor's own edits (FR-36).** On `/vendor` a vendor sets a dish's price as `50` or `50-65` (thousand đồng, 1–2000, low ≤ high; `confirmedOn` becomes today and `source` "Chủ quán tự sửa") and the usual hours (`HH:MM`, opening before the usual end). Both go live at once and are logged as approved vendor corrections (`resolved_by` = `chủ quán`). Ingredient, diet and any other change is a pending vendor correction, tied to the dish the vendor picked or named.

## 5. Diet rules

`avoided = profile.avoid ∪ profile.allergies`. For a dish (first match wins):

| # | Condition | Fit | Reason shown |
|---|---|---|---|
| 1 | `avoided ∩ contains` has an item not in `removable` | `not_for_you` | "Contains {items}" |
| 2 | `avoided ∩ contains` is non-empty (all removable) | `ask_first` | "Can be made without {items} — ask" |
| 3 | `avoided ∩ mayContain` is non-empty | `ask_first` | "May contain {items}" |
| 4 | `vendorConfirmedOn` or `associationVerifiedOn` is missing | `ask_first` | "Not confirmed by the vendor yet" |
| 5 | otherwise | `fits` | — |

When the profile is empty the interface shows no fit label at all. Labels: **Fits you** / Hợp với bạn (green, tick icon) · **Ask first** / Hỏi trước (amber, question icon) · **Not for you** / Không hợp với bạn (red, cross icon).

Lunar days: a dish with `availability: 'lunar_1_15'` is sold only when the lunar day of month is 1 or 15. Note text: "Only on the 1st and 15th of the lunar month — today is / is not one of them" / "Chỉ bán mùng 1 và rằm — hôm nay có / không bán". `on_request` shows "Made on request — ask the vendor" / "Làm theo yêu cầu — hỏi chủ quán".

## 6. Order card and diet question

Form of address (`addressTerms` in `app/src/domain/orderCard.ts`). By default (Settings → "How your order card addresses the vendor" = **Match the stall**, `auto`) `{term}` is the stall's `ownerTerm` and `{self}` follows from it: `cô`, `chú`, `bác`, `bà` → `cháu`; `anh`, `chị` → `em`. The visitor can instead fix one pair for every stall: `cô/chú · cháu`, `anh/chị · em`, or the neutral `{ownerTerm} · tôi` (the stall's term, the visitor says `tôi`; the older `bạn · mình` choice is read as this one). Settings explain each choice in English. The V0b preview, which has no stall yet, uses `cháu` unless a fixed pair is chosen. Below, `{Term}`/`{Self}` are capitalised, `{term}`/`{self}` lower-case, `{SELF}` upper-case.

| Part | Text |
|---|---|
| Greeting | `{Term} ơi, cho {self}:` |
| Line | `{qty} × {nameVi}` |
| Line note (if options ticked) | `({option vi, joined with ", "})` |
| Allergy block, one per allergy | Title `{SELF} BỊ DỊ ỨNG {SUBSTANCE VI IN UPPER CASE}` · Body `Xin đừng cho {substance vi} vào món của {self}. Một chút cũng nguy hiểm.` |
| Diet heading (vegetarian or vegan preset, with a diet line) | `{Self} ăn chay` / `{Self} ăn thuần chay` |
| Diet line (if `avoid` is non-empty) | `{Self} không ăn: {substance vi, joined with ", "}.` |
| Note line (if order notes are ticked on V5) | `{notes vi, joined with ", ", first letter capitalised} ạ.` — notes `ít cay`, `không rau thơm`, `không hành`, `không mì chính`, `nước chấm để riêng`, `mang đi` |
| Typed note (V5, up to 120 characters) | `Ghi chú: {Vietnamese translation}`, or `Khách ghi (chưa dịch): {text as typed}` when it could not be translated (offline) |
| Question | `{Term} có làm được không ạ?` |
| Thanks | `{Self} cảm ơn {term} ạ`; with `tôi`: `Cảm ơn {term} ạ` |
| Vendor buttons | `Có` · `Hết món` · `Không làm được` (only when the card asks for something: an allergy or diet line, order notes or a typed note) |
| English mirror | `Excuse me, I'd like {qty nameVi (options en), …}. {Note: {notes en}. }{Your note: {typed text}. }{I'm allergic to {en list}. }{I don't eat {en list}. }Thank you.` |

Diet questions (V7) — up to two, asked one after the other on the same screen. `{list}` is the Vietnamese substance names joined with ", " and a conjunction before the last (English: ", " and the English conjunction). The Contains question uses "hoặc" / "or" (does it have any of these?); the Can omit question uses "và" / "and" (a "yes" must promise to leave out all of them): `không cho thịt lợn và nước mắm` / `without pork and fish sauce`.

1. **Contains** — asked when `avoided ∩ mayContain` is non-empty, or when the dish is unconfirmed (the list is then all of `avoided`). `{Term} ơi, món {nameVi} có {list} không ạ?` · English `Does {nameVi} contain {en list}?` · vendor buttons `Có` · `Không` · `Không chắc`. `Không` goes on to the next question, or to the "safe" outcome if there is none; `Có` ends in the "not safe" outcome.
2. **Can omit** — asked when `avoided ∩ removable` is non-empty, for the substances that the Contains question did not already name (an unconfirmed dish asks about all of `avoided` in the first question, so it has no second one). `{Term} ơi, món {nameVi} không cho {list} được không ạ?` · English `Can {nameVi} be made without {en list}?` · vendor buttons `Được` · `Không được` · `Không chắc`. `Được` ends in the "safe" outcome; `Không được` in the "not safe" outcome.

A dish whose fit is `not_for_you` (rule 1 of §5) is never asked about: V7 says "This dish contains {list}, which you avoid." / "Món này có thứ bạn kiêng: {list}." and offers "Find another dish". A confirmed dish with no hit in `mayContain` or `removable` has nothing to ask. Answer feedback (English): `The vendor says: yes, it does` / `…no, it does not` (contains) and `…yes, it can be left out` / `…no, it cannot be left out` (can omit), and `The vendor is not sure. For an allergy or a diet, treat this as not safe.` for `Không chắc`, which always ends in the "not safe" outcome. The "safe" outcome offers "Add to order"; the "not safe" outcome offers "Find another dish". Once there is an outcome the vendor answer buttons are disabled until "Ask again". Between the two questions the previous answer is cleared and the screen shows only "Question 2 of 2".

Tour request validation (`validateTourBooking` in `app/src/domain/tour.ts`), against the tour the association set (`tour` setting, A-Tour; default in `DEFAULT_TOUR`). The original form (slots 08:30/09:30, groups of 1–12) is no longer accepted.

| Field | Rule | Error (en) |
|---|---|---|
| date | a weekday the tour runs, from 2 days ahead up to `horizonDays` ahead (Vietnam date) | "Choose one of the dates the tour runs." |
| slot | the tour's `startTime` (default `08:30`, after the breakfast rush) | "Choose a start time." |
| groupSize | whole number `minGroup`–`maxGroup` (default 1–8) | "Choose a group size the tour takes." The form says why: a visitor alone may come; when `minGroup` > 1 it names the smallest group |
| places | `groupSize` ≤ `seatsPerDay` (default 8) minus the people of pending and confirmed requests on that date | "Not enough places left on this date. Pick another date or fewer people." (server: 409 `full`) |
| contactName | not blank | "Tell us who to ask for." |
| contact | a phone number (8–15 digits, may start with +) or an email address | "Enter a phone number or email." |

Price: `price` thousand đồng, `pricePer` `person` (default) or `group`; the form shows the per-person or per-group price and the total for the chosen group.

## 7. Fixed copy

- Disclaimer (V0, V6, V7): "Translation helps you communicate but does not guarantee safety. With a severe allergy, always confirm with the vendor."
- Confirmation badge: "Confirmed by vendor · verified by association" / Chủ quán đã xác nhận · Hội đã kiểm tra (no date) · more than 180 days after `vendorConfirmedOn` (`CONFIRMATION_FRESH_DAYS` in `app/src/domain/time.ts`): "Last confirmed {date} · may have changed, ask the vendor" / Xác nhận lần cuối {date} · có thể đã thay đổi, hãy hỏi chủ quán · unconfirmed: "Not confirmed yet".
- Stall page: the date of `dataConfirmedOn` is shown only after 180 days: "Stall details last confirmed {date} · may have changed" / Thông tin quán xác nhận lần cuối {date} · có thể đã thay đổi.
- Price: "{min}–{max}k · confirmed {date}"; when `min = max`, "{min}k".
- Offline line: "Saved offline · {n} stalls ready without data".
- Guide — At the stall: 1 Find a free stool and sit down; there is no queue and no waiter. 2 Say the dish name, or show your card. 3 Taste first, then add herbs, lime, chili or sauce. 4 Pay cash when you finish; ask "Bao nhiêu tiền?" 5 At busy times, free the seat when you are done.
- Guide — Being a good guest: Greet the owner. Ask before filming ("Cho em quay được không ạ?"). Do not ask the stall to change its recipe. Wet tissues on the table may cost a little extra.

## 8. Seed data (prototype)

Stalls:

| id | # | Name | Term | Kind (en) | Opens | Usually ends | Until sold out | Busy hours | Landmark (en) | Extras / notes |
|---|---|---|---|---|---|---|---|---|---|---|
| s01 | 1 | Phở Cô Hồng | cô | Beef noodle soup | 05:00 | 11:30 | yes | 6, 7 | Opposite the market gate | Wet tissue 2k; no owner photos |
| s02 | 2 | Bánh mì Anh Phúc | anh | Baguette sandwiches | 05:30 | 12:00 | yes | 6, 7 | Corner by the primary school | — |
| s03 | 3 | Xôi Bà Lan | bà | Sticky rice | 06:00 | 09:30 | yes | 6, 7 | Under the banyan tree | — |
| s04 | 4 | Bánh cuốn Cô Thảo | cô | Steamed rice rolls | 06:00 | 10:30 | yes | 7, 8 | Alley 12, first house | Wet tissue 2k |
| s05 | 5 | Cơm chay Chị Mai | chị | Vegetarian rice plates | 10:30 | 14:00 | yes | 11, 12 | Next to the pagoda gate | — |
| s07 | 7 | Bún chả Cô Hằng | cô | Grilled pork with noodles | 10:30 | 14:00 | yes | 11, 12 | Opposite the post office | Wet tissue 2k |
| s11 | 11 | Cà phê trứng Chú Tư | chú | Egg coffee | 07:00 | 17:00 | no | 8, 15 | Upstairs, above the tailor | — |
| s15 | 15 | Chè Bốn Mùa | chị | Sweet dessert soups | 14:00 | 22:00 | no | 19, 20 | Corner of the night market | — |

All stalls: `cashOnly: true`, `listed: true`, `dataConfirmedOn: '2026-11-12'` except s03 (`'2026-10-01'`, to show a stale row in A1). `allowOwnerPhotos` is false for s01 only.

Dishes (prices in thousand đồng; "conf." = both confirmation dates set to `2026-11-12`):

| id | Stall | Name | Say it | Price | Spice | contains | mayContain | removable | Options (vi / en) | Availability | Conf. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pho-bo | s01 | Phở bò | fuh baw | 45–55 | 0 | meat, bone_broth, fish_sauce | — | — | không hành / no spring onion; ít bánh / fewer noodles | daily | yes |
| pho-ga | s01 | Phở gà | fuh gah | 40–50 | 0 | meat, bone_broth, fish_sauce | — | — | không hành / no spring onion | daily | yes |
| banh-mi-thap-cam | s02 | Bánh mì thập cẩm | bahn mee tup gum | 20–25 | 1 | meat, pork, egg, gluten, soy | — | — | ít cay / less chili; không cay / no chili; không pate / no pâté; nhiều rau / more herbs | daily | yes |
| banh-mi-chay | s02 | Bánh mì chay | bahn mee chai | 15–20 | 1 | gluten, soy | meat, egg | — | ít cay / less chili; không cay / no chili; nhiều rau / more herbs | on_request | yes |
| xoi-xeo | s03 | Xôi xéo | soy seh-oh | 15–20 | 0 | — | — | — | — | daily | **no** |
| banh-cuon | s04 | Bánh cuốn nhân thịt | bahn kwon | 30–35 | 0 | meat, pork, fish_sauce | shellfish | fish_sauce | không hành phi / no fried shallots | daily | yes |
| com-chay | s05 | Cơm chay | gum chai | 30–40 | 0 | soy | peanut, sesame | — | ít cơm / less rice | daily | yes |
| pho-chay | s05 | Phở chay | fuh chai | 35–40 | 0 | soy, gluten | — | — | không hành / no spring onion | lunar_1_15 | yes |
| bun-cha | s07 | Bún chả | boon chah | 35–40 | 1 | meat, pork, fish_sauce | — | — | không hành / no spring onion; ít cay / less chili | daily | yes |
| ca-phe-trung | s11 | Cà phê trứng | gah feh chung | 25–30 | 0 | egg, dairy | — | — | ít ngọt / less sweet | daily | yes |
| che-bon-mua | s15 | Chè bốn mùa | cheh bon moo-ah | 15–25 | 0 | — | peanut | — | ít đá / less ice; không đá / no ice; ít ngọt / less sweet | daily | yes |
| che-dau-den | s15 | Chè đậu đen | cheh dow den | 15–20 | 0 | — | — | — | ít đá / less ice; ít ngọt / less sweet | daily | yes |

Each dish also needs `desc`, 3–6 `ingredients` and 2–4 `howToEat` steps, written by the implementer in the tone of §7; ingredients must agree with `contains`.

Expected fits, used as acceptance checks:

| Profile | Dish | Fit |
|---|---|---|
| vegetarian | pho-bo | not_for_you (contains meat, bone broth, fish sauce) |
| vegetarian | com-chay | fits |
| vegetarian | banh-mi-chay | ask_first (may contain meat) |
| vegetarian | xoi-xeo | ask_first (not confirmed) |
| allergy: peanut | bun-cha | fits |
| allergy: peanut | che-bon-mua | ask_first (may contain peanuts) |
| avoid: fish_sauce | banh-cuon | ask_first (can be made without fish sauce) |

## 9. Device storage (prototype)

Keys in `localStorage`, each holding JSON: `streetbite.v1.profile`, `.settings`, `.saved`, `.order`, `.statusUpdates`, `.corrections`, `.bookings`. Missing, unreadable or malformed values fall back to defaults; storage being unavailable must not stop the app.

Settings: `{ lang: 'en' | 'vi'; textSize: 'normal' | 'large' | 'larger'; sunMode: boolean; onboarded: boolean; demoNow: string | null }`.

Since the redesign the settings (key `streetbite.v2.settings`) also hold `appearance: 'system' | 'light' | 'dark'`. Settings saved before that are kept as they are and start on `system`.

**MVP (current code).** Keys: `streetbite.v2.settings`, `streetbite.v1.profile`, `streetbite.v1.saved`, `streetbite.v1.order` (one stall: lines, order notes and the typed note), `streetbite.v2.myBookings` (ids of tour requests sent from this phone), `streetbite.v2.bookingTold` (requests whose decision this phone has already shown), `streetbite.v2.catalog` (the last snapshot and its ETag), `streetbite.v2.routes` (last walking route per stall), `streetbite.v1.frame` (phone model and zoom of the wide-screen phone frame); the saved offline map is in the Cache Storage cache `streetbite-map`. Statuses, corrections and bookings live on the server, and the demo clock is shared by every device (A7), so `.statusUpdates`, `.corrections`, `.bookings` and `demoNow` are gone. Settings: `{ lang; textSize; sunMode; onboarded; appearance: 'system' | 'light' | 'dark'; address: 'auto' | 'co_chu' | 'anh_chi' | 'toi'; demoLocation: boolean }`; `appearance`, `address` and `demoLocation` missing from older saved settings start on `system`, `auto` and `true` (a stored `ban` is read as `toi`). With `demoLocation` on, "near me" and walking routes start from Hoàn Kiếm Lake (21.0318, 105.8523), so a demo away from Hà Nội does not show a 16 km route.
