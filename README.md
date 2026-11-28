# StreetBite

StreetBite is a mobile web app that helps foreign visitors find and order Vietnamese street food. A visitor sets a Safety Profile (diet and allergies); the app flags dishes that fit, writes the order on a large Vietnamese card to show the vendor, shows the stalls on a map with a walking route, and keeps working offline with the last data it loaded.

The `main` branch is the **MVP** built for the course project presentation. Unlike the prototype, which kept everything on one phone, the MVP has a server, so several devices see the same data:

- **Visitors** use the app at `/`. Stalls, dishes and statuses come from the server; the phone keeps the last copy for offline use. Reports of wrong information and tour requests are sent to the server.
- **Vendors** sign in at `/vendor` with their stall number and a 6-digit PIN and send `1` (open), `2` (sold out) or `3` (closed today). A vendor who is not on StreetBite yet asks to be listed at `/vendor/register`; the association approves or rejects the request in the back office (**Đăng ký quán**), and an approved request becomes an unlisted stall for the association to complete. Visitors' phones show the change within about 10 seconds, without a reload.
- **The district food association** signs in to the back office at `/admin` (Vietnamese only) with a personal account. Staff edit stalls and dishes, approve or reject reports, confirm tour requests, hand out vendor PINs, set a shared demo clock and reset the demo data.
- **Zalo is simulated.** `/admin/zalo` plays a vendor's Zalo message and shows the messages the service would send to the association's Zalo account, such as a new tour request. There is no real Zalo connection.

The demo data is 27 real places in Hà Nội: 12 in the Old Quarter, 10 around Bách Khoa (Hanoi University of Science and Technology) and 5 in other districts. Their names, addresses, hours, dishes and prices come from the shops' own pages, beFood and the press (`docs/demo-data/`); ingredients come from the shop's own description and published recipes, and every dish is marked confirmed (28 Nov 2026). A dish without confirmation would say "Ingredients follow the usual recipe · not yet confirmed by this stall". For the course project the 27 places are treated as having opted in and given permission for their photos. The tests use 8 fictional stalls instead.

The MVP runs at `https://streetbite.pages.dev` (since 24 Nov 2026). The prototype it replaced is still reachable at `https://cabdfc66.streetbite.pages.dev` and as git tag `prototype-v1`; the usability-test kit in `docs/usability-test/` now targets the MVP and has not been run yet.

Requirements are in `docs/requirements/`, the MVP design in `docs/superpowers/specs/2026-11-24-streetbite-mvp-design.md`, the redesign of the interface in `docs/superpowers/specs/2026-11-24-streetbite-redesign-design.md`, the roadmap in `docs/roadmap.md` and the talk in `docs/presentation-script.md`.

## How it is built

- `app/` is one Cloudflare Pages project: the React app (Vite, installable, with an offline service worker) and, under `/api/*`, a Pages Function (`app/functions/api/[[route]].ts`) that runs a Hono app (`app/server/`).
- The data is in a Cloudflare D1 database (SQLite), bound as `DB`. The schema is in `app/migrations/`.
- The business rules in `app/src/domain/` (diet fit, opening status, the vendor message parser, booking checks, Vietnam time) are shared by the app and the server.
- The interface is styled with Tailwind CSS. The base components are shadcn/ui (on Radix), kept in the repository in `app/src/components/ui/`; StreetBite's own components are in `app/src/ui/`. Every colour, for light, dark and sun mode, is a variable in `app/src/styles/theme.css`. See `docs/requirements/05-design-system.md`.
- Photos of dishes and stalls are files in `app/public/photos/`, two sizes each. The small ones travel with the app for offline use; a large one is fetched when its page is opened.
- The map is Leaflet drawing our own vector map of Hà Nội: `app/public/map/hanoi.pmtiles`, a PMTiles file of about 8 MB cut from a Protomaps build by `npm run map:build` (`docs/map-data.md`). A visitor can save it on the phone once (Settings, or Explore → Map; it is never downloaded unasked) and the map then works offline; unsaved, tiles stream from the same file with HTTP range requests. Outside that area the map uses OpenStreetMap tiles when online. Walking routes come from the public OSRM server at `routing.openstreetmap.de`, used only when a route is shown.
- The "Listen" button plays a Vietnamese name with Google Translate's text-to-speech. The phone never talks to Google: it asks our `/api/say` (`app/server/routes/say.ts`), which checks and rate-limits the text, fetches the sound once, and keeps it in the Cloudflare cache; the service worker keeps the sounds a visitor has played. Only the phrase is sent. Offline, the phone's own Vietnamese voice is the fallback.

## Run it on your computer

You need Node 22.18 or newer (the scripts in `scripts/` and `e2e/setup.ts` are TypeScript that Node runs as is). Run every command from the `app/` folder.

```bash
cd app
npm install
npm run build                                                  # the app, into dist/
npx wrangler d1 migrations apply streetbite-preview --local    # creates the local database
SB_ADMIN_PASSWORD='choose-one-of-10+-characters' npm run admin:password -- local
npx wrangler pages dev dist                                    # http://localhost:8788
```

To set another account, add its user name: `SB_ADMIN_PASSWORD='…' npm run admin:password -- local lan` (the account is created when it is missing). The accounts are `hoi`, `lan`, `minh` and `thu`, all with the same rights; each locks on its own after five wrong passwords, and the back office shows who is signed in. In PowerShell, set the password with `$env:SB_ADMIN_PASSWORD='…'; npm run admin:password -- local`. The script hashes the password on your computer and stores only the hash in the database; it never prints the password. Choose your own password and keep it out of git. The file `.env` in the repository root is ignored by git; it is where this project keeps the deployed site's passwords (`SB_ADMIN_PASSWORD`, `SB_ADMIN_PASSWORD_LAN`, `_MINH`, `_THU`) and the vendor PINs.

Then open:

- `http://localhost:8788` for the visitor app,
- `http://localhost:8788/admin` for the back office (user name `hoi`, or `lan`, `minh`, `thu` once you have set their passwords),
- `http://localhost:8788/vendor/register` for a vendor to ask to be listed,
- `http://localhost:8788/vendor?stall=1` for a vendor. A stall has no PIN until the association makes one: in the back office open the stall, then **Tạo mã PIN mới**. The PIN is shown once.

The local database lives in `app/.wrangler/` (not committed). It is filled with the 27 demo places on the first request (`SEED = "demo"` in `wrangler.toml`). To start over, use **Công cụ → Đặt lại dữ liệu mẫu** in the back office; it keeps the admin account and the PINs.

`npm run dev` (Vite on port 5173) serves the app alone, without the API, so the visitor app stops at "Could not load the stalls". Use it only for work on screens that you check with the tests. After a change to the app, run `npm run build` again; `wrangler pages dev` serves what is in `dist/`.

To open the app on a phone, put the phone on the same Wi-Fi and run `npx wrangler pages dev dist --ip 0.0.0.0`. Sign-in cookies need HTTPS or `localhost`, and the service worker needs them too, so on a phone the back office, the vendor page and offline use only work on the deployed site.

## Tests

```bash
npm test             # unit, component and server tests (Vitest; server tests run on a real local D1)
npm run typecheck
npm run lint
npm run e2e          # builds, then runs the end-to-end and accessibility tests (Playwright)
```

The first time, install the test browser with `npx playwright install chromium`.

`npm run e2e` starts its own server with `npm run e2e:serve`: `e2e/setup.ts` deletes `.wrangler/e2e`, applies the migrations to that fresh local database and creates the back-office account with a test-only password; then `wrangler pages dev` serves `dist/` on port 4173 with the 8 fictional test stalls (`--binding SEED=fixtures`). Port 4173 must be free. The tests run one at a time because they share the database; each one resets it and sets the demo clock through the API. They never reach the real tile or routing servers: both are answered from the test.

- `e2e/scenarios.spec.ts`: the visitor scenarios, accessibility (axe) and layout checks at 390 × 844.
- `e2e/redesign.spec.ts`: accessibility in light, dark and sun mode, the largest text size, photos offline, the weight of a session (2 MB) and the fair order.
- `e2e/mvp.spec.ts`: the two-device flows (a vendor sends `2` and a visitor's open page turns to "Sold out"; a report fixed in the back office; a tour request through "Zalo của Hội"; the shared demo clock), offline use, the vendor PIN lock-out, the map (pins, keyboard, credit, walking route, map picker, offline) and accessibility of the vendor page and the back office.

Screenshots are only taken on request: `SHOTS=1 npm run e2e` writes them to `app/e2e/screenshots/` (not committed).

## Deploy

The site is the `streetbite` Cloudflare Pages project. Production, `https://streetbite.pages.dev`, is deployed from the `main` branch. You need a Cloudflare account with access to the project; run the commands from `app/`.

1. Sign in once: `npx wrangler login`.
2. Build and deploy: `npm run build && npx wrangler pages deploy dist --project-name streetbite --branch main`.
3. Check that `https://streetbite.pages.dev/api/snapshot` returns the stalls, then sign in to the back office.

Repeat step 2 after every change. When a new file is added to `app/migrations/`, apply it first: `npx wrangler d1 migrations apply streetbite-preview --remote`.

**The database.** One D1 database serves the site. It is named `streetbite-preview` because it was created for the preview; the name was kept when the MVP moved to production, so the admin account and the vendor PINs carried over. Its id is in `wrangler.toml` (not a secret).

**The admin passwords.** Change one with `SB_ADMIN_PASSWORD='…' npm run admin:password -- remote [user name]` (`hoi` when no name is given), then update `.env` in the repository root; for example `SB_ADMIN_PASSWORD="$SB_ADMIN_PASSWORD_LAN" npm run admin:password -- remote lan`. Setting a password also lifts that account's lock. Apply the new migration first (`npx wrangler d1 migrations apply streetbite-preview --remote`). Sessions that are already signed in stay signed in.

**Trying a change before it goes live.** Deploy any other branch name, for example `--branch mvp`: Pages serves it at `https://mvp.streetbite.pages.dev` without touching production. A preview uses the same database as production, so anything changed there (a status, a price, a reset) changes the live site too.

**Starting from nothing** (a new Cloudflare account or a new database): `npx wrangler d1 create <name>`, put the name and the printed `database_id` into `wrangler.toml` and the name into `DATABASE` in `scripts/set-admin-password.ts` and `e2e/setup.ts`, apply the migrations with `--remote`, set the admin password, deploy, and make a PIN for each stall in the back office.

How the pieces fit:

- **Only `/api/*` runs the Function** (`app/public/_routes.json`); everything else is a static file. Pages serves `index.html` for any other path, as long as the build has no `404.html`. Do not add one.
- **Updates.** `app/public/_headers` tells browsers to check `sw.js` and the manifest on every visit, so a phone picks up a new build the next time it opens the app online.
- **Secrets.** The secrets are the admin password and the vendor PINs. The database stores only their hashes. The plain values are in `.env` in the repository root, which git ignores; nothing secret is in `wrangler.toml` or in git.

## The move from prototype to MVP

Until 24 Nov 2026 `https://streetbite.pages.dev` served the prototype and the MVP ran as a preview at `https://mvp.streetbite.pages.dev`. On that day `mvp` was merged into `main` and deployed to production.

- The prototype is still at `https://cabdfc66.streetbite.pages.dev` (its original deployment) and in git as the tag `prototype-v1`.
- The usability-test kit (`docs/usability-test/`) was first written against the prototype and has been rewritten for the MVP: it uses the shared demo clock and the reset in the back office's **Công cụ**, the vendor page `/vendor` with a PIN, and `/admin/zalo`. It has not been dry-run or run with participants yet; `docs/usability-test/README.md` lists what changed.

For the course project the stalls are treated as having opted in (FR-35). The demo dishes are marked confirmed on 28 Nov 2026, with ingredients from the shops' descriptions and published recipes (`docs/demo-data/recipes.json`); before a public launch each vendor would confirm them in person. See `docs/roadmap.md`.

## Known limits

- The offline map covers only the box in `docs/map-data.md`. Outside it, or before the map is saved, the map needs OpenStreetMap's tile server; the routing server is a public service too. Only the last route to each stall is kept offline. More in `docs/roadmap.md`.
- The map file is not part of the app's own offline copy and is never downloaded unasked; the map code itself (Leaflet and `protomaps-leaflet`, about 280 kB) is part of it.

## Photos

The demo places' photos come from each shop's public beFood page or its own website; `docs/demo-data/README.md` ("Photos") says exactly which, and which stalls and dishes have none. For the course project the shops are treated as having given permission for their use.

```bash
npm run photos:manifest   # finds the photos again and rewrites docs/demo-data/photos.json
npm run photos:fetch      # downloads them, writes app/public/photos/ and app/src/demo/photos.ts
npm run photos:fixtures   # redraws the flat test images of the 8 fictional test stalls
```

All three are run by hand; nothing is fetched during a build or a test. In the back office a stall or a dish gets a photo in the editor's "Ảnh" group: **Tải ảnh lên** picks (or takes, on a phone) a picture, the browser shrinks it to the same two sizes (240 px and 800 px, WebP, else JPEG) and sends both to `POST /api/admin/photos`; the server keeps them in the D1 table `uploads` (R2 is not enabled; `app/server/photoStore.ts` is the one place to change) and they are served from `GET /api/photos/<id>` with immutable cache headers, which the service worker keeps for offline use. The editor fills in the addresses and the source "Hội tải lên"; **Lưu** saves them. Typing an address (`https://…` or `/photos/…`) still works. Uploads are not demo data: **Đặt lại dữ liệu mẫu** keeps them. The deployed database only gains the demo photos when the demo data is applied again (**Công cụ → Đặt lại dữ liệu mẫu**), which also clears statuses, reports and tour requests.

## The demo clock

Opening status, the **Open now** filter and the meal named on Home depend on the time. The demo clock is shared: set it in the back office under **Công cụ → Đồng hồ trình diễn (giờ Việt Nam)**, for example 23 Nov 2026, 08:00, and every phone shows that moment within about 10 seconds. **Dùng giờ thật** goes back to real time. **Đặt lại dữ liệu mẫu** also goes back to real time.

## Project layout

- `app/src/domain/`: pure logic (diet fit, opening status, message parser, order card, bookings, distances), with the Vietnam time zone fixed. No DOM, no network.
- `app/src/screens/`: visitor screens (`visitor/`), the vendor page (`vendor/`) and the back office (`admin/`).
- `app/src/ui/`: StreetBite's components (photo, rows, tiles, the hero, the map…); `app/src/components/ui/`: the shadcn/ui base components. Colours and type come only from `app/src/styles/theme.css`.
- `app/src/state/`: the catalog snapshot and its sync, the phone's own data (profile, order, saved stalls), routes and the back office's state.
- `app/server/`: the API (routes, sign-in, sessions, lock-outs, rate limits, the Zalo stand-in, the seed).
- `app/src/fixtures/` (8 fictional test stalls) and `app/src/demo/` (the 27 real places).
- `app/e2e/`: Playwright scenarios and their setup.
