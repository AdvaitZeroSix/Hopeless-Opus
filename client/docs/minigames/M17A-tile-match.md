# M17A — Tile Match

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-17
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A 3 × 3 edge-matching tile puzzle. Nine painted tiles start
> shuffled in a tray; the player drags them onto the board so every pair of
> touching edges shows the same symbol and colour. Tiles cannot be rotated. A
> 10-minute countdown starts when the instructions are dismissed.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M17A.jsx`](../../src/minigames/M17A.jsx)
> - Assets: [`client/src/assets/M17A/`](../../src/assets/M17A/) (`tile1`–`tile9.png`, `background.png`, `instructions.png`)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG17A`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — win and time-out now show the shared `MinigameEndCard` ("The Way Is Open" / "Time's Up") instead of only a status line.
> - 2026-10-10 AdvaitZeroSix — moved to the doc template; fixed the source path (was the non-existent
>   `M17A/TileMatchGame.jsx`); corrected the timer (Instructions does not pause it), Reset (reshuffles only)
>   and the win check (exact positions).

---

## 1. Overview

Default export `TileMatchGame`. One screen: a timer bar with **Instructions**
and **Reset**, then two 3 × 3 grids side by side — **Board** (left) and
**Tiles** (the tray, right) — and a status line. The instructions image
(`instructions.png`) pops up on load.

## 2. Controls

- **Drag and drop** (mouse or touch, pointer events): drag a tile from the tray
  to the board, from the board back to the tray, or between board cells.
  Dropping onto an occupied cell **swaps** the two tiles.
- **Got it** (hotspot on the instructions image): closes the instructions. The
  first close starts the game. **Escape** also closes.
- **Instructions**: reopens the image.
- **Reset**: reshuffles all tiles back into the tray (only while running).
- Tiles cannot be rotated.

## 3. Working principle

### 3.1 Slots

`slots` is an 18-entry array: indices 0–8 are the board (row-major), 9–17 are
the tray. `freshSlots()` puts all nine tile ids in the tray in a random order
(never the solved order) and leaves the board empty. Every drop is a swap of
two slot indices.

### 3.2 Dragging

`useTileDrag` uses pointer events. A "ghost" copy of the tile follows the
pointer through a `requestAnimationFrame` transform, portalled to
`document.body`, so React only re-renders when the hovered slot changes. The
drop target is the slot under the pointer on release.

### 3.3 Win condition

`isSolved(slots)` checks the board against the fixed `SOLUTION`, row-major:

```
tile1 tile5 tile6
tile8 tile4 tile7
tile2 tile3 tile9
```

That is the only layout where every touching edge matches. The game compares
**exact positions**; it does not test edges at runtime.

### 3.4 Timer and outcome

- `duration` defaults to 600 s. `useCountdown` ticks while `status ===
  "running"`. Reopening Instructions does **not** pause it.
- **Win:** `status = "won"`, `onWin({ timeLeft })`, then `onComplete(true)`
  after 1.2 s.
- **Lose:** time reaches 0 → `status = "lost"`, `onLose()`, then
  `onComplete(false)` after 1.2 s.
- Reset reshuffles the tiles but does not reset the timer.

### 3.5 State summary

| State | Purpose |
|---|---|
| `slots` | 18 slot contents (board 0–8, tray 9–17) |
| `status` | `idle` → `running` → `won` / `lost` |
| `showHelp` | instructions image open |
| `timeLeft` | countdown seconds (`useCountdown`) |
| `drag`, `over` | dragged tile + hovered slot (`useTileDrag`) |

## 4. Notes / gotchas

- Props: `duration`, `onWin`, `onLose`, `onComplete`, `className`.
- Tile size scales with both viewport width and height
  (`TILE_SIZE` clamp), so the board and tray always fit on screen.
- The "Got it" hotspot is a percentage box on the 1536 × 1024 instructions
  image (`GOT_IT_HOTSPOT`). Move it if that image changes.
