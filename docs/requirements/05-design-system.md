# StreetBite — Design System

Version 0.2 · 2026-11-22. The look is taken from *STREETBITE — First Draft*: warm cream surfaces, one strong red, friendly rounded shapes with a dark outline, heavy headlines in Be Vietnam Pro. Colour values were sampled from the draft and adjusted where needed to meet contrast.

## 1. Colour tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F5F4EF` | App background |
| `--surface` | `#FFFFFF` | Cards, sheets |
| `--surface-warm` | `#F2EBDD` | Segmented controls, quiet panels |
| `--illustration` | `#F9E3C4` | Photo placeholder background |
| `--ink` | `#1A1A14` | Text, outlines |
| `--ink-soft` | `#5E5D58` | Secondary text (5.9:1 on `--bg`) |
| `--line-soft` | `#D8D8D2` | Dividers |
| `--primary` | `#CE221B` | Primary button, active tab, "Not for you" (white text 5.4:1; 4.6:1 on `--primary-tint`) |
| `--primary-press` | `#B01C15` | Pressed state |
| `--primary-tint` | `#FBE9E7` | Red tint background |
| `--ok` | `#2A7A33` | Open, "Fits you", vendor "Có" (white text 5.4:1) |
| `--ok-tint` | `#E3F0E4` | Green tint background |
| `--warn` | `#F0A800` | "Ask first" icon disc; always with `--ink` text |
| `--warn-tint` | `#FBEFD0` | Amber tint background |
| `--muted` | `#6B6A68` | Sold out, closed, unconfirmed |

Sun mode (`[data-sun="true"]` on the root) overrides: `--bg #FFFFFF`, `--surface #FFFFFF`, `--ink #000000`, `--ink-soft #333333`, `--primary #B01C15`, `--ok #1F5F27`, `--line-soft #000000`; outlines go from 1.5px to 2px; tint backgrounds become white with an outline.

Colour never carries meaning alone (NFR-03): status and fit labels always pair an icon and a word.

## 2. Type

Family: **Be Vietnam Pro** (weights 400, 500, 700, 800), bundled with the app so it works offline; fallback `system-ui, sans-serif`. It covers Vietnamese diacritics properly, which matters most on the vendor card.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `--t-display` | 32 / 36 | 800 | Screen greeting, V6 secondary lines |
| `--t-title` | 24 / 28 | 800 | Screen titles, dish name |
| `--t-heading` | 20 / 24 | 700 | Section headings |
| `--t-body` | 16 / 24 | 400 | Body |
| `--t-label` | 14 / 20 | 500 | Chips, captions, status line |
| `--t-small` | 12 / 16 | 500 | Tab labels, timestamps |
| `--t-vendor-xl` | 56 / 60 | 800 | V6 dish lines, V7 Có / Không |
| `--t-vendor-lg` | 36 / 42 | 800 | V6 greeting, warning title |
| `--t-vendor-md` | 24 / 30 | 500 | V6 notes, warning body |

Sizes are in `rem` (16px base). Text size setting scales the root: normal 100%, large 115%, larger 130%. Nothing is ever truncated with an ellipsis on V6 or V7; text wraps.

## 3. Shape and spacing

- Spacing scale: 4, 8, 12, 16, 24, 32.
- Radius: cards 16; buttons and inputs 14; chips and badges fully rounded.
- Outline: 1.5px `--ink` on cards, inputs, secondary buttons and chips.
- Screen padding 16; bottom bar height 64 plus the safe-area inset.
- Minimum touch target 44 × 44 (NFR-02). Primary actions sit in the lower half of the screen.

## 4. Components

| Component | Notes |
|---|---|
| **Button** | `primary` (red fill, white text), `secondary` (white, outline), `ok` (green fill, vendor "Có"), `danger-outline` (white, red outline, vendor "Hết món" / "Không"). One primary button per screen. |
| **Chip** | Filter toggle. Off: white with outline. On: `--ok` fill, white text, tick icon. |
| **FitBadge** | Pill with icon + label. Fits you: `--ok-tint`, tick. Ask first: `--warn-tint`, question mark on a `--warn` disc. Not for you: `--primary-tint`, cross. |
| **StatusLine** | Icon + sentence from doc 04 §3. Icons: filled dot (open), empty circle (usually open), clock (may be sold out), crossed bowl (sold out), moon (closed / usually closed). Green for open, ink for the "usually" states, muted for the rest. |
| **ConfirmBadge** | Shield-tick + "Confirmed by vendor · verified by association · date"; unconfirmed uses a dashed outline and muted text. |
| **DishCard** | Illustration area with FitBadge at top-left; Vietnamese name (heading), English description (label, soft), price (bold) and stall. Width 220 in horizontal lists. |
| **StallRow** | Illustration tile, name, "Stall #n · kind", StatusLine, chevron. |
| **BusyChart** | One bar per hour of the stall's usual window; busy hours in `--primary`, others `--line-soft`; caption "Usually busy 06:00–08:00 · quieter after 08:00". Has a text alternative. |
| **BottomNav** | Five items; the centre Order item is a raised red disc with a count badge. Active item red with label. |
| **Sheet** | Bottom sheet with a grab handle, for V13 and confirmations. |
| **Stepper** | − value + with 44px buttons. |
| **VendorCard** | White ground, `--ink` text, no decoration. Warning block is a solid `--primary` panel with white text and a warning triangle. Rotates 180° on request. |
| **DistrictMap** | Simple drawn map of the district (streets as pale bands) with numbered pins; each pin shows its status icon. |

Icons: one outline set at 24px, 1.75px stroke (Lucide). Dish illustrations: a flat bowl / baguette / glass drawing on `--illustration`, used whenever a photo is absent or not yet loaded.

## 5. Accessibility checklist

- Contrast ≥ 4.5:1 for text in both modes; verified for every token pair in §1.
- All interactive elements reachable and operable by keyboard and screen reader; icons-only buttons have accessible names.
- Status and fit information exposed as text, not as colour or `title` attributes.
- Language attributes: Vietnamese fragments inside English screens carry `lang="vi"` so screen readers pronounce them correctly.
- Motion: only the 180° card flip and sheet slide; both respect "reduce motion".
- No sound is required for any task (NFR-04).

## 6. Voice

- Visitor text: plain, calm, second person. Say what is known and how fresh it is; never promise ("Usually open", not "Open until 14:00").
- Vendor and association text: short everyday Vietnamese, the words vendors use ("mở hàng", "hết hàng", "nghỉ").
- Vietnamese dish and stall names are never translated; an English description sits beside them.
