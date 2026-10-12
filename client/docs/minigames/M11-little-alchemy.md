# M11 — Little Alchemy: The Celestial Compass

> **Author**: Hopeless Opus team
> **Date modified**: 2026-10-12
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A Little-Alchemy-style discovery game set in a vintage alchemist's workshop — a wooden specimen box
> of elements on the left, an aged-paper workbench on the right with torn
> deckled edges and coffee-ring stains. Start with 4 basic elements, combine pairs to discover 6 new elements
> ending in the Celestial Compass. Three hearts; each unknown mixture costs one heart. Painted PNG art for 9 of the
> 10 elements (only Constellation stays inline SVG); dark-ground PNGs sit on near-black tiles; GSAP candlelit motion.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M11.jsx`](../../src/minigames/M11.jsx)
> - Artwork: [`MG_11_stone.png`](../../../src/assets/M11/MG_11_stone.png) (Stone),>   [`MG_11_light.png`](../../../src/assets/M11/MG_11_light.png) (Light),
>   [`MG_11_energy.png`](../../../src/assets/M11/MG_11_energy.png) (Energy),
>   [`MG_11_star.png`](../../../src/assets/M11/MG_11_star.png) (Star),
>   [`MG_11_firefly.png`](../../../src/assets/M11/MG_11_firefly.png) (Firefly),
>   [`MG_11_lantern.png`](../../../src/assets/M11/MG_11_lantern.png) (Lantern),
>   [`MG_11_telescope.png`](../../../src/assets/M11/MG_11_telescope.png) (Telescope),
>   [`MG_11_navigation.png`](../../../src/assets/M11/MG_11_navigation.png) (Navigation),
>   [`MG_11_compass.png`](../../../src/assets/M11/MG_11_compass.png) (Compass) — painted PNGs,
>   dark-ground ones on near-black tiles, only Constellation stays inline SVG
> - Workbench backdrop: [`WorkbenchBG.png`](../../../src/assets/M11/WorkbenchBG.png) (painted desk scene)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m11`, `MG11`)
>
> - 2026-10-12 AdvaitZeroSix — start overlay now shows on first load (it was skipped because the loader always
>   opens the backend session first; only a saved board skips it); Play Again removed (one attempt per game);
>   the end card waits for the Compass discovery reveal to close, then auto-advances after 8s or on Continue;
>   a timeout reads "Out of time"; a lost heart shows a visible "Wrong mixture — a heart is lost (n left)"
>   toast; start card and instructions state the 10-minute limit; Instructions button is reachable by screen
>   readers.
> - 2026-10-07 — recipe chain cut to 6 discoveries (Light+Energy→Firefly, Stone+Star→Lantern, Light+Star→Telescope,
>   Lantern+Star→Navigation, Star+Telescope→Constellation, Telescope+Energy→Compass); Crystal, Spark, Lighthouse,
>   Stargazer removed from code (PNG files left on disk, unreferenced).
> - 2026-10-07 — Workbench title in a black-text pop-out plaque; `=` result slot no longer previews the last
>   discovery and only the whispered element can be created (out-of-order recipes cost a heart).
> - 2026-10-07 — three lives (`MAX_LIVES = 3`); Workbench title nudged up in black; specimen box recoloured to
>   matching desk-parchment tones.
> - 2026-10-07 — workbench uses painted `WorkbenchBG.png` desk scene (procedural paper/dressing removed, title pinned
>   to the top with slots centred below).
> - 2026-10-07 — Instructions button top-left on the beam bar with a sealed-letter rules overlay (Esc closes);
>   Workbench title enlarged and centred with flanking rules.
> - 2026-10-07 — Spark switched to painted PNG asset (object-contain, near-black tile); Constellation is the last
>   remaining inline SVG.
> - 2026-10-07 — Light, Energy, Crystal, Lantern, Lighthouse, Telescope, Compass switched to painted PNG assets
>   (object-contain, near-black tiles); Spark and Constellation remain inline SVG.
> - 2026-10-05 — specimen box wood brightened a touch.
> - 2026-10-05 — Star, Stargazer, Navigation use painted PNG assets (dark tiles for the black-ground ones).
> - 2026-10-05 — Stone and Firefly use painted PNG assets on dark specimen tiles; rest stays inline SVG.
> - 2026-10-05 — native HTML5 drag and drop: sidebar tiles onto slots/bench, rearrange between slots, drag back
>   to the box to remove; drop targets glow, interaction locked during the reveal.
> - 2026-10-05 — removed the Greek key frame asset and its workbench layer entirely.
> - 2026-10-05 — hearts true-centered via 3-column beam grid; Workbench heading enlarged.
> - 2026-10-05 — hearts enlarged and centered with a bolder bounce; Elements title plate removed.
> - 2026-10-05 — whisper note restyled as aged paper (grain filter, burnt-edge vignette); removed the empty
>   result-slot placeholder text.
> - 2026-10-05 — Greek key frame asset placed around the workbench center, dyed brown via CSS mask.
> - 2026-10-05 — specimen list gets a brass-on-dark-wood scrollbar; Tip line and visible message strip removed
>   (message kept as a screen-reader-only live region).
> - 2026-10-05 — paper pushed much further: heavier blotches/grain, torn deckled edge, fold creases,
>   age-stain blooms; element tiles aged down hard (`sepia` + heavy desaturation).
> - 2026-10-05 — workbench paper texture deepened (aged blotches, laid fiber lines, stronger grain, second
>   coffee-ring stain); removed the four corner instruments (alembic, magnifier, candle, pocket watch) and their
>   GSAP tweens.
> - 2026-10-05 — header cleanup: no top Restart button, `4/14 elements found` script top-right, bouncing hearts
>   (idle bounce + beat-pulse on heart loss); removed the specimen-box tip line; workbench title, Combine/Clear
> buttons, and whisper note are text-only (icons kept on hearts and overlays).
> - 2026-10-05 — vintage workshop theme: wooden specimen box (grain via inline `feTurbulence`, plank seams,
>   brass corners, brass title plate), aged-paper workbench (paper grain, burnt-edge vignette, coffee ring) with
>   brass instruments (alembic, magnifier, flickering candle, pocket watch), parchment overlays sealed with wax,
>   serif type, candlelit ambient.
> - 2026-10-05 — removed the `lucide-react` dependency from M11 (local `MiniIcon` inline SVGs), added a GSAP
>   cinematic layer (twinkling starfield, drifting nebula blobs, orbiting rings, rising embers, tile stagger,
>   result pop, workbench shake, win confetti) with `prefers-reduced-motion` fallback; fixed input behind the
>   popup, attempts counting, flash-timer cleanup, message wrapping, and non-focusable empty slots.
> - 2026-10-04 — fixed viewport (no page scroll; sidebar list scrolls), cinematic full-screen discovery reveal,
>   ancient time-travel styling.
> - 2026-10-04 — full-screen large layout, solid colors only (no gradients).
> - 2026-10-04 — centered black-and-gold layout, removed page header and chain list, whisper is the only hint,
>   success popup auto-vanishes.
> - 2026-10-04 — created the local M11 frontend prototype (5 lives, sidebar + workbench, inline SVG art).

---

## 1. Overview

`M11` is a React + Tailwind + GSAP discovery minigame dressed as a vintage alchemist's workshop: a wooden specimen
box of element drawers on the left (inline-SVG wood grain, plank seams, brass corners, brass-trimmed scrollbar)
and an aged-paper workbench on the right (layered paper grain with blotches, laid fibers, coffee-ring stains,
burnt-edge vignette, torn deckled edge, fold creases).
The player owns a palette of elements (specimen box) and a two-slot workbench. Picking two discovered elements
and pressing Combine either unlocks the next element in the fixed 6-step chain or costs one heart. Art is painted
PNGs for 9 of the 10 elements (only Constellation stays inline SVG, plus a local `MiniIcon` set and a
sealing-wax `WaxSeal` — no icon library, no emoji, no separate CSS). Wood and paper textures are `feTurbulence`
SVG filters over solid base colors. Element tiles are aged down with sepia + desaturation. Type is serif for that
old-journal feel. The beam header holds bouncing hearts (true-centered), an Instructions button top-left, and an `n/10 elements found` script; the workbench title, Combine/Clear buttons, and whisper note are text-only. Candlelit motion (warm dust, ember glow,
faint chart rings) runs on GSAP transform/opacity tweens; success, failure, and victory moments get their own GSAP
feedback (tile stagger, result pop, workbench shake, gold/copper/parchment confetti). All motion is skipped
when `prefers-reduced-motion` is set.

## 2. Working principle

### 2.1 Controls

- **Mouse or touch:** click a sidebar element to place it in the first free workbench slot; click a filled slot to
  remove it. Combine and Clear buttons drive the action.
- **Drag and drop (mouse):** drag a sidebar element onto either workbench slot (or anywhere on the bench for the
  first free slot); drag a placed element to the other slot to move it, or back to the specimen box to lift it
  off. Dropping is disabled while the discovery reveal is open. Touch devices use tap (HTML5 drag has no touch
  support).
- **Keyboard:** `Enter` combines, `Esc` clears the workbench.

### 2.2 Elements and recipes

Starters: Stone, Light, Energy, Star. Linear chain of 6 recipes (order-insensitive):

| # | Inputs | Result |
|---|---|---|
| 1 | Light + Energy | Firefly |
| 2 | Stone + Star | Lantern |
| 3 | Light + Star | Telescope |
| 4 | Lantern + Star | Navigation |
| 5 | Star + Telescope | Constellation |
| 6 | Telescope + Energy | Celestial Compass |

Each new discovery fires a cinematic full-screen reveal — letterbox bars, expanding golden rings, a slow orbiting
ring, embers, the element's art, name and flavor line — that auto-vanishes after ~4.5s (click to skip); it renders
above even the victory screen. Nothing about the success persists afterwards. The result slot right of the `=`
stays empty — it only reads "Awaits the whispered element". The prominent "whisper across time"
line under the workbench shows only the flavor text of the next undiscovered step — it is the player's only hint
and never names the required inputs. Only the whispered element can be born: combining any other pair costs a heart,
even a true recipe attempted out of order. There is no discovery-chain checklist UI. The page itself never scrolls
(`h-svh overflow-hidden`); only the sidebar element list scrolls internally.

### 2.3 Lives and outcomes

- New game starts with **3 hearts** (`MAX_LIVES`), rendered with the local `HeartIcon`.
- Combining a pair with **no recipe** (or a true recipe out of order) removes exactly one heart, clears the
  slots and shows a "Wrong mixture — a heart is lost (n left)" toast. At 0 hearts the game is `lost`
  ("Out of hearts").
- The session timer (10 minutes, top right) running out also loses the game ("Out of time").
- Combining a pair whose result is **already discovered** announces a message (screen-reader live region) but
  costs no heart.
- Discovering the **Celestial Compass** sets `won`; Continue calls `onComplete(true)`.
- On the standalone `/m11` route (no `onComplete`), Continue shows a temporary integration message instead.
- There is no Play Again or restart: the server records one attempt. The end card offers Continue and
  auto-advances after 8s; after the final discovery that countdown starts only once the Compass reveal closes.
- The start overlay shows on first load. It is skipped only when a saved board exists (Start already pressed
  in this tab), since the loader always opens the backend session before the game mounts.
- Input is locked while the discovery popup is open (`Enter`/`Space`/`Esc`/click dismisses it first), so a
  fast second Combine can never overwrite an unseen discovery.

### 2.4 State summary

| State | Purpose |
|---|---|
| `status` | `ready`, `playing`, `won`, or `lost` |
| `livesRemaining` | hearts left, from three to zero |
| `discovered` | element IDs in discovery order |
| `slots` | up to two placed element IDs |
| `message` | contextual result / instruction line (screen-reader-only live region) |
| `popup` | transient success card, auto-cleared after ~4.5s (`role="dialog"`, `Esc` dismisses) |
| `attempts` | total Combine presses with two slots filled |
| `continueMessage` | standalone-route placeholder for story integration |

There is no score, currency, backend request, or reward calculation in this prototype.

## 3. Notes / gotchas

- Recipe lookup is order-insensitive via a sorted `a+b` key in `RECIPES`.
- Undiscovered elements render as locked `?` tiles so the sidebar always shows 14 slots.
- Empty workbench slots are non-focusable `div`s; only filled slots are buttons.
- The workbench column scrolls internally on short viewports; the page itself never scrolls.
- Direct testing is available at `/m11`; story use requires an `MG11` story node to invoke the registered component.
