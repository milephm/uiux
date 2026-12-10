# Agent guide — StreetBite

Purpose: let an agent find the right file in one hop instead of re-reading the repo. Written 2026-12-09, re-checked 2026-12-10 against `main` at `0e58a0d` (PR #3 + phone frame + settings button in the Home header). If you change structure (new folder, route, endpoint, table, store), update the matching doc in the same commit.

## What the product is (30 seconds)
- Three audiences on one server: **visitors** (`/`, EN/VI, no account), **vendors** (`/vendor`, VI, stall number + 6-digit PIN, send "open/sold out/closed" as `1/2/3`), **association staff** (`/admin`, VI, personal accounts `hoi lan minh thu`).
- Visitors set a Safety Profile (diet/allergies); every dish gets a fit label (`fits`, `ask_first`, `not_for_you`) with a reason. They build an order and show a **large Vietnamese card** to the vendor.
- Data: 27 real Hà Nội demo places (`app/src/demo/`), 8 fictional test stalls (`app/src/fixtures/`).
- Offline-first PWA: the visitor app syncs a **snapshot** every 10 s and keeps the last one.

## Stack
React 19, react-router-dom 7, zustand 5, Tailwind 4 + shadcn/ui (Radix), Vite 8, vite-plugin-pwa, Leaflet + protomaps-leaflet + pmtiles, Hono 4 on Cloudflare Pages Functions, Cloudflare D1 (SQLite), Vitest 5 + Testing Library, Playwright + axe, oxlint, TypeScript 7. Node ≥ 22.18 (scripts are run by Node directly as `.ts`, so only erasable TS syntax + `.ts` import suffixes in `app/scripts/`, `app/e2e/setup.ts`, `app/server/password.ts`).

## Files in this guide
1. [01-repo-map.md](01-repo-map.md) — directory tree with one-line purposes, what to ignore.
2. [02-backend.md](02-backend.md) — API endpoints, DB schema, auth/sessions, seeding, versioning, rate limits.
3. [03-frontend.md](03-frontend.md) — routes, screens, stores, domain functions, UI components, i18n, theming, PWA.
4. [04-recipes-and-pitfalls.md](04-recipes-and-pitfalls.md) — "to change X edit Y", testing recipes, known doc drift and gotchas.

## Other docs (only when the task needs them)
- `README.md` / `README.vi.md` (repo root): run, deploy, sign-in, data/photo/map procedures. Accurate; read the relevant section only.
- `docs/requirements/01-product-requirements.md`: FR-xx §6, NFR-xx §7, open questions §10. `02`: tasks T1–T7, flows, scenarios S1–S10. `03`: sitemap + screen inventory V0–V13 / SIM1 / A1… `04`: entities, status rules §3, vendor message grammar §4, diet rules §5, order card §6, fixed copy §7, storage §9. `05`: design tokens + components + a11y checklist.
- `docs/roadmap.md`: done / mocked / left by phase. `docs/map-data.md`: offline map build. `docs/demo-data/README.md`: sources of demo facts and photos. `docs/presentation-script.md`: live demo script. `docs/usability-test/`: test kit (not yet run; its README lists what the 8–9 Dec redesign changed).
- `docs/superpowers/{specs,plans}/`: dated design specs and implementation plans (history; the 2026-12-08 *figma-alignment* ones are the latest; PR #3's "Redesign v2" rework has no spec, docs 03 v0.5 / 05 v0.4 describe it).
- `docs/copy-edit-report.md`: Vietnamese EN→VI copy review (Vietnamese).
