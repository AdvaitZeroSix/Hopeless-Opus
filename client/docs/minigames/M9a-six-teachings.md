# M9a — The Six Teachings

> **Author**: sparrow7559
> **Date modified**: 2026-10-13
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A three-life logic puzzle where players choose three of six
> principle cards, reveal their teachings, and identify the principles that make
> the four true and two false statements logically consistent.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9a.jsx`](../../src/minigames/M9a.jsx)
> - Direct route registry: `client/src/minigames/registry.js` (`/m9a`)
>
> **Change log:**
> - 2026-10-13 Sasha Makam (`sashamakam`) — removed Read Again/Try Again from all ending screens; Continue retains the existing story flow after a win or loss.
> - 2026-10-12 Sasha Makam (`sashamakam`) — made Check clickable without opening teachings; incomplete selections show a reminder without losing a life, and repeated submissions remain guarded until Redo or the current request finishes.
> - 2026-10-11 Sasha Makam (`sashamakam`) — added three fixed card-pair nodes with exclusive two-teaching reveals, GSAP sequenced 3D flips and pointer tilt, persistent reading progress, and artwork-only chosen cards.
> - 2026-10-11 Sasha Makam (`sashamakam`) — removed the visible minigame label and game title from the opening instructions panel, retaining a screen-reader heading.
> - 2026-10-08 sparrow7559 — enlarged the gameplay prompt, cards, answer frame, status text, and controls; narrow screens now use a three-by-two source-card grid so the artwork stays readable while the full game remains within one viewport.
> - 2026-10-08 sparrow7559 — rebuilt the gameplay screen as three balanced sections, separated the corner HUD controls from the puzzle content, removed the redundant gameplay title, and resized revealed-card names and teachings to remain inside every card.
> - 2026-10-07 sparrow7559 — stopped rendering teaching text behind source cards so hovering cannot expose mirrored text.
> - 2026-10-07 sparrow7559 — added a top-right instructions icon that opens a compact in-game instructions panel without changing the one-viewport layout.
> - 2026-10-07 sparrow7559 — compacted the gameplay board so the prompt, six source cards, answer frame, feedback, and controls remain inside one viewport without page scrolling.
> - 2026-10-05 sparrow7559 — renamed the fourth principle to Power, allowed immediate chosen-card reveals, and applied the supplied tarot, wood, frame, and panel artwork.
> - 2026-10-03 sparrow7559 — kept revealed chosen cards face-up while hovered by removing the conflicting 3D hover filter.
> - 2026-09-18 sparrow7559 — registered `/m9a` through the current lazy-loaded minigame registry.
> - 2026-09-16 sparrow7559 — moved styling into JSX Tailwind utilities and made card reveals persistent.
> - 2026-09-16 sparrow7559 — first version.

---

## 1. Overview

The opening instructions panel omits the visible minigame label and title; it retains an accessible Instructions heading.

M9a begins with a dedicated instructions panel and then opens a card-based logic
trial. Six cards represent Knowledge, Time, Destiny, Power, Material, and Chaos.
The player must place exactly three cards in the answer box and check the
selected combination. Opening the teachings is optional, not a submission requirement.

The story node `2_MG9A` and direct route `/m9a` mount this game through the minigame loader. The loader starts the authenticated server session. M9a reads its clock and lives, records retries and outcomes through the shared API, and reports completion to its parent.

## 2. Controls and working principle

### 2.1 Controls and card-pair nodes

The top bank always contains six cards in three fixed pairs:

| Node | Cards immediately before it |
|---|---|
| I | Time, Knowledge |
| II | Material, Chaos |
| III | Power, Destiny |

- **Node buttons:** click, tap, or activate with Enter/Space to reveal the preceding two teachings. Opening another node closes the previous pair first. Pressing the active node closes it. At most two teachings are rendered, including during rapid switching.
- **Choosing cards:** drag a top card into the answer box, or click/tap it to place it immediately. Chosen cards stay in the top bank with a check marker; duplicate choices are ignored and there are three answer slots.
- **Chosen cards:** display the principle artwork only and cannot flip, so they never reveal additional teachings.
- **Reading progress:** opening a node marks its pair as read. Closing a node retains that history. This is informational only; Check never requires a card or node to have been opened.
- **Check:** always clickable. With fewer than three cards, it asks for a complete selection without spending a life. With three cards, it checks the answer regardless of reading history. Pending requests cannot submit twice.
- **Redo:** clears the selection and wrong-answer lock without consuming a life. The open node and reading history remain available. Beginning a new trial clears both.
- **Instructions icon:** opens the compact rules panel without resetting the current selection or reading progress.

Card pairs are arranged in one row on wider screens and stacked vertically on phones. Narrow screens can scroll to retain readable teaching text and reachable controls.

### GSAP presentation

GSAP sequences the old pair's closing turn before the new pair's staggered 180-degree opening turn. The cards use separate 3D flip and pointer-tilt layers, a light reflection, deeper shadows, selected markers, and an illuminated active node. Entrance and placement animations ease cards and sections into view. Reduced-motion preferences remove entrance and animated flips and disable pointer tilt. Animation handles are cleaned up when cards or the bank unmount.

### 2.2 Content data

| Card | Teaching |
|---|---|
| I — Knowledge | Exactly one of Power, Knowledge and Time is true. |
| II — Time | Exactly two of Material, Time and Knowledge are true. |
| III — Destiny | Material and Knowledge share the same truth. |
| IV — Power | Exactly one of Material, Time and Chaos is true. |
| V — Material | Time and Chaos share the same truth. |
| VI — Chaos | Knowledge, Destiny and Power are all true. |

Teachings I and VI are false; II–V are true. Solving those constraints makes
Knowledge, Power, and Material the three true principles and therefore the
winning card set.

### 2.3 State and attempts

`M9a` keeps these local state values:

| State | Purpose |
|---|---|
| `screen` | `instructions`, `game`, `solved`, or `gameover` |
| `lives` | Starts at 3; one is removed after each wrong check |
| `selected` | Ordered IDs of the cards in the three answer slots |
| `activePair` | One open top-card pair (0–2), or null when all are closed |
| `readCards` | IDs of principles whose teachings have been opened through a node |
| `attemptLocked` | Prevents checking the same wrong set repeatedly before Redo |
| `dragGhost` | Pointer position and card ID for mouse/touch drag feedback |

The Check control compares the three selected IDs with `WINNING_PRINCIPLES`.
Order does not matter. A correct set opens the solved screen. A wrong set removes
one life and locks further submissions until Redo; Check stays clickable and explains the lock. The third wrong answer opens Game Over.
Winning and Game Over screens offer Continue only, with no replay or restart option.

### 2.4 Timer, scoring, and persistence

The countdown is derived from the backend session's `startedAt` and `timerSeconds`. Lives and retries are synchronized from the backend, and wrong checks use `/minigames/retry-reset`. Completion is recorded through `/minigames/complete`; points are computed by the server. Expiry opens the game-over screen.

The local session stores `started`, `selected`, `readCards`, and `activePair` in sessionStorage. Reload restores the puzzle interaction while the clock continues from the server session. A new trial resets local reading and selection; Redo resets selection only.

## 3. Notes / gotchas

- Only the active top pair contains teaching text. Chosen cards never expose a teaching. Check evaluates only the selected principles, not reading history or visible backs.
- M9a is styled entirely with Tailwind utility classes inside `M9a.jsx`; it has
  no separate stylesheet.
- The desktop gameplay screen fits the three pairs, answer frame, and controls in one viewport. On narrow screens, pairs stack and the page can scroll. Lives stay in the upper-left corner and instructions in the upper-right.
- Artwork lives in `client/src/assets/M9A/`: the wood texture is the page
  background, the named tarot art supplies the six card faces, the blank tarot
  is the teaching side, the three-slot frame is the answer box, and the ornate
  panel frames the instruction and ending screens.
- The selected set stays visible after a wrong check so the player can review it;
  Redo is required before another attempt.
- Pointer dragging uses capture and `document.elementFromPoint` so the same path
  works for mouse, pen, and touch. The direct tap/click fallback remains
  available when a browser or assistive technology does not support that gesture.
