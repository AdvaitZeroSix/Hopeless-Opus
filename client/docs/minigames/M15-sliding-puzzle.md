# M15 — Sliding Puzzle (The Sacred Symbols)

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-17
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A 3 × 3 sliding-tile puzzle set on a desk. The player opens a
> drawer to find a parchment pairing each of eight symbols with a number, then
> slides the symbol tiles into order 1–8 with the gap bottom-right. A 5-minute
> countdown starts on the first move. Win or lose, the player can then read the
> Old Woman's Letter, a full-screen flipbook.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M15.jsx`](../../src/minigames/M15.jsx)
> - Assets: [`client/src/assets/M15/`](../../src/assets/M15/) (`1.png`–`8.png` tiles, `overall setting.png`,
>   `drawer open.png`, `symbolsWcorrespondingNos.png`, `empty top w symbols sheet.png`, `final solution.png`);
>   letter pages in [`client/src/assets/Old Woman Letter/`](../../src/assets/Old%20Woman%20Letter/)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG15`, `/m15`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — a new tab or restarted browser now resumes the running timer (server `begunAt`) instead of dropping back to the drawer intro and a full clock; `sessionStorage` still restores the board on a plain reload.
> - 2026-10-10 AdvaitZeroSix — replaced the generic project README text with a proper game reference
>   (scenes, controls, shuffle, timer, outcome); kept the letter section.
> - sparrow7559 — added the Old Woman's Letter flipbook to both the win and lose endings; full-screen book
>   with a swaying page turn.

---

## 1. Overview

Default export `M15`. `scene` moves through three screens:

1. **`intro`** — `overall setting.png`, a desk with a closed drawer. Click the
   drawer (or focus it and press Enter / Space) to open it.
2. **`drawer`** — `drawer open.png` with the code parchment
   (`symbolsWcorrespondingNos.png`), which shows each symbol with its number.
   **CONTINUE TO PUZZLE** moves on.
3. **`puzzle`** — the board on `empty top w symbols sheet.png`, a
   **TIME REMAINING** HUD and an **Instructions** button. The instructions
   panel also shows the goal layout ("SOLVE IT LIKE THIS").

## 2. Controls

- **Click / tap** a tile next to the gap to slide it in.
- **Arrow keys** slide the tile next to the gap: ↑ moves the tile below the gap
  up, ↓ the tile above it down, ← the tile to the right of it left, → the tile
  to the left of it right.
- **Instructions** opens the goal layout (click outside or the close button to
  dismiss).
- Endings: **READ THE LETTER**, and **CONTINUE** (in the story) or
  **PLAY AGAIN / TRY AGAIN** (standalone).

## 3. Working principle

### 3.1 Board

- `board` is 9 numbers, row-major; `0` is the gap. `SOLVED = [1, 2, 3, 4, 5,
  6, 7, 8, 0]`.
- `shuffleBoard()` starts from solved and makes 180 random legal slides, never
  undoing the previous one, so every board is solvable. A board that ends up
  solved is shuffled again.
- `moveTile(index)` swaps the tile with the gap if they are neighbours
  (`getNeighbors`) and checks `isSolved`.

### 3.2 Timer

- `FIVE_MINUTES = 300`. The countdown only starts on the **first move**
  (`started`), and only ticks in the `puzzle` scene before the game ends.
- Reaching 0 sets `gameOver` and shows **TIME HAS EXPIRED**.

### 3.3 Outcome

- Solved → the win panel (time remaining, **READ THE LETTER**,
  **CONTINUE**).
- Time up → the lose panel (**READ THE LETTER**, **CONTINUE**).
- In the story, **CONTINUE** calls `onComplete(won)`. Finishing the letter also
  calls `onComplete(completed)`. Standalone, the button resets with a fresh
  shuffle.
- There is no `useMinigameOutcome` call; the player chooses when to continue.

### 3.4 State summary

| State | Purpose |
|---|---|
| `scene` | `intro` / `drawer` / `puzzle` |
| `showParchment`, `showInstructions` | parchment and instructions overlays |
| `board` | tile order, `0` = gap |
| `timeLeft`, `started` | countdown, first-move flag |
| `completed`, `gameOver` | win / time-up flags |
| `showLetter` | letter flipbook open |

## 4. Ending — the Old Woman's Letter

Both end states (puzzle solved and timer expired) offer a **READ THE LETTER**
button next to the replay button. It opens a two-page flipbook over the whole
screen, showing the 18 pages in `src/assets/Old Woman Letter/` (`1.png`–`18.png`,
loaded with `import.meta.glob` and sorted numerically).

* The book fills the whole viewport; the two facing pages are anchored to the
  centre so their inner edges meet at the binding.
* A hand-laced long-stitch binding sits in the gutter (`Binding`): twelve thin
  cords drawn in CSS, jittered by a sine so no two match. Its height follows the
  page the browser actually renders. The page images vary from 1.09 to 2.08 in
  aspect, so each `Page` reports its natural ratio and the lacing is sized to the
  shorter of the two facing pages rather than to the viewport.
* `←` / `→` or the on-screen **PREVIOUS** / **NEXT** buttons turn the pages.
  The turn is a 1100 ms CSS `rotateY` page-flip around the spine (`FLIP_MS`
  sets the duration). `m15-page-sway` lifts, bends and settles the sheet, and
  `m15-page-shade` rakes a shadow across it mid-turn.
* **NEXT** (or `→`) on the last spread ends the minigame: it calls
  `onComplete(won)`, so the story moves on to the node that result earns. There
  is no close button; `Escape` only returns to the end screen.
* The puzzle's own arrow-key handler is inert once the game has ended, so there
  is no key conflict.

Implemented by the `LetterBook` component in `M15.jsx`.

## 5. Notes / gotchas

- Tiles are symbol images, so the numbers 1–8 only appear on the drawer
  parchment and in the Instructions goal layout, not on the tiles.
- `final solution.png` in the assets folder shows the finished board.
