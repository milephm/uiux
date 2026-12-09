# Demo data

The demo seed (`SEED = "demo"`, `app/src/demo/places.ts`) holds 27 real places in Hà Nội: 12 in the Old Quarter (1-12), 10 within 1.2 km of Hanoi University of Science and Technology, Bách Khoa (13-22), and 5 in other districts (23-27: Đống Đa, Hoàng Mai, Cầu Giấy, Ba Đình). Places 13-27 were added on 24 November 2026.
Every fact about a place in it comes from the files in this folder. Collected in November 2026; the beFood pages were fetched on 24 November 2026.

## Files

| File | What it is |
|---|---|
| `research-a.json` … `research-d.json` | Web research, one entry per place: `name`, `address`, `geo` (from OpenStreetMap), `hours` (published hours with their source, and the OpenStreetMap hours), `dishes[]` (`nameVi`, `en`, `priceVnd`, `priceObserved`, `priceSource`, `ingredientsStated`), `visitorNotes`, `payment` and `notFound` (what was looked for and not found). Entries marked `excluded` are not used. |
| `befood/*.json` | Extracts of public beFood restaurant pages (for 13-27: the page's schema.org `Restaurant` record for name, address, position and hours, and its embedded menu for the items, which also carry their menu `category`): `restaurant` (`name`, `address`, `geo`, `hours`, `priceRange`) and `items[]` (`name`, `price` in đồng, `details`, `active`), with the page URL in `source` and the date in `fetched`. beFood prices are delivery prices; some include a box fee. `bun-moc-57-hang-luoc-8033.json` is not used. |
| `recipes.json` | Recipe sources for the confirmation of 28 Nov 2026: for each dish id, `sources` (recipe URLs), `fetched` and `notes` (what the recipes show, what the shop's own description decided, what was assumed). |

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
| 13 | Phở Bò Cơm Rang Duy Nhất, 16 Ngõ 205 Giải Phóng | `befood/pho-bo-com-rang-duy-nhat-giai-phong-8314.json` | 24 Nov 2026 |
| 14 | Bún Bò Huế Lan Chi, 51 Đại Cồ Việt | `befood/bun-bo-hue-lan-chi-dai-co-viet-9934.json` | 24 Nov 2026 |
| 15 | Cơm Tấm Phương Anh, 35 Bạch Mai | `befood/com-tam-phuong-anh-bach-mai-6132.json` | 24 Nov 2026 |
| 16 | Cháo 37, 272 Bạch Mai | `befood/chao-37-bach-mai-11208.json` | 24 Nov 2026 |
| 17 | Bánh Mì Pate Tìn Tìn, 260 Bạch Mai | `befood/banh-mi-pate-tin-tin-bach-mai-16401.json` | 24 Nov 2026 |
| 18 | 77 – Bánh Xèo & Bánh Hỏi Quy Nhơn, 20 Đại Cồ Việt | `befood/77-banh-xeo-banh-hoi-quy-nhon-dai-co-viet-69076.json` | 24 Nov 2026 |
| 19 | Bánh Tráng Trộn Cô Toàn, 2A Ngõ 27 Tạ Quang Bửu | `befood/banh-trang-tron-co-toan-ta-quang-buu-22043.json` | 24 Nov 2026 |
| 20 | Chảnh Quán – Gỏi Cuốn Mắm Nêm, 181 Phố Vọng | `befood/chanh-quan-goi-cuon-mam-nem-pho-vong-17056.json` | 24 Nov 2026 |
| 21 | Min Cafe & Tea – Cafe Muối Huế, 115 Lê Thanh Nghị | `befood/min-cafe-tea-cafe-muoi-hue-le-thanh-nghi-79579.json` | 24 Nov 2026 |
| 22 | Bánh Trôi Tàu – Chè 4 Mùa, 75 Phố Bạch Mai | `befood/banh-troi-tau-che-4-mua-bach-mai-23433.json` | 24 Nov 2026 |
| 23 | Bún Ốc Sườn Cô Sáu, 25B Đoàn Thị Điểm (Đống Đa) | `befood/bun-oc-suon-co-sau-doan-thi-diem-1190.json` | 24 Nov 2026 |
| 24 | Miến Lươn Cô Thiện, 104 A49 Thái Thịnh (Đống Đa) | `befood/mien-luon-gia-truyen-co-thien-dinh-ngang-thai-thinh-38341.json` | 24 Nov 2026 |
| 25 | Bánh Gối Hà Phượng, 5 ngách 74 Ngõ Gốc Đề (Hoàng Mai) | `befood/banh-goi-ha-phuong-goc-de-68900.json` | 24 Nov 2026 |
| 26 | Chè Bưởi Tư Đỉnh, 45 Ngõ 44 Trần Thái Tông (Cầu Giấy) | `befood/che-buoi-tu-dinh-tran-thai-tong-12503.json` | 24 Nov 2026 |
| 27 | Bún Ốc Cô Béo, Số 2 Hòe Nhai (Ba Đình) | `befood/bun-oc-co-beo-hoe-nhai-2522.json` | 24 Nov 2026 |

## Rules used to build the records

- **Never invented.** Name, address (`landmark`), position (`geo`, rounded to 5 decimals), opening hours, dish names and prices come from the file that feeds the place. Hours use the newest dated source; split hours become the first opening and the last closing.
- **Dishes.** Up to 6 per place, the ones it is known for. Combos, drinks at food places, items sold by the kilogram and inactive beFood items (no `"active": 1`) are left out. Dish names are the source's, with normal Vietnamese capitalisation; a beFood dish matches its extract item by name (trimmed, case-folded, spaces inside brackets tidied, and the sales tags "(best seller)", "(must try)" and "(cốc giấy)" left out of our name), which the test `app/src/demo/places.test.ts` checks against the files here.
- **Prices** are stored in thousands of đồng, with `source` ("beFood", "shop menu" or "press") and `confirmedOn` = the date the price was observed. A price that is not a whole thousand would be skipped. The dish page says "Price from beFood, 24 Nov 2026 · may differ at the stall".
- **Ingredients** (the product owner's decision, 24 Nov 2026): `ingredients`, `contains`, `mayContain` and `removable` follow the standard recipe of the dish as cooked in Hanoi, plus what the sources state for the place. A substance the recipe always has goes in `contains`; one recipes commonly vary on goes in `mayContain`; `removable` only for what the vendor can really leave off. When unsure, `mayContain`.
- **Confirmation (28 Nov 2026).** The product owner's decision for the course project: every dish is confirmed, with the ingredients taken from the shop's own description (beFood item, shop menu) plus 1-3 published recipes per dish (Vietnamese sites such as dienmayxanh.com, vnexpress.net, hoanghamobile.com, fptshop.com.vn, bachhoaxanh.com, plus the Wikipedia page for nem chua rán). The shop's description wins over a generic recipe. The sources and notes of each dish are in `recipes.json` (`dish id -> { sources, fetched, notes }`, fetched 28 Nov 2026). All 126 dishes carry `vendorConfirmedOn` and `associationVerifiedOn` = 2026-11-28, and all 27 stalls `dataConfirmedOn` = 2026-11-28; the vendors' confirmation and the association's check are treated as obtained for the course project, not actually collected. A dish can now be "Fits you". `contains` holds what every recipe has; `mayContain` only what the recipes disagree on or what the shop does not say; unsupported "may contain" entries from the first pass were dropped. A stall or dish page shows the line "Ingredients follow the usual recipe · not yet confirmed by this stall" only for a dish without both dates (none now). The words "demo data" are still not shown to visitors.
- **What the recipes changed.** Fish sauce is in `contains` wherever the recipes season with it (bún đậu chả cốm, bún ốc, bún riêu, cháo, cơm rang, ruốc, crisp eel); egg for chả cốm, fried rice and nem cua bể; dairy for pâté (made with milk and butter) and egg for the "bơ"/yellow mayonnaise sauce of the Hội An bánh mì; shellfish for oyster sauce in the cơm tấm pork-chop marinade; soy for the char siu and the bánh tráng trộn sauce; wheat for the flour coating of crisp eel. Dropped as unsupported: peanut and sesame on most chè, shellfish in plain nem rán, pork and peanut in bánh xèo, fish sauce in nem chua and gà ác tần.
- **Hard to pin down, and what was assumed.** Bún nem chay Ta and Bún đậu chay Ta: the shop does not publish its vegetarian dip; assumed soy-based with no fish sauce or shrimp paste (so they can be "Fits you" for a vegetarian). Bánh mì phô mai Hội An and Bánh mì hai trứng: only the filling is named; the sauces and pâté are guesses and stay in `mayContain`. Bún riêu "đặc biệt", bún đậu đầy đủ: the extra toppings are not listed. Cơm rang rau củ: assumed the same fish-sauce seasoning and egg as the other fried rice. Bánh trôi tàu and bánh trôi: lard and peanut vary between recipes. Bánh tráng bơ: "bơ" can be butter or mayonnaise. Chả cá Quy Nhơn: no recipe for this exact cake. Drinks (bạc xỉu, nâu đá, matcha latte, trà nhài kem muối): no exact recipe, the shop's description decides. Not every source page was opened in full: most were read through search summaries; WebFetch was used for bún chả (VnExpress), cháo sườn, bánh xèo, cơm tấm, bánh tráng trộn, gỏi cuốn mắm nêm and cà phê muối.
- **Neutral where no source speaks.** `busyHours` and `extras` empty, `cashOnly` false (no source says cash only for any of the 27), `allowOwnerPhotos` false, `untilSoldOut` false, `howToEat` only where a source describes it. `ownerTerm` is "cô" for Cô Là, Cô Toàn, Cô Sáu, Cô Thiện and Cô Béo, "bà" for Bà Thìn and the neutral "anh/chị" for the rest. `kind`, `desc`, `sayIt` and `art` are written by us and describe the dish, not the place.
- **Places 13-27.** Chosen from beFood's public sitemap for variety of food and spread over the area; chains are left out. Snails (ốc) are tracked as shellfish and eel (lươn) as fish. The places are not in one walkable area. A walking route always starts where the visitor is, however far; with location off there is no route.
- **Opt-in.** For the course project the 27 places are treated as having opted in (`listed: true`). Their ingredients are confirmed as described under Confirmation above.

## Photos

Added on 24 November 2026 for the redesign. The product owner's decision: photos come from beFood and from each shop's own official channels, because the plan is to partner with these shops later.

| File | What it is |
|---|---|
| `photos.json` | The manifest: for each stall or dish with a photo, its `source` ("beFood" or "shop website"), the `page` it was found on and the `image` address; `item` is the menu item's name for a dish. `notFound` lists every stall and dish without a photo, what was looked for and where. `fetched` is the date. |
| `app/public/photos/{id}-thumb.webp`, `{id}-large.webp` | The photos as the app serves them: about 240 px and at most 800 px on the long side, never enlarged, the large one at most 80 KB. |
| `app/src/demo/photos.ts` | The photo record of each stall and dish, written by the script and attached in `places.ts`. |

Rules:

- **Only two kinds of source.** The public beFood restaurant page of the place (the address in its extract's `source`; one request per place, no search API, no account) and the shop's own website. Press, guide and review photos are not used: they are not the shop's own.
- **A dish photo is that menu item at that shop.** On beFood the item is matched to the dish by name, the same way prices are; an item that shows beFood's placeholder picture has no photo. On a shop's site a photo is used only when the site itself says which dish it shows, as on a product page.
- **A stall's photo is the shop's logo or banner.** For a beFood place it is the restaurant image of its listing (stored as a banner that fills its frame); for a shop with a website it is the site's logo (`"kind": "logo"`, shown whole on white).
- **Not found** (see `notFound` in `photos.json`): Bún Chả Ta's site has a logo, but its dish photos sit in an uncaptioned gallery, so its dishes have no photo of their own (some borrow one from a similar dish, see below).
- **Wikimedia Commons (9 December 2026, product owner's request).** For the dishes no shop source shows — Bún nem chay Ta, Bún đậu chay Ta, and Bánh Cuốn Thanh Vân (stall and three dishes) — a free-licensed photo of the same kind of dish was taken from Wikimedia Commons (`source` "Wikimedia Commons", `page` is the file's page with author and licence). These show the kind of dish, not that shop's own plate. They were added by hand, not by `photos:manifest`, which would drop them: re-add them if you regenerate the manifest.
- **To refresh**, from `app/`: `npm run photos:manifest`, then `npm run photos:fetch`. Both are run by hand; nothing is fetched during a build, a test or at run time.
- **Whose they are.** The photos belong to beFood or to the shops. For the course project the shops are treated as having given permission for their use.

## Busy hours and the tour are estimates

The busy profile of each place (`busyProfile` in `app/src/demo/places.ts`) is **not read from the shops' pages**: a shop's rush cannot be found there. It is an estimate by kind of food (a lunch peak for noodles, a morning one for bánh mì and congee, an afternoon one for sweets), cut down to the hours the place is open. The demo tour (`DEMO_TOUR`) lists four Old Quarter places that are open when the tour reaches them; its notes are plain descriptions of the food. Neither is a statement by the shops, and no owner's name or founding year is part of the demo data.
