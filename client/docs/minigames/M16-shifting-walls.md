# M16 — Trial of Shifting Walls

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-10
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A matchstick-style puzzle in two chambers. Stone walls sit on a
> grid; the player moves a limited number of them (2 in chamber 1, 3 in
> chamber 2) to make the exact pattern of squares the riddle describes. One
> shared 2-minute timer covers both chambers, and the player gets two retries.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M16.jsx`](../../src/minigames/M16.jsx)
> - Assets: `M16_ASSETS` in [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js)
>   (`startScreen`, `background`, `wallTextureH`, `wallTextureV`, `loseVideo`)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG16`, `/m16`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version of this doc.

---

## 1. Overview

Default export `M16`. Flow:

1. **Briefing dialog** ("Trial Of Shifting Walls") with the rules and a 02:00
   time panel → **Continue**.
2. **Start screen** (full-bleed art) → **Start Game** starts the timer.
3. **Chamber 1**, then **Next** → **Chamber 2**.
4. **Solved!** card, **The Mechanism Jams** retry card, or the lose video.

## 2. Controls

- Click / tap a wall to lift it (it glows). Click it again to put it down.
- With a wall lifted, the empty grid slots show as dashed outlines. Click one
  to move the wall there. Each move uses one of the chamber's moves.
- **Instructions** reopens the rules (Escape or click outside to close).
- **Next** appears after chamber 1 is solved.
- **Play Again** appears on the retry card.

## 3. Working principle

### 3.1 Grid model

Each wall is a unit segment `{ o: 'H' | 'V', x, y }` on integer grid points: an
`H` wall spans `(x, y)`–`(x+1, y)` and a `V` wall spans `(x, y)`–`(x, y+1)`.
`generateSlots` lists every possible segment on a `cols × rows` grid. A
cell `(cx, cy)` is a complete square when its top, bottom, left and right walls
are all present (`countSquares`); complete squares glow.

### 3.2 Levels

| Chamber | Grid | Moves | Riddle | Walls |
|---|---|---|---|---|
| 1 | 3 × 2 | 2 | "Two barriers stray from their place, Two squares emerge in their space." | 8 walls → 2 separate squares |
| 2 | 3 × 3 | 3 | "Three walls wander, the pattern transforms, Three hidden boxes take their forms" | 12 walls (a `#` shape) → 3 squares touching only at corners |

Each level has an `initial` wall list and an exact `target` list.

### 3.3 Moves and solving

- `placeWall(slot)` replaces the lifted wall's position with the slot (a wall
  can change orientation), uses one move, and calls `resolveAfterMove`.
- **Solved** = every wall is on a target segment (same count as the target).
  Glowing squares alone are not enough; the layout must match `target`.
- If the move budget is used up without a match → `failed` ("Out of Moves").

### 3.4 Timer, retries and outcome

- `secondsRemaining` starts at 120 when **Start Game** is pressed and counts
  down across **both** chambers (it is not reset by **Next**).
- Out of moves, or time reaches 0 → the retry card shows if
  `retriesUsed < MAX_RETRIES` (2). **Play Again** resets the timer to 2:00 and
  restarts from **chamber 1**.
- A third failure → `finalGameOver`: the lose video plays full screen.
- `useMinigameOutcome(complete ? true : finalGameOver ? false : null, onComplete)`
  reports the result. `onSolved({ levelIndex })` also fires once on completion.

### 3.5 State summary

| State | Purpose |
|---|---|
| `levelIndex`, `segments` | current chamber and its wall positions |
| `selectedId` | lifted wall |
| `movesUsed` | moves spent in this chamber |
| `introPhase`, `hasStarted` | briefing → start screen → playing |
| `secondsRemaining` | shared 2-minute countdown |
| `levelSolved`, `complete`, `failed` | chamber solved / all solved / out of moves |
| `retriesUsed` | 0–2 retries spent |
| `message`, `instructionsOpen` | feedback text, rules overlay |

## 4. Notes / gotchas

- The timer keeps running while the chamber-1 "Next" button is waiting.
- Moving a wall that is already in its target position wastes a move — the
  budget is exactly the number of misplaced walls.
- `globalTimer`, when passed, is shown as an extra pill in the top bar.
