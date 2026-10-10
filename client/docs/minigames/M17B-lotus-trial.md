# M17B — The Lotus Trial

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-10
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A 7 × 7 "Queens"-style logic puzzle. The board is split into seven
> coloured realms. The player places seven lotuses so that every row, every
> column and every realm has exactly one, and no two lotuses touch (not even
> diagonally). There is no time limit and no lose state.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M17B.jsx`](../../src/minigames/M17B.jsx)
> - Assets: [`client/src/assets/M17B/`](../../src/assets/M17B/) (`M17B_background.png`, `M17B_board.png`,
>   `M17B_lotus.png`, `M17B_swords.png`)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js). **Note:** story node
>   `MG17A` (`/m17a`) loads this file, and `MG17B` loads `M17A.jsx` — see §4.
> - Related docs: [Minigame solutions](./SOLUTIONS.md), [M17A — Tile Match](./M17A-tile-match.md)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version of this doc.

---

## 1. Overview

Default export `M17B`. Two screens:

1. **Instructions** — "The Royal Archive · The Lotus Trial", the five rules and
   **✦ Enter the Trial ✦**.
2. **Game** — a count-up timer with **Reset**, the 7 × 7 board over
   `M17B_board.png`, and a completion bar.

The page locks `html` / `body` scrolling while mounted.

## 2. Controls

- Click / tap a cell to cycle it: **empty → crossed swords → lotus → empty**.
  The swords are just a note for "no lotus here" and have no effect on scoring.
- **Reset** clears the board, resets the timer and goes back to the
  instructions screen.

## 3. Working principle

### 3.1 Board

`board` is a 7 × 7 grid of realm letters:

```
P P P O O O O
P P P P B B O
P P P B B B O
P P G W B R O
P G G G R R O
P G G R R O O
P Y Y Y Y Y Y
```

P = purple, O = orange, B = blue, G = green, W = white (a single cell), R = red,
Y = yellow. `getCellBorders` draws thick borders where neighbouring cells are in
different realms.

### 3.2 Placement rule

Turning swords into a lotus calls `canPlaceLotus(row, col)`. It refuses (a red
**!** pops for 700 ms) if there is already a lotus in the same row, column or
realm, or in any of the 8 surrounding cells. So an illegal lotus can never be
on the board.

### 3.3 Win condition and outcome

- After each lotus is placed, `checkComplete` checks 7 lotuses, one per row,
  column and realm, none touching. Success sets `gameComplete`, stops the
  timer and shows "✦ The Seven Sacred Lotuses Have Been Restored ✦".
- With `onComplete`, the game calls `onComplete(true)` automatically after
  1.5 s, and the banner also has a **Continue →** button.
- The constant `solution` (the unique answer) is only used to add a faint gold
  inner border to correctly placed lotuses.
- There are no lives, no time limit and no failure path.

### 3.4 State summary

| State | Purpose |
|---|---|
| `cells` | 7 × 7 of `0` empty / `1` swords / `2` lotus |
| `gameStarted` | instructions dismissed |
| `elapsedTime` | count-up seconds |
| `gameComplete` | solved flag |
| `showInvalidPopup` | the red "!" warning |

## 4. Notes / gotchas

- **Swapped IDs:** `registry.js` maps `MG17A → M17B.jsx` (this game) and
  `MG17B → M17A.jsx` (the tile match). The `/m17a` route therefore shows the
  Lotus Trial. Check this is intended before renaming anything.
- Removing a lotus (third click) clears `gameComplete`, but by then the
  auto-continue timer may already have fired.
