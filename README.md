# StreetBite

**English** · [Tiếng Việt](README.vi.md)

StreetBite is a mobile web app that helps foreign visitors find and order Vietnamese street food in Hà Nội, and helps family-run stalls welcome them without extra work. It was built for the HCI / UI-UX course project at HUST.

- **Live site:** `https://streetbite.pages.dev`
- **Old prototype:** `https://cabdfc66.streetbite.pages.dev` (git tag `prototype-v1`)

## Contents

1. [What it does](#what-it-does)
2. [Signing in](#signing-in)
3. [How it works](#how-it-works)
4. [Install and run locally](#install-and-run-locally)
5. [Tests](#tests)
6. [Deploy](#deploy)
7. [Data, photos, map and the demo clock](#data-photos-map-and-the-demo-clock)
8. [Project layout](#project-layout)
9. [Known limits](#known-limits)
10. [Other documents](#other-documents)

## What it does

StreetBite has three parts that share one server, so every phone sees the same data within about 10 seconds.

**Visitors** (`/`, English or Vietnamese)
- Set a **Safety Profile** (diet and allergies). Every dish gets a label: *Fits you*, *Ask first* or *Not for you*, always with its reason.
- Find stalls by search and filters: open now, fits my diet, price, kind of food, distance. Stalls are listed in a fair order that changes every day; nothing is ranked or promoted.
- Build an order and show the vendor a **large Vietnamese card** with the diet warning written in. A diet-question card asks the vendor about one ingredient at a time.
- **Listen** to the Vietnamese name of a dish or the whole order, and open **Useful phrases** (ordering, changing a dish, diet and allergies, paying, greeting) from the card or the guide: large Vietnamese to show the vendor, with a Listen button that also works offline once the list was opened online.
- See stalls on a **map** with a walking route from where the visitor is. The map of the area can be **saved for offline use**.
- Report wrong information and request a place on the association's walking food tour.
- Use the app **offline** with the last data it loaded. It can be installed on the home screen.

**Vendors** (`/vendor`, Vietnamese)
- Sign in with the stall number and a 6-digit PIN, then tap `1` (open), `2` (sold out) or `3` (closed today). Visitors' phones change within about 10 seconds.
- A stall that is not on StreetBite yet asks to be listed at `/vendor/register`.

**The district food association** (`/admin`, Vietnamese)
- Edit stalls and dishes, including photos (upload from the phone or computer).
- Approve or reject visitors' reports, tour requests and stall registrations.
- Make vendor PINs, set the shared demo clock and reset the demo data.
- Play a vendor's Zalo or SMS at `/admin/zalo`, and see the real ones once the channels are connected (below).

## Signing in

| Who | Where | How |
|---|---|---|
| Visitor | `/` | No account. The profile, order and saved stalls stay on the phone. |
| Vendor | `/vendor?stall=N` (N is the stall number) | Stall number + 6-digit PIN. The association makes the PIN in the back office: open the stall → **Mã PIN cho chủ quán** → **Tạo mã PIN mới**. The PIN is shown once. A session lasts 30 days. Five wrong PINs lock that stall's sign-in for 15 minutes; a new PIN lifts the lock and signs the old session out. |
| New vendor | `/vendor/register` | No account. The association calls back and approves the request under **Đăng ký quán**. |
| Association staff | `/admin` | Personal accounts `hoi` (manager), `lan`, `minh`, `thu` (staff). A manager also manages accounts, edits the tour and resets the demo data; every change is in **Nhật ký thay đổi**. The back office shows who is signed in. A session lasts 12 hours. Five wrong passwords lock that account for 15 minutes. |

**Passwords and PINs are never in git.** For the live site they are kept in the file `.env` in the repository root, which git ignores. Ask the project owner for it.

| Variable in `.env` | Holds |
|---|---|
| `SB_ADMIN_PASSWORD` | The password of `hoi` |
| `SB_ADMIN_PASSWORD_LAN`, `SB_ADMIN_PASSWORD_MINH`, `SB_ADMIN_PASSWORD_THU` | The passwords of the other three accounts |
| `SB_PIN_STALL_01` … `SB_PIN_STALL_12` | The vendor PINs made so far |

On your own computer you choose the passwords yourself (see [Install and run locally](#install-and-run-locally)). The database stores only hashes of passwords and PINs.

## How it works

```
 Visitor phone            Vendor phone           Association laptop
 (React app, offline      (/vendor)              (/admin)
  copy in the service
  worker)
      │                        │                        │
      └───────────── HTTPS /api/* ──────────────────────┘
                               │
                 Cloudflare Pages Function (Hono)
                   rules shared with the app
                               │
                    Cloudflare D1 (SQLite)
```

- **One Cloudflare Pages project** (`app/`) serves both the React app and the API. Only `/api/*` runs code (`app/functions/api/[[route]].ts` → the Hono app in `app/server/`); everything else is a static file.
- **Data** lives in a Cloudflare D1 database bound as `DB`. The schema is in `app/migrations/` (`0001` the tables, `0002` uploaded photos, `0003` stall registrations, `0004` order-card view counts, `0005` the association's questions to tour stops, `0006` back-office roles and the audit log).
- **Business rules** in `app/src/domain/` run unchanged in the app and on the server: diet fit, opening status, the vendor message parser, the order card, booking checks, distances and Vietnam time.
- **Sync.** The visitor app loads a snapshot of all stalls when it opens, then again every 10 seconds and whenever it comes to the front. It keeps the last snapshot for offline use and says "Offline · showing what we knew at …" when the data is old.
- **Offline.** A service worker (vite-plugin-pwa) keeps the app, the fonts and the small photos (about 1.7 MB in all). Large photos, played sounds, uploaded photos and the map code are kept the first time they are used. The map file (about 8 MB) is saved only when the visitor asks.
- **Interface.** Tailwind CSS, with shadcn/ui (Radix) base components in `app/src/components/ui/` and StreetBite's own components in `app/src/ui/`. Every colour, for light, dark and sun mode, is a variable in `app/src/styles/theme.css`; see `docs/requirements/05-design-system.md`.
- **Outside services**, used only when needed:
  - Map: our own vector map of the stalls' area (`app/public/map/hanoi.pmtiles`, Protomaps data drawn with `protomaps-leaflet` on Leaflet). OpenStreetMap tiles are used only outside that area.
  - Walking routes: the public OSRM server at `routing.openstreetmap.de`. The visitor's location is sent there only when a route is drawn.
  - Pronunciation: Google Translate's text-to-speech, always through our own `/api/say`. The phone never talks to Google directly; only the phrase is sent, and each sound is fetched once, then cached. Offline, the phone's own Vietnamese voice is used if it has one.
- **Security.** Admin and vendor sessions are HTTP-only cookies. Changes need a same-origin request. Sign-ins lock out after five failures. Reports, tour requests, registrations and sounds are rate-limited per network address.

## Install and run locally

You need **Node 22.18 or newer** (the scripts are TypeScript that Node runs as is) and git. Run every command from the `app/` folder.

```bash
git clone git@github.com:milephm/uiux.git streetbite
cd streetbite/app
npm install
npm run build                                                  # builds the app into dist/
npx wrangler d1 migrations apply streetbite-preview --local    # creates the local database
SB_ADMIN_PASSWORD='choose-10-or-more-characters' npm run admin:password -- local hoi manager   # the first manager
SB_ADMIN_PASSWORD='another-password' npm run admin:password -- local lan                # optional: lan, minh, thu (staff)
npx wrangler pages dev dist                                    # http://localhost:8788
```

In PowerShell, set the variable first: `$env:SB_ADMIN_PASSWORD='…'; npm run admin:password -- local`.

The script hashes the password on your computer, stores only the hash, and never prints the password. It creates the account if it does not exist (as staff unless the last argument is `manager`; an existing account keeps its role unless one is given), and setting a password also lifts that account's lock. After that a manager adds accounts, sets roles and gives new passwords from the back office (**Cài đặt** → **Tài khoản**), and everyone changes their own password there.

Then open:
- `http://localhost:8788` for the visitor app;
- `http://localhost:8788/admin` for the back office (user `hoi`, or another account you set);
- `http://localhost:8788/vendor?stall=1` for a vendor, after making a PIN for stall 1 in the back office;
- `http://localhost:8788/vendor/register` for a stall that wants to be listed.

**Notes**
- The local database lives in `app/.wrangler/` and is not committed. It is filled with the 27 demo places on the first request (`SEED = "demo"` in `wrangler.toml`). To start over, use **Công cụ → Đặt lại dữ liệu mẫu** in the back office. The reset keeps the accounts, the PINs and uploaded photos; it clears statuses, reports, tour requests and registrations, and puts the clock back to real time.
- After a change to the app, run `npm run build` again: `wrangler pages dev` serves what is in `dist/`.
- `npm run dev` (Vite on port 5173) serves the screens without the API, so the visitor app stops at "Could not load the stalls". Use it only for screen work that you check with the tests.
- **On a phone on the same Wi-Fi:** run `npx wrangler pages dev dist --ip 0.0.0.0`. Sign-in cookies and the service worker need HTTPS or `localhost`, so on a phone the back office, the vendor page and offline use work only on the deployed site.

## Tests

```bash
npm test             # unit, component and server tests (Vitest; server tests use a real local D1)
npm run typecheck
npm run lint
npm run e2e          # builds, then runs the end-to-end and accessibility tests (Playwright)
```

The first time, install the test browser with `npx playwright install chromium`.

`npm run e2e` starts its own server on port 4173, which must be free. It uses a fresh local database with 8 fictional test stalls and a test-only admin password. The tests run one at a time because they share that database, and they never reach the real map, routing or Google servers.

| File | Covers |
|---|---|
| `e2e/scenarios.spec.ts` | The visitor scenarios, accessibility (axe) and layout at 390 × 844 |
| `e2e/redesign.spec.ts` | Light, dark and sun mode, the largest text size, photos offline, session weight and precache under 2 MB, the fair order |
| `e2e/mvp.spec.ts` | Two-device flows (vendor → visitor, report → back office, tour request → "Zalo của Hội", shared clock), offline use, PIN lock-out, the map and routes, accessibility of the vendor page and back office |

Screenshots are taken only on request: `SHOTS=1 npm run e2e` writes them to `app/e2e/screenshots/`, which is not committed.

## Deploy

The site is the Cloudflare Pages project `streetbite`. Production (`https://streetbite.pages.dev`) is deployed from `main`. You need a Cloudflare account with access to the project. Run the commands from `app/`.

1. Sign in once: `npx wrangler login`.
2. If `app/migrations/` has a new file, apply it: `npx wrangler d1 migrations apply streetbite-preview --remote`.
3. Build and deploy: `npm run build && npx wrangler pages deploy dist --project-name streetbite --branch main`.
4. Check that `https://streetbite.pages.dev/api/snapshot` returns the stalls, then sign in to the back office.
5. If the demo data changed (`app/src/demo/`), apply it with **Công cụ → Đặt lại dữ liệu mẫu**.

**Changing a live password:** `SB_ADMIN_PASSWORD='…' npm run admin:password -- remote [user]` (`hoi` when no user is given), then update `.env`. Sessions that are already signed in stay signed in. From the back office, **Mật khẩu của tôi** (own password) and a manager's **Đặt mật khẩu mới** sign the account out on its other devices.

**Trying a change first:** deploy under another branch name, for example `--branch test`, and Pages serves it at `https://test.streetbite.pages.dev`. A preview uses the **same database** as production, so a change or reset there changes the live site too.

**The database** is named `streetbite-preview` because it was first made for the preview; the name was kept so the accounts and PINs carried over. Its id is in `wrangler.toml` and is not a secret.

**Starting from nothing:**
1. Run `npx wrangler d1 create <name>`.
2. Put the name and the printed `database_id` into `wrangler.toml`.
3. Put the name into `DATABASE` in `scripts/set-admin-password.ts` and `e2e/setup.ts`.
4. Apply the migrations with `--remote`, set the passwords and deploy.
5. Make a PIN for each stall in the back office.

**Connecting the real Zalo and SMS channels** (built, off until these secrets are set; nothing changes for the demo):
1. Zalo: create a Zalo Official Account for the association and an app at developers.zalo.me. Set the webhook URL to `https://<site>/api/hooks/zalo` and turn on the `user_send_text` event.
2. Store the secrets in Pages, one by one: `npx wrangler pages secret put ZALO_APP_ID --project-name streetbite`, then `ZALO_OA_SECRET` (the OA secret key, which checks each call), `ZALO_OA_ACCESS_TOKEN` (needed to send replies; Zalo's tokens expire, so renew it) and `ZALO_ASSOCIATION_USER_ID` (the association's own Zalo id as a follower of the OA, for "Zalo của Hội").
3. SMS: choose a gateway with a Vietnamese number that can forward incoming texts to a URL. Point it at `https://<site>/api/hooks/sms`, sending `Authorization: Bearer <SMS_WEBHOOK_SECRET>` and the JSON `{ "from": "<phone>", "text": "<message>", "id": "<its message id>" }`. Store `SMS_WEBHOOK_SECRET`, `SMS_GATEWAY_URL` (where the service posts `{ to, text }`) and `SMS_GATEWAY_TOKEN`. Most gateways need a small adapter for these shapes.
4. Redeploy. Each vendor links their Zalo account or phone once by sending `MA <số quán> <mã PIN>`. After that, their messages change their stall, and the association's questions and tour notices reach them. A new PIN in the back office unlinks them. Texts to visitors go out through the gateway too; e-mail is still only written to the outbox.

**Keep these as they are:**
- Do not add a `404.html`: Pages serves `index.html` for any path, so the app's own routes work.
- `app/public/_headers` makes browsers check `sw.js` and the manifest on every visit, so phones pick up a new build the next time they open the app online.

## Data, photos, map and the demo clock

### Demo data
27 real places in Hà Nội:
- 12 in the Old Quarter (#1–12);
- 10 around Bách Khoa, Hanoi University of Science and Technology (#13–22);
- 5 in other districts (#23–27).

Names, addresses, hours, dishes and prices come from the shops' own pages, beFood and the press (`docs/demo-data/`). Ingredients come from the shop's description plus published recipes, with the sources listed in `docs/demo-data/recipes.json`. All 126 dishes are marked confirmed on 28 Nov 2026.

For the course project, the places are treated as having opted in and given permission for their photos, and vendor confirmation is treated as obtained. Before a public launch, each vendor would confirm their dishes in person. The tests use 8 fictional stalls (`app/src/fixtures/`) instead.

### Photos
Each photo has two sizes: a small one that travels with the app for offline use, and a large one fetched when its page opens. The demo photos are files in `app/public/photos/` from each shop's beFood page or website. `docs/demo-data/README.md` says which, and which stalls and dishes have none.

```bash
npm run photos:manifest   # finds the photos again and rewrites docs/demo-data/photos.json
npm run photos:fetch      # downloads them into app/public/photos/ and app/src/demo/photos.ts
npm run photos:fixtures   # redraws the flat test images of the 8 test stalls
```

These run only by hand, never during a build or test.

**Adding a photo in the back office.** In a stall or dish editor, open the **Ảnh** group and choose **Tải ảnh lên**. You can also take a picture on a phone.
1. The browser shrinks the picture to 240 px and 800 px (WebP, or JPEG if the browser cannot make WebP).
2. It uploads both to `POST /api/admin/photos`.
3. The server keeps them in the D1 table `uploads` and serves them from `GET /api/photos/<id>`.
4. Press **Lưu** to save the stall or dish with its new photo.

Typing a picture's address still works. R2 is not enabled on the account; `app/server/photoStore.ts` is the only place to change if photos move to R2.

### Map
`app/public/map/hanoi.pmtiles` (about 8 MB) is cut from a Protomaps build by `npm run map:build`. `docs/map-data.md` gives the area, zoom levels, source and attribution.

A visitor saves it once from **Settings** or **Explore → Map** ("Save the map for offline"); it is never downloaded unasked. Until then the map streams the parts it needs from the same file.

### Demo clock
Opening status, the **Open now** filter and the meal named on Home depend on the time. The clock is shared by every device:
- Set it under **Công cụ → Đồng hồ trình diễn (giờ Việt Nam)**, for example 08:00; phones follow within about 10 seconds.
- **Dùng giờ thật** returns to real time.
- A reset also returns to real time, so set the clock after a reset.

## Project layout

| Folder | Holds |
|---|---|
| `app/src/domain/` | Pure logic: diet fit, opening status, message parser, order card, bookings, distances. Vietnam time zone fixed; no DOM, no network. |
| `app/src/screens/` | Visitor screens (`visitor/`), the vendor pages (`vendor/`) and the back office (`admin/`) |
| `app/src/ui/` | StreetBite's components (photo, rows, map, Listen button, offline map…) |
| `app/src/components/ui/` | The shadcn/ui base components |
| `app/src/map/` | Reading the map file, including from the saved offline copy |
| `app/src/state/` | Snapshot sync, the phone's own data (profile, order, saved stalls), routes, the offline map, the back office's state |
| `app/src/i18n/` | All interface text, English (`en.ts`) and Vietnamese (`vi.ts`) |
| `app/server/` | The API: routes, sign-in, sessions, lock-outs, rate limits, photo store, the Zalo stand-in, the seed |
| `app/src/demo/`, `app/src/fixtures/` | The 27 real places; the 8 fictional test stalls |
| `app/scripts/` | Passwords, photos, icons and the map build |
| `app/e2e/` | Playwright tests and their setup |
| `docs/` | Requirements, roadmap, usability test kit, demo-data sources, the presentation script |

## Known limits

- The offline map covers only the area in `docs/map-data.md`. Outside it, the map needs OpenStreetMap's tile server online.
- Walking routes need a connection. Offline, the last route to each stall is shown if the visitor is close to where it started; otherwise a straight line.
- Reports and tour requests sent offline wait on the phone (at most 10) and go out when it is back online.
- A note typed freely for the cook is translated online only; the 11 ready-made notes and the phrases are translated in advance.
- The pronunciation uses an unofficial Google Translate address that may change. If it fails, the phone's Vietnamese voice is used, if it has one.
- Lunar 1st/15th days come from a table of new-moon dates (Nov 2025–Dec 2029, `app/src/domain/lunar.ts`); after 2029 the browser's Chinese calendar answers, which can be a day off near a new moon, so the table needs extending.
- Zalo and SMS are built but off until a real Official Account and SMS gateway are connected (see Deploy). Until then they are played at `/admin/zalo`. E-mail is never sent.
- The tile, routing and speech services are free public services meant for light use, enough for a course project.

## Other documents

| Document | What it is |
|---|---|
| `docs/requirements/` | Product requirements (FR ids), task flows, screens, data model, design system |
| `docs/roadmap.md` | What is done and what is left, by phase |
| `docs/usability-test/` | The usability test kit for the MVP (not yet run) |
| `docs/presentation-script.md` | A step-by-step script for the live demo |
| `docs/demo-data/` | Where every fact about the demo places came from |
| `docs/map-data.md` | How the offline map was built |
| `docs/superpowers/` | Design specs and implementation plans (history) |
