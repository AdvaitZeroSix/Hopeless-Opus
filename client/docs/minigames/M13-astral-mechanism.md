# M13 — The Astral Mechanism

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-13
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A three-stage restoration puzzle. Stage 1 shines a blue light to
> reveal a hidden blueprint. Stage 2 places magnetic rings of strength 2/3/5/7
> on the five petals of a lotus box. Stage 3 fits 11 gears onto their nodes in a
> gear box. Short videos play between stages. A 15-minute server-backed timer
> runs across all stages; running out is a loss.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M13.jsx`](../../src/minigames/M13.jsx)
> - Assets: `M13_ASSETS` in [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js) (all Cloudinary, videos included)
> - Public instructions page: `M13Instructions` named export in [`client/src/minigames/M13.jsx`](../../src/minigames/M13.jsx) (`/m13-instructions`, wired in [`client/src/App.jsx`](../../src/App.jsx))
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG13`, `/m13`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version of this doc.
> - 2026-10-13 s4rah-101 — full-screen instructions screen + `/m13-instructions` route, new 6 + 5 gear tray, Reset Gears replaces Reset game, gears lock once solved; timer, outcome and assets sections brought in line with the code.

---

## 1. Overview

Default export `M13`. `stage` moves through:

`1` (blueprint) → `2` (magnets) → `"video"` (transition clip) → `3` (gears)
→ `"finalVideo"` → back to `3` with the win card shown.

Until this browser has saved progress (`m13_astral_session` in
`sessionStorage`) a full-screen instructions screen (`M13Instructions`)
appears before stage 1; **Start Game** dismisses it. Progress isn't saved while
it is open, so a reload shows it again. It can't key on `session.startedAt`:
the loader always POSTs `/start` first, so that is set even on a first visit. The same component is served publicly at
`/m13-instructions`, whose button opens `/m13` (sign-in still required). The
timer is server-authoritative, so it keeps running while the intro is open.

Every stage also has an **i** button (top right) that opens a "How to Play"
card for that stage (`STAGE_INSTRUCTIONS`).

## 2. Controls

| Stage | Controls |
|---|---|
| 1 | Click **Blue Light — Reveal Blueprint**, then **Continue to Magnetic Testing →** (enabled after 950 ms). |
| 2 | Click a magnetic ring on the table to pick it up (click again to drop it), then click a petal to place it. **View Blueprint** opens the blueprint full screen (Escape or click to close). |
| Videos | Play automatically (muted if autoplay with sound is blocked). **Skip →** jumps ahead. |
| 3 | Drag a gear from the tray onto a gold node, **or** click a gear then click a node. Drag or click-then-place a placed gear to move it; dropping on an occupied node swaps. Drag a gear off the nodes to send it back to the tray. **↻ Reset Gears** clears the board. |

## 3. Working principle

### 3.1 Stage 1 — the blueprint

Clicking the blue light cross-fades `stage1Background` into `stage1Revealed`
(the blueprint) over 950 ms. **View Blueprint** in stage 2 shows
`stage1Revealed`.

### 3.2 Stage 2 — the five-point lotus

- Eight rings (`MAGNETS`): two each of strength **2, 3, 5, 7**, shown on the
  table either side of the box (`TABLE_MAGNET_POSITIONS`). Each strength has
  its own sprite from `magnetsImage` (a 4-frame sheet).
- Five petals (`PETALS`): 1 top, 2 upper-left, 3 upper-right, 4 lower-left,
  5 lower-right.
- Placing a ring on a petal shows its field as concentric rings: more and wider
  rings for stronger magnets (2 → 2 rings, 3 → 4, 5 → 5, 7 → 7).
- Placing on an occupied petal replaces it; the old ring goes back to the table.
  A placed ring cannot be picked up again directly.
- `PETAL_SOLUTION = { 1: 7, 2: 3, 3: 5, 4: 2, 5: 3 }`. When all five petals
  are filled and match, "Configuration Matched" shows and after 1.5 s (or on
  **Continue to Gear Box →**) the transition video plays.

### 3.3 Stage 3 — the gear system

- 11 gear pieces (`GEAR_PIECES`, images `gear1`–`gear11`) start in a two-row
  tray: gears 1–6 on the top row, 7–11 on the bottom row.
- 11 nodes (`GEAR_NODES`) are positioned over the gear box art.
- `GEAR_NODE_SOLUTION` lists the accepted gear(s) per node. Nodes 3 and 5 both
  accept `gear-split-4` / `gear-split-5` (gear6 / gear7, near-identical), in
  either order.
- `placeGearOnNode` moves or swaps gears and checks `isWinningGearArrangement`
  straight away. A second `useEffect` repeats the check as a safety net.
- The timer sits top left; **↻ Reset Gears** (top right) clears the board only,
  not the timer.
- On a full match, `gearComplete` is set, the tray and nodes lock, and after
  1.5 s the final video plays. When it ends (or is skipped) the animated
  **Restored** victory screen (`M13Victory`, GSAP) appears.

### 3.4 Outcome

- 15-minute timer (`DEFAULT_DURATION`, or the server's `timerSeconds`),
  derived from the session's `startedAt` so reloads can't reset it. No lives,
  hints or wrong-answer penalties.
- Timer expiry sets `lost`, POSTs `/minigames/complete` with `won: false`, and
  shows **Time Expired** with **Try Again**.
- **Continue →** on the victory screen sets `won`, which POSTs
  `/minigames/complete` with `won: true`; `useMinigameOutcome` then hands the
  outcome to `onComplete`.
- Progress (stage, placements) is saved to `sessionStorage`
  (`m13_astral_session`) and restored on reload.

### 3.5 State summary

| State | Purpose |
|---|---|
| `stage` | `1`, `2`, `"video"`, `3`, `"finalVideo"` |
| `blueLightOn`, `stage1ReadyToContinue` | stage 1 reveal + delayed continue |
| `selectedMagnet`, `placedMagnets`, `magnetComplete` | stage 2 |
| `selectedGear`, `placedGears`, `gearComplete` | stage 3 (`placedGears` = `{ nodeId: gearId }`) |
| `finalVideoPlayed` | shows the win card after the final video |

## 4. Notes / gotchas

- The transition video keys in `minigameAssets.js` contain spaces and
  brackets; keep them exact.
- `resetGame` (from **Try Again**) resets the local clock display, but the
  server's `startedAt` is unchanged, so the real deadline does not move.
