# StreetBite

StreetBite is a clickable prototype of a mobile web app that helps foreign visitors find and order Vietnamese street food. A visitor sets a Safety Profile (diet and allergies); the app flags dishes that fit, writes the order on a large Vietnamese card to show the vendor, and works offline after the first visit. It also includes a vendor message simulator and a back office for the market association, so the whole loop can be demonstrated on one device. There are no real accounts, payments or network services: all data is bundled and all state lives in the browser's `localStorage`.

Requirements and design live in `docs/requirements/`; the app is in `app/`.

## Run it

You need Node 20 or newer.

```bash
cd app
npm install
npm run dev          # http://localhost:5173
npm test             # unit and component tests (Vitest)
npm run typecheck
npm run build        # production build with the offline service worker
npm run e2e          # end-to-end and accessibility tests (Playwright; run npm run build first)
```

The first time you run the end-to-end tests, install the browser with `npx playwright install chromium`. `npm run e2e` serves the built app with `vite preview` on port 4173, so run `npm run build` before it. Screenshots of the main screens are only taken when you ask for them: `SHOTS=1 npm run e2e` (PowerShell: `$env:SHOTS=1; npm run e2e`) writes them to `app/e2e/screenshots/` (not committed).

To regenerate the app icons, run `npm run icons`.

## Open it on a phone

Put the phone on the same Wi-Fi as your computer and run:

```bash
npm run dev -- --host
```

Open the "Network" address Vite prints (for example `http://192.168.1.20:5173`). The service worker (offline mode) only works on `localhost` or HTTPS, so to try "Add to Home Screen" and offline use on a phone, serve the production build over HTTPS or use a tunnel.

## The demo clock

Open times, "Open now" and the greeting depend on the time. To demo at a fixed moment, go to **Settings → Prototype tools → Demo clock (Vietnam time)** and enter a date and time, for example `2026-11-23 08:00`. **Use real time** switches it off. **Reset demo data** clears the profile, order, saved stalls, reports and requests and returns to the welcome screen. The prototype tools also link to the vendor simulator (`/sim/vendor`) and the association back office (`/admin`).

## Demo script

Set the demo clock to `2026-11-23 08:00` first (see above), then follow the scenarios.

1. **S1: set up a diet.** On the welcome screen tap **Vegetarian**, then **Save my profile**. On Home, tap **Fits my diet** and **Open now**.
2. **S3: order and show the card.** Open **Bánh mì chay**. It is marked **Ask first** because the vendor must confirm no meat; tap **Ask the vendor** to see the Vietnamese question card, then go back. Tap **Add to order**, then **View order**, then **Show to vendor**. The card reads "Anh ơi, cho em:" with the dish and "Em không ăn: …" listing what you avoid. **Flip 180°** turns it to face the vendor.
3. **S5: a vendor changes the stall.** Go to **Settings → Vendor message simulator**. Choose a stall in **Quán**, tap **2** (sold out), and see "Khách đang thấy" update. Open that stall in the visitor app (for example `/stall/s01`): it now says "Sold out · updated 08:00".
4. **S8: book a food-walk tour.** Tap **Tour** in the bottom bar, pick a date from tomorrow, a start time, group size and contact details, then **Send request**. The request page shows **Pending**.
5. **S10: the association confirms.** Go to **Settings → Association back office**, open **Đặt tour**, and tap **Xác nhận**. Back on the request page the status is now **Confirmed**. In **Góp ý sửa** you can approve visitor corrections, and **Quán** shows which stalls have not been confirmed lately.
6. **Offline (S6).** Load the app once, switch the phone or browser to airplane mode, and reload: Home still shows "Saved offline · 8 stalls ready without data" and every dish page opens.

## Project layout

- `app/src/domain/`: pure logic (diet fit, opening status, order card, bookings), with the Vietnam time zone fixed.
- `app/src/data/`: the eight listed stalls and their dishes.
- `app/src/screens/`: visitor screens, the vendor simulator (`sim/`) and the back office (`admin/`).
- `app/src/ui/`: shared components; colours and type come only from the tokens in `app/src/styles/tokens.css`.
- `app/e2e/`: Playwright scenarios, accessibility (axe) checks and layout checks at 390 × 844.
