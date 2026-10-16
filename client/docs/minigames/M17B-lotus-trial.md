# M17B — The Lotus Trial

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-17
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A 7 × 7 "Queens"-style logic puzzle. The board is split into seven
> coloured realms. The player places seven lotuses so that every row, every
> column and every realm has exactly one, and no two lotuses touch (not even
> diagonally). 5-minute timer; running out of time is a loss.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M17B.jsx`](../../src/minigames/M17B.jsx)
> - Assets: `M17B_background.png`, `M17B_board.png`, `M17B_lotus.png`,
>   `M17B_swords.png`, loaded from Cloudinary via
>   [`cloudinaryAssetMap.json`](../../src/story/cloudinaryAssetMap.json)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js)
>   (story node `MG17B`, route `/m17b`)
> - Server rules: `MG17B` in `server/config/minigameRules.js`
> - Related docs: [Minigame solutions](./SOLUTIONS.md), [M17A — Tile Match](./M17A-tile-match.md)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — win now shows the shared `MinigameEndCard` with Continue ("The Lotuses Bloom") and time-out shows "Time's Up"; time-out previously showed no message.
> - 2026-10-10 AdvaitZeroSix — first version of this doc.
> - 2026-10-16 Sarah Sharma — rewritten for the current game: Queens-style
>   controls (nothing is blocked), drag to paint swords, undo, server timer and
>   loss on timeout, corrected realm map, registry no longer swaps MG17A/MG17B.

---

## 1. Overview

Default export `M17B({ onComplete, session, onSessionUpdate })`. Two screens:

1. **Instructions** — "The Royal Archive · The Lotus Trial", the rules and
   **✦ Enter the Trial ✦**.
2. **Game** — a 5:00 countdown, **↶ Undo**, **Skip** and **Reset**, the 7 × 7
   board over `M17B_board.png`, and a completion bar.

The page locks `html` / `body` scrolling while mounted.

## 2. Controls

Played like LinkedIn Queens. **No move is ever blocked**; rule clashes are
shown on the board instead.

- **Tap** a cell (click, touch, or Enter / Space on a focused cell) to cycle
  it: **empty → crossed swords → lotus → empty**. Swords are only a note for
  "no lotus here".
- **Drag** to paint notes: starting on an empty cell lays swords on every
  empty cell crossed; starting on swords lifts them. A drag never places or
  removes a lotus, and a drag that starts on a lotus changes nothing.
  Fast drags fill every cell on the line between pointer events.
- **↶ Undo** reverts the last tap or the whole of the last drag (up to 100
  steps, saved with the board).
- **Reset** clears the board and undo history. It counts as a retry on the
  server (`/minigames/retry-reset`, no life deducted); the timer keeps running.
- **Skip** gives up the trial (allowed for `MG17B`).

## 3. Working principle

### 3.1 Board

`board` is a 7 × 7 grid of realm letters, matching `M17B_board.png`:

```
P P P O O O O
P P P P B B O
P P P B B B O
P P G W B R O
P G G G R R O
P G G R R R O
P Y Y Y Y Y Y
```

P = purple moon, O = tan sun, B = blue wave, G = green tree, W = fleur-de-lis
tile (a single cell), R = red peacock, Y = pink border. `getCellBorders` draws
thick borders where neighbouring cells are in different realms.

Cell `[5][5]` is part of the red peacock realm. An earlier version labelled it
tan sun, which made a lotus there count as the sun's.

### 3.2 Clashes

`findConflicts(cells)` checks every pair of lotuses. A pair clashes if the two
share a row, column or realm, or touch (including diagonally). Clashing
lotuses are drawn in red, and a row, column or realm holding two lotuses is
striped red. The scan is memoised on `cells`, so timer ticks don't repeat it.

### 3.3 Input handling

- Every tap arrives as the cell button's `click`, so mouse, touch and keyboard
  share one path (`handleCellClick` → `cycleCell`). Only a tap can place a
  lotus, so only a tap can complete the board.
- Pointer events handle drags only. `dragRef` holds one drag at a time, keyed
  by `pointerId`; a second finger is ignored until the first lifts.
- Once a drag crosses into another cell, the `click` the browser fires on
  release is suppressed, so it isn't counted as a tap on the starting cell.
- Every move, tap and undo is ignored once the board is `locked` (not started,
  solved, failed or skipped), including a drag already in progress when time
  runs out.

### 3.4 Timer, outcome and resume

- **Start** calls `beginMinigame`, which starts the server clock
  (`/minigames/begin`), so time spent on the instructions isn't counted. The
  countdown is derived from the server's `startedAt`.
- **Win:** after a tap, `isSolved` checks for 7 lotuses with no clashes, then
  posts `/minigames/complete` with `won: true` and shows
  "✦ The Seven Sacred Lotuses Have Been Restored ✦" with **Continue →**.
  Any arrangement that follows the rules wins; the board has more than one.
- **Loss:** when the timer reaches 0 the game posts the loss and locks the
  board.
- The outcome is reported to the story through `useMinigameOutcome`
  (`won`, `skipped`, `retries`, `timeTakenSeconds`).
- The board and undo history are saved in `sessionStorage`
  (`m17b_lotus_session`), so a reload resumes the same board. A returning
  player (server `begunAt` set, or a saved board) skips the instructions.

### 3.5 State summary

| State | Purpose |
|---|---|
| `cells` | 7 × 7 of `0` empty / `1` swords / `2` lotus |
| `history` | undo snapshots (max 100) |
| `gameStarted` | instructions dismissed |
| `timeLeft` / `timerDurationSeconds` | countdown, synced from the server |
| `gameComplete` / `failed` / `skipped` | end states; any of them locks the board |
| `retries` | resets, synced with the server |
| `dragRef` | the active drag (`pointerId`, start/last cell, mode, undo snapshot) |
| `suppressClickRef` | swallows the click that follows a drag |

## 4. Notes / gotchas

- The puzzle has more than one valid solution. The game checks the rules, not
  a fixed answer, so any of them wins.
