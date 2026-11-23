# StreetBite

StreetBite is a clickable prototype of a mobile web app that helps foreign visitors find and order Vietnamese street food. A visitor sets a Safety Profile (diet and allergies); the app flags dishes that fit, writes the order on a large Vietnamese card to show the vendor, and works offline after the first visit. It also includes a vendor message simulator and a back office for the district food association, so the whole loop can be demonstrated on one device. There are no real accounts, payments or network services: all data is bundled and all state lives in the browser's `localStorage`.

Requirements and design live in `docs/requirements/`; the app is in `app/`.

## Run it

You need Node 20 or newer. Run every command below from the `app/` folder.

```bash
cd app
npm install
npm run dev          # http://localhost:5173
npm test             # unit and component tests (Vitest)
npm run typecheck
npm run build        # production build with the offline service worker
npm run preview      # serves that build on http://localhost:4173
npm run e2e          # builds, then runs the end-to-end and accessibility tests (Playwright)
```

The first time you run the end-to-end tests, install the browser with `npx playwright install chromium`. `npm run e2e` builds the app first and then serves it with `vite preview` on port 4173, so stop any `npm run preview` that is still running before you start it. Screenshots of the main screens are only taken when you ask for them: `SHOTS=1 npm run e2e` (PowerShell: `$env:SHOTS=1; npm run e2e`) writes them to `app/e2e/screenshots/` (not committed).

To regenerate the app icons, run `npm run icons`.

## Open it on a phone

Put the phone on the same Wi-Fi as your computer and run:

```bash
npm run dev -- --host
```

Open the "Network" address Vite prints (for example `http://192.168.1.20:5173`). Offline mode needs the production build (`npm run build`, then `npm run preview`), and the service worker behind it only runs on `localhost` or HTTPS. To try "Add to Home Screen" and offline use on a phone, serve the production build over HTTPS or use a tunnel; on the computer itself, `http://localhost:4173` is enough.

## The demo clock

Opening status, the **Open now** filter and the greeting depend on the time. To demo at a fixed moment, open **Settings** (the gear icon at the top of Home), go to **Prototype tools → Demo clock (Vietnam time)** and pick a date and time, for example 23 Nov 2026, 08:00. The clock then stays at that moment until you change it; **Use real time** switches it off. **Reset demo data** clears the profile, order, saved stalls, reports and requests and returns to the welcome screen. The prototype tools also link to the vendor simulator (`/sim/vendor`) and the association back office (`/admin`).

## Demo script

Set the demo clock to 23 Nov 2026, 08:00 first (see above), then follow the scenarios. The script uses the English interface; the vendor simulator and the back office are always in Vietnamese.

1. **S1: set up a diet.** On the welcome screen tap **Vegetarian**, then **Save my profile**. On Home, tap **Fits my diet** and **Open now**.
2. **S3: order and show the card.** Open **Bánh mì chay** (type "banh mi" in the search field if you do not see it). It is marked **Ask first** because it may contain meat and the vendor has to confirm; tap **Ask the vendor** to see the Vietnamese question card, then go back. Tap **Add to order**, then **View order**, then **Show to vendor**. The card reads "Anh ơi, cho em:" with the dish and "Em không ăn: …" listing what you avoid. **Flip 180°** turns it to face the vendor.
3. **S5: a vendor changes the stall.** Go to **Settings → Vendor message simulator**. Choose a stall in **Quán**, tap **2** (Hết hàng, sold out), and see the line under "Khách đang thấy" (what visitors see) change. Open that stall in the visitor app (for example `/stall/s01` for stall 1): it now says "Sold out · updated 08:00".
4. **S8: book a walking food tour.** Tap **Tour** in the bottom bar, pick a date from tomorrow, a start time, group size and contact details, then **Send request**. The request page shows **Pending**.
5. **S10: the association confirms.** Go to **Settings → Association back office**, open **Đặt tour** (tour requests), and tap **Xác nhận** (confirm). Back in the visitor app, **Tour → My requests** shows the request as **Confirmed**. In **Góp ý sửa** (corrections) you can approve or reject reports from visitors and corrections sent by message ("Sửa: …"), and **Quán** (stalls) marks the stalls whose data was last confirmed more than 30 days ago with "Cần kiểm tra".
6. **S6: offline.** This needs the production build: run `npm run build` and `npm run preview`, and open `http://localhost:4173`. Load the app once, wait until Home shows the "Saved offline" line, then switch the phone or browser to airplane mode (or tick "Offline" in the browser's developer tools) and reload: Home still shows "Saved offline · 8 stalls ready without data" and every dish page opens.

## Project layout

- `app/src/domain/`: pure logic (diet fit, opening status, order card, bookings), with the Vietnam time zone fixed.
- `app/src/data/`: the eight listed stalls and their dishes.
- `app/src/screens/`: visitor screens, the vendor simulator (`sim/`) and the back office (`admin/`).
- `app/src/ui/`: shared components; colours and type come only from the tokens in `app/src/styles/tokens.css`.
- `app/e2e/`: Playwright scenarios, accessibility (axe) checks and layout checks at 390 × 844.
