# Decision: auto-reload when a new service worker takes over

Date: 2026-12-11

## Problem
After a deploy, anyone who had already visited https://streetbite.pages.dev/ saw the old UI. The PWA service worker
(vite-plugin-pwa, `registerType: 'autoUpdate'`) serves the precached `index.html` + JS first, and fetches the new
`sw.js` in the background. The new worker activates (skipWaiting + clientsClaim), but the open page was already
rendered from the old build. A browser that had never visited loaded the new build straight from the server.

## Options
1. Reload the page automatically when the new worker takes control.
2. Show an "Update available — Reload" prompt.

## Decision
Option 1 (`app/src/lib/reloadOnUpdate.ts`, called first in `main.tsx`).

- Graders and usability-test participants only open the link; they don't know about the cache and could ignore a prompt.
- The worker only checks for updates on page load, so the reload happens within the first seconds, before any input;
  there is no risk of losing a half-filled order.
- No new UI or i18n strings to design and translate.
- The first install (no previous controller) does not reload; a flag prevents reload loops.

A prompt would be better for a long-running production app, where users keep the app open for hours across deploys.
