# StreetBite MVP: presentation script

For the course project presentation. Three devices: a **visitor phone**, a **vendor phone** and the **association laptop** (the back office). Everything runs on `https://streetbite.pages.dev`; use that address on all three devices.

The visitor app is in English (switch to Tiếng Việt in Settings if the audience prefers). The vendor page and the back office are always in Vietnamese. Passwords and PINs are never written in this script or on a slide: the presenter keeps them, in the file `.env` in the repository root, which is not in git.

## About the demo data

Say this early, and point at the line on a stall page:

> The 27 places are real places in Hà Nội: 12 in the Old Quarter, 10 around Bách Khoa and 5 in other districts. Their names, addresses, hours, dishes and prices come from the shops' own pages, beFood and the press. The ingredients come from each shop's own description and from published recipes (`docs/demo-data/recipes.json`). The stalls have not confirmed these facts, and the app says so: a demo dish shows "From published recipes · not confirmed by this stall" instead of the "Confirmed by vendor" badge, the stall page says the ingredients follow the usual recipe, and a visitor with an allergy is always sent to ask the vendor. A dish can still read "Fits you" for a diet when the recipe holds nothing the visitor avoids.

And say this about the vendor channel:

> Many vendors have a basic phone, so the target channel is plain SMS (FR-30); Zalo is optional. In this MVP both are simulated: the laptop's **Zalo, SMS (giả lập)** page plays the vendor's phone, and every SMS, Zalo message and e-mail the service "sends" is a row in the outbox. Nothing leaves the server.

## Before the talk

Do this at least 30 minutes before, on the room's network if you can.

1. **Sign in to the back office on the laptop first.** Open `/admin`, sign in as `hoi`. Do it now, not on stage: five wrong passwords lock that account for 15 minutes, whoever types them (each staff account locks on its own, so a second account such as `lan` is a spare). A session that is already signed in lasts 12 hours and is not affected by a lock, so once you are in, stay in and do not sign out.
2. **Reset the demo data.** Back office → **Cài đặt** → **Đặt lại dữ liệu mẫu** → **Đặt lại**. This clears every status, message, report and tour request left from rehearsals. It keeps the admin account and the PINs, and it puts the clock back to real time, so do step 3 after it. Do this reset within the hour before the talk, not the day before: it also clears the limit of 60 reports and tour requests an hour per network address, which a shared Wi-Fi address would otherwise run into.
3. **Set the demo clock.** On the same page, **Đồng hồ trình diễn (giờ Việt Nam)**: 23 Nov 2026, 08:00 (or today's date at 08:00), then **Đặt giờ**. The line under it reads "Đang đặt: 08:00 …". Every device follows this clock, so whatever the real hour is, nine places read "Open · updated" with an early-morning time (#3, #4, #6, #8, #9, #10, #13, #14, #17: a standing "open" report that the reset puts back) and the others, #1 among them, "Usually open now · not confirmed today".
4. **Make PINs for two stalls.** Open stall **#1 Bún Chả Ta** (row "Sửa") → **Mã PIN cho chủ quán** → **Tạo mã PIN mới**, and write the PIN down on paper. Do the same for **#6 Bánh Mì Bami Bread** as a spare. A PIN is shown only once. Five wrong PINs lock that stall's vendor sign-in for 15 minutes; if that happens, make a new PIN for the stall, which lifts the lock.
5. **Sign the vendor phone in.** Open `/vendor?stall=1` on the vendor phone, type the PIN, **Vào**. The vendor session lasts 30 days and survives the reset, but making a new PIN for the stall signs its vendor out, so sign in after step 4.
6. **Prepare the visitor phone.** Open the app, wait until Home shows "27 stalls · saved offline" (Settings shows "Saved offline · 27 stalls ready without data"). Then **Settings → Clear this phone's data** so the talk starts on the welcome screen (the app loads the stalls again at once).
7. **Warm the map and one route on each phone.** On the visitor phone (and the vendor phone if it will be shown), open **Explore → Map**, zoom around the pins, open stall #1: with **Settings → Demo location: Hoàn Kiếm Lake** on (the default), the route from Hoàn Kiếm Lake is drawn by itself, without asking for location. The tiles and the route are now cached on the phone, so they still show if the network or the public map servers fail during the talk. (With the demo location off the route starts where the phone really is, which from the lecture room can be many kilometres.)
8. **Check the clock reached the phones.** Open stall #1 on the visitor phone: it reads "Usually open now · not confirmed today".

## Live sequence

About 10 minutes. Each step says what to do and what to point at.

### 1. A visitor sets a diet and finds a dish (visitor phone)

1. On the welcome screen tap **Let’s eat**; on "What do you not eat?" tap **Vegetarian** (point at "Your order card will say"), then **Save and find food**.
2. Home opens with **Open now** and **Fits my diet** already on, because there is a profile and some places are open. Point at the two chips under the search field: a tap on a chip's cross removes it, and **Filters** opens the rest (price, kind, distance, order). Do not tap the chips to "turn them on": that turns them off.
3. Open **Bún nem chay Ta** (Explore → search "nem chay" if it is not on screen). For the Vegetarian profile it reads "Fits you", with "From published recipes · not confirmed by this stall" under it: its dipping sauce is the vegetarian soy-based one, so there is no fish sauce. Say that its egg stays under "may contain" (recipes differ), which would make it "Ask first" for a vegan profile. For contrast, open **Bún chả Ta** (it has meat and fish sauce): "Not for you".
4. Tap **Add to order**, **View order**, **Show card to the vendor**. The card reads "Anh/chị ơi, cho em:", then "Em ăn chay" and "Em không ăn: …" in large Vietnamese. Turn the phone to the audience. (Settings → "How your order card addresses the vendor" explains each choice in English and can switch it to cô/chú · cháu or the neutral "tôi".) Back on the order, type in **Anything else?** for example "no ice please", tap **Translate to Vietnamese**: the card shows "Ghi chú: …" in Vietnamese. The tip has 0 · 5k · 10k · 20k · Other.

### 2. A vendor sends "2" (vendor phone, then visitor phone)

1. On the visitor phone, open stall **#1 Bún Chả Ta** and leave it open.
2. On the vendor phone, tap **2** (Hết hàng). The reply reads "Đã ghi: HẾT HÀNG lúc 08:00…", and "Khách đang thấy:" changes.
3. Within about 10 seconds, without touching it, the visitor phone shows "Sold out · updated 08:00".
4. Say: the vendor can only change their own stall, because the PIN belongs to stall #1. Tap **4** (Còn ít): the visitor phone shows "Few portions left … the rest is kept for its regulars", and adding a dish warns first. This protects the regulars a vendor does not want to lose. Tap **1** to open the stall again.
5. Optional: on the vendor phone tap **Sửa giá, giờ bán, món**. Change the price of a dish (for example `40-45`), **Lưu**: the visitor phone shows it within 10 seconds. Under "Thành phần, món chay, dị ứng" a change is sent to the association instead, because allergic visitors rely on it.

### 3. A visitor reports a price and the association fixes it (visitor phone, then laptop)

1. On the visitor phone open a dish of stall #1, tap **Report wrong information**, keep **Price**, type for example "The board says 5k more", **Send**. The phone says the association checks reports first.
2. On the laptop, **Góp ý (1)** shows the report with "Khách đang thấy:" (what visitors see now).
3. Tap **Sửa và duyệt**. The dish editor opens with the report at the top. Change **Giá từ** and **Giá đến**, tap **Lưu**. The editor returns to the list, where the report reads "Đã duyệt".
4. Within about 10 seconds the dish page on the visitor phone shows the new price.

### 4. A tour request: the stalls are asked first, then everyone is told (visitor phone, then laptop)

1. On the visitor phone tap **Tour**. Point at the title "Old Quarter breakfast, after the rush" and the 08:30 start: after the 6–8 rush, so regulars keep their breakfast. Pick the first date chip, group size 2 (point at "Coming alone is fine" and at the price box: 900k per person, the total on the button), a name and an email, **Send request**. The request page shows **Pending**.
2. On the laptop open **Cài đặt → Zalo, SMS (giả lập)**. Under **Zalo của Hội** the new message reads "Yêu cầu tour mới: …".
3. Open **Tour (1)**: the places held on that date are shown. Tap **Hỏi các quán**. Each of the four stops gets the question "Đoàn 2 khách … tiếp được mà vẫn đủ phần cho khách quen không ạ?" (on its vendor page with Có / Không, and in its Zalo).
4. Back in **Zalo, SMS (giả lập)**, choose **SMS (điện thoại cơ bản)**, stall **#6 Bánh Mì Bami Bread**, type `co`, **Gửi**. The reply comes without diacritics, as an SMS to a basic phone would. Say: SMS is the target channel; here it is simulated.
5. In **Tour**, #6 now reads "Tiếp được" (the others "Chờ trả lời"). Tap **Xác nhận**. Within about 10 seconds the visitor phone shows "Your walking tour on … is confirmed." on whatever screen it is on, and the request page shows **Confirmed**. The stops get the decision under "Tin từ Hội", and the visitor's e-mail is in "Tin gửi khách" on the laptop (simulated).

### 5. Walking route (visitor phone)

1. Open stall #1. With the demo location on, the route from Hoàn Kiếm Lake ("Demo start: Hoàn Kiếm Lake") is drawn by itself, with the distance and minutes on foot.
2. Say: on a real visit the route starts where the phone is. Settings → **Demo location: Hoàn Kiếm Lake** off makes the app ask for location only when **Show walking route** is tapped, and only sends it to the routing service to draw the route.

### 6. Airplane mode (visitor phone)

1. Turn on airplane mode.
2. Reload the app, or close and open it from the home screen. It opens with its last data and shows "Offline · showing what we knew at …".
3. Open Explore → Map: the pins and the tiles seen before are there, with a line saying the street map needs a connection. The order card still works.
4. Try **Report wrong information**: the button waits for a connection. Turn airplane mode off.

## If something goes wrong

- **The room's network fails.** Say: "This is what a visitor in a lane with no signal sees", and continue with step 6 on the visitor phone, which still shows its last data, the cached map and route, and the order card. For the two-device steps, turn on a phone hotspot and join the three devices to it; that is enough for the demo. Each device catches up within about 10 seconds of being back online.
- **The map or route servers are down.** The map shows the pins on a plain background and the route falls back to a straight line with "about … m". Say that both are public OpenStreetMap services and that a district rollout would host its own map.
- **A visitor phone still shows the old status or price.** Wait 10 seconds, or switch to another app and back (the app asks the server again when it comes to the front).
- **The back office asks for sign-in again.** Do not guess the password: five wrong tries lock the account for 15 minutes. Use the session on a second browser tab or device if there is one; otherwise sign in once, carefully.
- **The vendor phone was signed out.** Make a new PIN for the stall on the laptop and sign in again, or use the spare stall #6.
- **Rehearsal data is still on screen.** Back office → **Cài đặt** → **Đặt lại dữ liệu mẫu**, then set the demo clock again (the reset puts it back to real time).

## After the talk

Reset the demo data and set **Dùng giờ thật** (real time) so the site does not stay at a fixed hour.
