# M7 — Labyrinth of Lights

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-10
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: An optical puzzle on a circular board of 6 rings × 14 sectors.
> Eight coloured rays each start at a source and must reach the receiver of the
> same colour. Every other cell holds a mirror; clicking a mirror turns it 90°
> and decides which neighbouring cell the ray goes to next. Connect all eight
> rays to win. There is no timer and no lose state.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M7.jsx`](../../src/minigames/M7.jsx)
> - Background: `spbackground.png` from [`client/src/story/cloudinaryAssetMap.json`](../../src/story/cloudinaryAssetMap.json)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG7`, `/m7`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version of this doc.

---

## 1. Overview

Default export `M7`. One screen: the round "optical board" in the middle, the
title card "LABYRINTH OF LIGHTS" on the left and a control panel on the right
(chamber progress, spectral channels, adjustments counter, controls, message).

## 2. Controls

- **Click / tap a mirror** to rotate it one step (90°). The first click also
  *activates* it.
- **CONSULT THE RECORD** (hint): rotates the first mirror that a ray is
  currently waiting at by one step. It is not a solver — it just nudges.
- **RESTORE ORIGINAL SETTING**: resets every mirror, the activated set and the
  move counter.
- No keyboard controls.

## 3. Working principle

### 3.1 The board

| Constant | Value | Meaning |
|---|---|---|
| `RINGS` | 6 | rings from the centre hub outwards |
| `SECTORS` | 14 | sectors clockwise from 12 o'clock; they wrap around |
| `INNER_RADIUS` / `OUTER_RADIUS` | 78 / 342 | SVG radii of the playable band |

Cells are addressed `(ring, sector)`; the data tables use 1-based numbers
(ring 1 = innermost, sector 1 = the first sector clockwise from 12 o'clock).

- `LEVEL_ENDPOINT_CELLS` gives each of the 8 colours (red, orange, yellow,
  green, cyan, dark blue, magenta, maroon) a **source** (first entry) and a
  **receiver** (second entry).
- `FIRST_MIRROR_CELLS` gives the cell next to each source that the ray is first
  fired into. It fixes the launch direction.
- **Every cell that is not an endpoint is a mirror** (`MIRROR_CELLS`, 68 of
  them).

### 3.2 Directions

Rays move between neighbouring cells in four directions:

| Index | Move | Meaning |
|---|---|---|
| 0 | ring − 1 | inwards, toward the hub |
| 1 | sector + 1 | clockwise |
| 2 | ring + 1 | outwards |
| 3 | sector − 1 | anticlockwise |

Moving off the inner or outer ring ends the ray; moving round the sectors wraps.

### 3.3 Mirrors

Each mirror has a `state` 0–3 (starts at 0) and an *activated* flag (starts
off). A click does `state = (state + 1) % 4` and activates the mirror.

When a ray reaches a mirror, `getReflectionChoice` picks the outgoing
direction **from the state alone** — the incoming direction only changes how
the mirror line is drawn:

- the outgoing direction is simply `state` (0 = in, 1 = clockwise, 2 = out,
  3 = anticlockwise), if that neighbour exists;
- on the innermost ring (no "in"), state 0 falls back to clockwise;
- on the outermost ring (no "out"), state 2 falls back to anticlockwise.

So, from an untouched mirror: **1 click = clockwise, 2 = outward,
3 = anticlockwise, 4 = inward.**

### 3.4 Tracing a ray

`traceRay(colour)` runs on every change (memoised):

1. Start at the source and step into the colour's first mirror.
2. Step cell by cell. Reaching the **receiver** (from any side) → connected.
3. Reaching **another colour's endpoint** → the ray stops.
4. Reaching a **mirror that has never been clicked** → the ray stops and waits
   there (`waitingAt`). The waiting mirror is drawn larger and the channel
   shows **NEXT**.
5. Reaching an activated mirror → turn to its direction and continue. A
   repeated `(mirror, in-direction, state)` stops the ray, so loops cannot hang.

Because a mirror always sends light the same way whatever its state, **two
rays can never share a mirror** and still reach different receivers. In
practice the puzzle is: draw eight non-crossing paths, each from a source
(through its fixed first mirror) to its receiver.

### 3.5 Win condition and outcome

- `complete` = all 8 rays connected. "APPARATUS ALIGNED" appears in the
  centre and further clicks are ignored.
- `useMinigameOutcome(complete ? true : null, onComplete)` reports the win.
  There is no fail state.

### 3.6 State summary

| State | Purpose |
|---|---|
| `mirrorState` | `{ mirrorId: 0–3 }` for every mirror |
| `activatedMirrors` | set of mirror ids that have been clicked at least once |
| `moves` | adjustment counter (clicks + hints) |
| `message` | hint feedback text |
| `rays` (derived) | `traceRay` result per colour: segments, connected, waitingAt |

## 4. Notes / gotchas

- `HIDDEN_CELLS` is empty — every cell is playable. Adding keys there removes
  cells from the board and from the mirror list.
- `MIRROR_ORIENTATIONS` / `reflectDirection` (vector reflection) are left over
  from an earlier version; only the line drawn for an idle mirror still uses
  `MIRROR_ORIENTATIONS`.
- The right-hand panel is a fixed 300 px wide and can cover the board on narrow
  screens.
