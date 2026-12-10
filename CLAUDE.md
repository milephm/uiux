# StreetBite — agent entry point

Mobile web app (React 19 + Hono on Cloudflare Pages + D1) that helps foreign visitors order Vietnamese street food in Hà Nội. HUST HCI / UI-UX course project. All code is in `app/`; docs in `docs/`.

**Read `docs/agent-guide/README.md` first.** It maps the repo so you do not have to scan it. Do not run broad `find`/`ls -R`/`grep -r` over the repo: `app/dist/`, `app/.wrangler/`, `app/public/photos/` (~600 images), `app/e2e/screenshots/`, `docs/demo-data/`, `.superpowers/` are generated/bulky and never need reading.

| Need | Read |
|---|---|
| Folder map, which file does what | `docs/agent-guide/01-repo-map.md` |
| API endpoints, DB tables, auth, seeding, sync | `docs/agent-guide/02-backend.md` |
| Routes, screens, state stores, domain rules, UI kit, i18n, theme | `docs/agent-guide/03-frontend.md` |
| "To change X, edit Y", tests, commands, gotchas | `docs/agent-guide/04-recipes-and-pitfalls.md` |
| Product requirements (FR/NFR ids), screens V0–V13, data model, design system | `docs/requirements/01…05-*.md` |

## Commands (run in `app/`)
`npm test` (vitest) · `npm run typecheck` · `npm run lint` (oxlint) · `npm run build` · `npm run e2e` (Playwright, port 4173, builds first) · local server: `npx wrangler pages dev dist` (needs `npm run build` + migrations, see `README.md`).

## Non-negotiable conventions
- Business rules = pure functions in `app/src/domain/` (shared by browser and server; no DOM, no network, Vietnam time via `domain/time.ts`). Screens hold no rules.
- Visitor-facing strings go in **both** `app/src/i18n/en.ts` and `vi.ts` (same keys), read with `useT()`. Vendor/admin screens are Vietnamese-only with inline strings in the TSX.
- Colours/sizes come from CSS variables in `app/src/styles/theme.css` (light, `.dark`, `[data-sun]`); no raw hex. Touch targets ≥ 44px.
- Server API errors use `fail(status, code, message)`; non-GET needs same-origin `Origin` + JSON body.
- New tests sit next to the file (`x.ts` → `x.test.ts`); screen tests use `renderApp(path)` from `src/test-utils.tsx`.
- Never commit `.env` (passwords/PINs). `.claude/` and `.superpowers/` are git-ignored.
- Docs were synced with the code on 2026-12-10; if they disagree later, code wins (see pitfalls doc) and fix the doc in the same commit. `docs/superpowers/*` and `docs/copy-edit-report.md` are history — don't update them.
