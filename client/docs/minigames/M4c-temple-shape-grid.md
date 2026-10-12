# M4c — Temple Shape Grid

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-13
> **Status**: Implemented (frontend prototype wired to `/m4c`)
> **Classification**: minigame reference
> **Summary**: A 6×6 temple puzzle built around a Latin-style shape grid. Players cycle editable cells until they match the hidden solution, while balancing three lives, two hints, a 15-minute timer, and a cinematic completion reveal.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M4c.jsx`](../../src/minigames/M4c.jsx)
> - Route: [`client/src/App.jsx`](../../src/App.jsx) (`/m4c`)
> - Related visual assets: [`client/src/assets/M4c/`](../../src/assets/M4c/)
>
> **Change log:**
> - 2026-10-13 AdvaitZeroSix — briefing now shows even though MinigameLoader
>   pre-creates the session (`hasStarted` follows `begunAt`); Start calls
>   `/minigames/begin` so the 4-minute timer starts there; endings are no longer
>   cut off (auto-advance fallback 20 s; the hallway Continue and the fail video
>   end report the result); symbols named by their pictures (sun, moon, star,
>   lotus, diamond, bow) in the text and aria labels; clashing cells get a red
>   outline; HUD lives use the shared `LifeHearts`.
> - 2026-09-14 Prasang Motwani — updated documentation to match the implemented game logic and UI flow.
> - 2026-09-09 sparrow7559 — first version.

---

## 1. Overview

`M4c` is the default-exported temple puzzle component. It renders a full-screen, atmospheric puzzle scene using a background image, a temple-style grid, and a layered intro flow before gameplay begins. The player interacts with a 6×6 board, where each cell cycles through six temple symbols until the board matches the accepted solution pattern.

The game includes:

- a briefing modal before start
- a live timer and HUD
- three lives and two hints
- row / column / region conflict detection
- a completion path reveal effect
- a fail video overlay when the game is lost
- `onComplete({ board })` callback support for future game integration

## 2. Working principle

### 2.1 The puzzle board

The puzzle is driven by a fixed set of constants:

- `SHAPES = ['CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON']`
- `CYCLE = [EMPTY, ...SHAPES]`
- `SOLUTION` — the accepted 6×6 layout that the player must reconstruct exactly
- `FIXED` — a set of pre-filled coordinates that cannot be edited
- `initialBoard()` — produces the playable board by blanking every non-fixed cell

The puzzle is not a normal Sudoku. It is a symbol-placement puzzle built around a fixed solution matrix. Each editable cell cycles to the next value in the `CYCLE` order. Because the values wrap around, a user can step through each symbol and return to empty.

### 2.2 Conflict detection

`collectConflicts(board)` builds a set of invalid cell keys by checking whether any value exceeds the allowed count inside each row, column, or 3×3 region.

The logic is intentionally strict:

- **Rows** — each value may only appear up to its allowed count in that row.
- **Columns** — same check repeated vertically.
- **Regions** — the board is divided into four 3×3 blocks, and each region is evaluated against `regionValueCounts` derived from `SOLUTION`.

This means the game distinguishes between:

- a board that is mechanically valid from a customs/rules standpoint
- a board that is actually the exact correct answer

The first is not enough to win; the second is required.

### 2.3 Game state and locking rules

The component keeps local state for all core gameplay values:

| State | Purpose |
|---|---|
| `board` | current 6×6 symbol grid |
| `lives` | starts at 3 and decreases on invalid submissions |
| `hints` | starts at 2 |
| `errors` | set of cells that were marked as conflicting |
| `hinted` | cells revealed via hint |
| `instructionsOpen` | toggles the instruction dialog |
| `hasStarted` | gates the timer and play state |
| `secondsRemaining` | 15-minute countdown |
| `complete` | success state |
| `message` | status line for the player |
| `hallwayMode` | intro / exit transition state |
| `pathRevealed` | whether the completion path animation is playing |
| `litPathCells` | cells currently highlighted in the win reveal |

The derived `locked` state is true when the puzzle is not started, the player has no lives left, the timer has ended, or the puzzle has been solved.

### 2.4 Gameplay flow

#### Start / briefing

On first render, `hasStarted` is `false` unless the server session has `begunAt` (or a board is saved), so the screen shows a temple briefing modal. It contains:

- a title: “Temple Challenge”
- a short story prompt
- the stat summary (`Lives: 3`, `Hints: 2`, `Time: 4:00`)
- a “Start Game” button

When the player clicks the button, `startGame()` calls `beginMinigame()` (`POST /minigames/begin`, which starts the server clock), marks the board as active and begins the Hallway transition state.

#### Hallway transition

The screen can display a `Hallway` overlay with a full-bleed temple hallway image and a “Next” button. This is used as atmospheric transition logic before or after the puzzle flow.

- `hallwayMode = 'enter'` — start sequence
- `hallwayMode = 'exit'` — exit sequence / fade out
- `hallwayMode = 'none'` — hidden

The exit flow triggers `onComplete?.({ board })` when the player continues from the hallway overlay.

#### Cell interaction

`cycleCell(row, col)` handles a click on an editable cell:

- returns immediately for fixed cells, a locked board, or completed game state
- advances the object to the next symbol in `CYCLE`
- clears the cell from the error and hint tracking sets
- resets the message text

This is a very low-friction interaction model: tap or click a cell repeatedly until it becomes the intended value.

#### Submit logic

`submit()` performs the core validation sequence:

1. Evaluate `collectConflicts(board)`.
2. If conflicts exist, mark the cells red and reduce `lives` by 1.
3. If any cells are still empty, show a board-incomplete message.
4. If the board is valid and full, but it does not exactly match `SOLUTION`, show the “valid but not match” message.
5. If it exactly matches `SOLUTION`, set `complete = true`, reveal the path animation, and emit `onComplete({ board })`.

This creates a clear distinction between rule compliance and puzzle success.

#### Hint system

`hint()` only works if the puzzle is not locked and hints remain available. The function:

- scans all editable cells
- chooses the first empty cell if available
- otherwise picks the first editable non-matching cell
- places the correct `SOLUTION` value into that slot
- decrements `hints`
- marks the cell as hinted
- removes it from the error set

This keeps the puzzle fair while still giving a direct route to the accepted answer when careful play fails.

### 2.5 Win / loss states

The game has several end states:

- **Time up** — `secondsRemaining === 0` and `hasStarted` is true. Shows “Time's Up” in a red alert panel.
- **Out of lives** — `lives === 0`. Shows “Out of Lives” in a red alert panel.
- **Completed** — exact board match triggers the success state and a glowing path reveal.
- **Fail video overlay** — when the player loses, the 10-second fail video plays full-screen; it reports the loss when it ends or when Continue is pressed. `useMinigameOutcome` uses a 20 s fallback (`ENDING_FALLBACK_MS`) so neither ending is cut off.

The successful completion is not just a message. It also triggers a reveal sequence: `REVEAL_PATH` is a list of board keys whose highlight animates one by one using `setTimeout`, creating a visual “temple path” completion effect.

### 2.6 Scoring and integration

There is currently no point-score system. The effective game economy is:

- 3 lives
- 2 hints
- 15-minute time limit

The actual “reward” is solving the board and firing the callback `onComplete({ board })`, which leaves the solution payload ready for a future session or backend integration.

## 3. Notes / gotchas

- The board requires an exact match to `SOLUTION`; a valid but different arrangement is rejected.
- The instructions modal currently contains placeholder copy: “Instructions to be added”.
- The intro and instructions screens are local UI overlays only; they are not connected to a global quest system yet.
- The reveal animation is derived from a hard-coded path array (`REVEAL_PATH`), so the visual success sequence is fixed to that exact route.
- The component uses a mix of image-based assets and inline Tailwind styling, which makes it visually rich but dependent on the provided asset files being present in `client/src/assets/M4c/`.
- The game route is active in `App.jsx` at `/m4c`, so it is reachable during local development without any manual import path workaround.
