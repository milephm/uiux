# Demo data

The demo seed (`SEED = "demo"`, `app/src/demo/places.ts`) holds 12 real places in Hanoi's Old Quarter.
Every fact about a place in it comes from the files in this folder. Collected in November 2026; the beFood pages were fetched on 24 November 2026.

## Files

| File | What it is |
|---|---|
| `research-a.json` … `research-d.json` | Web research, one entry per place: `name`, `address`, `geo` (from OpenStreetMap), `hours` (published hours with their source, and the OpenStreetMap hours), `dishes[]` (`nameVi`, `en`, `priceVnd`, `priceObserved`, `priceSource`, `ingredientsStated`), `visitorNotes`, `payment` and `notFound` (what was looked for and not found). Entries marked `excluded` are not used. |
| `befood/*.json` | Extracts of public beFood restaurant pages: `restaurant` (`name`, `address`, `geo`, `hours`, `priceRange`) and `items[]` (`name`, `price` in đồng, `details`, `active`), with the page URL in `source` and the date in `fetched`. beFood prices are delivery prices; some include a box fee. `bun-moc-57-hang-luoc-8033.json` is not used. |

## How it was collected

- Only public pages were read: the shops' own sites and menu images, press articles, guides and listings, each cited in the entry.
- beFood: only the restaurant pages listed in beFood's public sitemap were fetched, one page per place. No search API, no account, no app traffic.
- Positions are OpenStreetMap's or beFood's; map and place data © OpenStreetMap contributors.

## Which file feeds which place

| # | Place | Dishes and prices | Price date |
|---|---|---|---|
| 1 | Bún Chả Ta, 21 Nguyễn Hữu Huân | `research-c.json` (shop menu) | 2026 (no month: stored as 1 Jan 2026) |
| 2 | Cà Phê Giảng, 39 Nguyễn Hữu Huân | `research-b.json` (shop site) | July 2026 (stored as 1 Jul 2026) |
| 3 | Bánh Cuốn Thanh Vân, 14 Hàng Gà | `research-d.json` (press) | 8 Jun 2026 |
| 4 | Bún Chả Đắc Kim, 67 Đường Thành | `befood/bun-cha-dac-kim-duong-thanh-1286.json`; ingredients stated in `research-c.json` | 24 Nov 2026 |
| 5 | Bách Phương – Bún Bò Nam Bộ, 75 Hàng Điếu | `befood/bach-phuong-bun-bo-nam-bo-hang-dieu-1254.json`; ingredients and "mix before eating" in `research-c.json` | 24 Nov 2026 |
| 6 | Bánh Mì Bami Bread, 98 Hàng Bạc | `befood/banh-mi-bami-bread-hang-bac-25618.json` | 24 Nov 2026 |
| 7 | Chè Hương Hải, 85 Hàng Bạc | `befood/che-huong-hai-85-hang-bac-1721.json` | 24 Nov 2026 |
| 8 | Bún Riêu Hàng Bạc, 11 Hàng Bạc | `befood/bun-rieu-hang-bac-1665.json` | 24 Nov 2026 |
| 9 | Bà Thìn – Xôi Chè, 1 Bát Đàn | `befood/ba-thin-xoi-che-banh-troi-bat-dan-15764.json` | 24 Nov 2026 |
| 10 | Cháo Sườn Cô Là, 2A Lý Quốc Sư | `befood/chao-suon-co-la-ly-quoc-su-1484.json` | 24 Nov 2026 |
| 11 | Bún Đậu Gốc Đa, 4 Ngõ Gạch | `befood/bun-dau-mam-tom-goc-da-ngo-gach-2202.json` | 24 Nov 2026 |
| 12 | Bánh Rán Cổ Truyền, 52 Hàng Chiếu | `befood/banh-ran-co-truyen-52-hang-chieu-15793.json` | 24 Nov 2026 |

## Rules used to build the records

- **Never invented.** Name, address (`landmark`), position (`geo`, rounded to 5 decimals), opening hours, dish names and prices come from the file that feeds the place. Hours use the newest dated source; split hours become the first opening and the last closing.
- **Dishes.** Up to 6 per place, the ones it is known for. Combos, drinks at food places, items sold by the kilogram and inactive beFood items (no `"active": 1`) are left out. Dish names are the source's, with normal Vietnamese capitalisation; a beFood dish matches its extract item by name (trimmed, case-folded), which the test `app/src/demo/places.test.ts` checks against the files here.
- **Prices** are stored in thousands of đồng, with `source` ("beFood", "shop menu" or "press") and `confirmedOn` = the date the price was observed. A price that is not a whole thousand would be skipped. The dish page says "Price from beFood, 24 Nov 2026 · may differ at the stall".
- **Ingredients** (the product owner's decision, 24 Nov 2026): `ingredients`, `contains`, `mayContain` and `removable` follow the standard recipe of the dish as cooked in Hanoi, plus what the sources state for the place. A substance the recipe always has goes in `contains`; one recipes commonly vary on goes in `mayContain`; `removable` only for what the vendor can really leave off. When unsure, `mayContain`.
- **Nothing is confirmed.** Demo dishes have no `vendorConfirmedOn` or `associationVerifiedOn`, so no demo dish is ever labelled "Fits"; the best is "Ask first". Every demo stall and dish page shows "Demo data · ingredients follow the usual recipe and are not confirmed by this stall".
- **Neutral where no source speaks.** `busyHours` and `extras` empty, `cashOnly` false (no source says cash only for these 12), `allowOwnerPhotos` false, `untilSoldOut` false, `howToEat` only where a source describes it. `ownerTerm` is "cô" for Cô Là, "bà" for Bà Thìn and the neutral "anh/chị" for the rest. `kind`, `desc`, `sayIt` and `art` are written by us and describe the dish, not the place.
- The places have not opted in. This is acceptable for a course demonstration with the demo line shown, not for a public launch.
