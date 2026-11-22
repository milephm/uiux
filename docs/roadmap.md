# StreetBite — Roadmap: prototype to MVP

Version 0.2 · 2026-11-22.

| Phase | Outcome | Plan |
|---|---|---|
| **0. Requirements** | The five documents in `requirements/` | Done |
| **1. Working prototype** | Installable web app, 8 seeded stalls, every prototype-phase requirement, vendor channel and back office simulated on the device | `superpowers/plans/2026-11-22-streetbite-prototype.md` |
| **2. Usability test** | Test protocol for S1–S10 against the targets in the Usability Requirements Document; 5 visitors, 2 vendors, 1 association member; findings and a fix list | To be planned after phase 1 |
| **3. MVP backend** | Shared database and API replacing device storage; association sign-in; data editing (FR-43, FR-44) | To be planned after phase 2 |
| **4. Real vendor channel** | SMS gateway and/or Zalo Official Account calling the same message parser; registered numbers (FR-34); Zalo push for tour requests (FR-45) | Depends on phase 3 |
| **5. District rollout** | Data for all 30 stalls collected and confirmed with each vendor; opt-in and photo consent recorded (FR-35); offline map tiles and walking routes (FR-24); pronunciation audio (FR-25) | Depends on client answers below |

## What the prototype deliberately leaves for the MVP

- All shared state lives in the phone's storage, so a status sent in the simulator is visible only on that phone. Phase 3 moves status updates, corrections and tour requests behind an API; the business rules in `app/src/domain/` do not change.
- The simulator stands in for a phone number. Phase 4 replaces the screen, not the parser.
- The back office has no sign-in and cannot edit stall data.
- The map is a drawing, not real tiles.
- Lunar 1st/15th days come from the browser's built-in Chinese calendar, which can be a day off when a new moon falls near midnight (it places Tết 2027 on 7 Feb instead of 6 Feb). The MVP uses a table of dates checked by the association.

## Client decisions needed before phase 3

Listed in `requirements/01-product-requirements.md` §10: data ownership and budget, acceptable visitor numbers, fair order, ward rules, exact-pin sharing, visitors' mobile data, the bánh mì cart's real hours.

## Candidate ideas, not committed

- Spoken payment alert for vendors (Anh Phúc, T45) — needs a payment integration that is out of scope.
- Small-portion "tasting" option (Alex, T57).
- Sharing only the area of a stall, not its exact pin (Alex, T39).
