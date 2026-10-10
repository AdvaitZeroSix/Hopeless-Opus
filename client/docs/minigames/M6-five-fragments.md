# M6 — The Five Fragments (Reconstruct the Lotus)

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-10
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A jigsaw-style reconstruction. Five broken fragments of a carved
> lotus sit in a side panel; the player drags (or clicks then places) each one
> onto the lotus silhouette. A fragment only sticks when it is dropped close to
> its true spot. All five placed → the full lotus fades in and the game is won.
> There is no lose state.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M6.jsx`](../../src/minigames/M6.jsx)
> - Assets: `M6_ASSETS` in [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js)
>   (`backgroundImage`, `mainImage` = the whole lotus, `fragments[1..5]`)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG6`, `/m6`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version of this doc.

---

## 1. Overview

Default export `App` (registered as `MG6`). Three screens, held in `screen`:

1. **`landing`** — title "Reconstruct the Lotus", a four-line verse, and a
   **Begin the Reconstruction** button.
2. **`game`** — the background with a ghost outline of the lotus, a
   **Fragments** panel on the right, a time / moves header and a footer
   counter (`n / 5 RESTORED`).
3. **`win`** — "The Lotus is Whole." with time, moves, 5/5 fragments and 100 %,
   plus **Continue**, **Reconstruct Again** and **Return to beginning**.

## 2. Controls

- **Drag and drop:** drag a fragment card from the panel and drop it on the
  lotus outline (HTML5 drag; a custom drag image of the fragment is used).
- **Click to place:** click a fragment card to select it, then click on the
  lotus where it belongs.
- **Reset** (bottom of the panel): clears every placed fragment, the move count
  and the timer.
- No keyboard controls in play mode.

## 3. Working principle

### 3.1 Image preparation (runs once on mount)

The lotus and its five fragments are photos on a white background, so they are
cleaned in the browser before play:

- `processImage(src)` draws each image to a canvas (max 1400 px on the long
  side), flood-fills the near-white background from the edges to transparent,
  erodes a 2-pass white fringe, crops to the content bounding box and returns
  `{ src: dataURL, nw, nh, area }`.
- Results are stored in `pieces` (`pieces.ref` = whole lotus, `pieces[1..5]`).

### 3.2 Finding where each fragment belongs (automatic solver)

Fragment positions are **not hand-authored** — the game works them out by
matching each fragment against the whole lotus:

- `solveLayoutGlobal` tries every fragment at 60 angles (6° steps) and 4 scales
  on a 150 px-wide copy of the lotus, scoring each position by colour
  difference (`scan`, with early exit), keeps the 4 best distinct candidates,
  then refines them at 1.5° / ±3 % steps on a 420 px copy.
- `refineOuterPiece` re-searches fragments 1 (left) and 3 (right) in the lower
  half of the flower, and `keepOuterPieceInLowerBand` forces them below
  `y = 500` if the solver drifts upward.
- The result `{ rot, kf, mx, my }` per fragment is cached in `localStorage`
  under `M6_solved_v4_seam_locked`, keyed by a signature of the image sizes.
  Older keys (`M6_solved_v3_focus_1_3`, `M6_solved_v1`) are reused as a
  starting point when present.
- While this runs, a **"Preparing the fragments…"** progress bar is shown.

### 3.3 Placement rule

- The lotus is drawn in a 1358 × 1159 SVG `viewBox` (`preserveAspectRatio
  slice`) centred at `DEFAULT_LOTUS = { cx: 681, cy: 565, w: 520 }` (or the
  calibrated value in `localStorage` key `M6_lotus_pos_v1`).
- `place(id)` turns the solver result into a centre, size and rotation on that
  SVG.
- On drop / click, `tryPlace` converts the pointer to SVG space and measures the
  distance to the fragment's centre. If it is within
  `max(width, height) × SNAP_TOLERANCE` (`0.32`), the fragment snaps in;
  otherwise a "Not quite — that fragment belongs elsewhere." toast shows for
  1.4 s.
- **Every attempt counts as a move**, right or wrong. Rotation is automatic —
  the player only chooses the position.

### 3.4 Win condition and outcome

- When all 5 ids are in `placed`, `complete` is set, the seamless lotus photo
  fades in over the pieces, and after 2.6 s the `win` screen shows.
- `useMinigameOutcome(screen === "win" ? true : null, onComplete)` reports the
  win. **Continue** also calls `onComplete(true)`, or goes to `/m7` when played
  standalone.
- There are no lives and no time limit — the timer only counts up for the win
  screen.

### 3.5 State summary

| State | Purpose |
|---|---|
| `screen` | `landing` / `game` / `win` |
| `pieces` | processed lotus + fragment images |
| `solved` | per-fragment `{ rot, kf, mx, my }` from the solver |
| `progress` | 0–1 solver progress for the loading bar |
| `placed` | fragment ids already snapped in |
| `dragging` | currently held fragment id (drag or click-select) |
| `moves`, `seconds` | placement attempts and elapsed time |
| `complete`, `message` | all placed flag, feedback toast |
| `lotus` | lotus centre / width on the SVG |

## 4. Notes / gotchas

- **Calibration mode:** open `/m6?calibrate=1` to see all five pieces placed by
  the solver. Drag the lotus or use the arrow keys (Shift = ×10), `+` / `−` to
  resize, `G` to hide the guide. **RE-SOLVE PIECES** clears the cache and
  reloads; **RESET POSITION** restores `DEFAULT_LOTUS`.
- The first load runs the full solver (a few seconds). Later loads read the
  cache, so changing a fragment image needs a re-solve (the size signature
  usually triggers this automatically).
- Images are loaded with `crossOrigin = "anonymous"`; if a CDN blocks CORS the
  canvas steps fall back to the raw image and placement can drift.
