# M12 — The Stepwell Maze

> **Author**: Prasang Motwani
> **Date modified**: 2026-09-16
> **Status**: Implemented (frontend prototype wired to `/m12`)
> **Classification**: minigame reference
> **Summary**: A drag-to-trace circular maze set in the drainage system of 1606 Vijayanagara. The player guides a flood of monsoon water from an entrance at the rim, through a procedurally generated circular maze, to a stepwell at the centre, against a 15-minute timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M12.jsx`](../../src/minigames/M12.jsx)
> - Route: [`client/src/App.jsx`](../../src/App.jsx) (`/m12`)
>
> **Change log:**
> - 2026-09-16 Prasang Motwani — first version.

---

## 1. Overview

`M12` renders a full-screen circular maze puzzle. Water enters the maze from
an arrow above the outer rim and must reach an arrow below the innermost
ring, which marks the stepwell at the centre. The player does not click
cells; they press and drag continuously from the entrance, and the drawn
"water" trail can only travel through open channels of the maze — it cannot
cross a wall.

The game includes:

- a placeholder waterfall cinematic before the briefing (the real clip is not
  in the repo yet — see [Notes / gotchas](#3-notes--gotchas))
- a briefing modal and an instructions modal
- a 15-minute countdown timer
- a procedurally generated, single-solution circular maze (regenerated on
  every retry)
- pointer-drag gameplay with backtracking support
- `onComplete({ solved: true })` callback support for future game integration

## 2. Working principle

### 2.1 Maze representation

The maze is a polar grid of `RINGS = 6` rings by `SECTORS = 16` sectors
(constants at the top of the file). Each ring/sector pair is a node,
addressed as `"<ring>-<sector>"` via `cellId()`. Two virtual nodes exist
outside that grid:

- `"ENTRANCE"` — the world outside the outer rim, connected only to
  `ring RINGS-1, sector 0` (the top of the circle).
- `"CENTER"` — the stepwell, connected only to `ring 0, sector SECTORS/2`
  (the bottom of the innermost ring).

`generateMaze()` builds every possible edge between adjacent cells
(circumferential neighbours in the same ring, and radial neighbours between
consecutive rings), shuffles them, and runs randomized Kruskal's algorithm
(union-find) to select a spanning tree. Because a spanning tree touches every
node exactly once with no cycles, the result is a **perfect maze**: there is
exactly one path from `ENTRANCE` to `CENTER`, and the two special edges
(entrance-to-rim and stepwell-to-innermost-ring) are always part of that tree
since they are each node's only possible connection.

`buildGraph()` turns the resulting open-edge set into an adjacency map used
during gameplay to validate moves. `buildWallPath()` turns the same open-edge
set into a single SVG path string: every edge that is *not* open becomes a
rendered wall segment (an arc for radial/ring boundaries, a straight line for
circumferential/spoke boundaries), and every open edge becomes a gap in the
maze walls.

### 2.2 Coordinate system

All angles are measured clockwise from the top (`theta = 0` is straight up),
using `polarToXY(radius, theta)`. This matches the entrance (top, `theta =
0`) and exit (bottom, `theta = π`) arrow positions described in the design.
`nodeAtPoint()` performs the inverse mapping — given a pointer position
relative to the SVG's bounding box, it returns which maze node (a ring/sector
cell, `"CENTER"`, `"ENTRANCE"`, or `null`) that point falls inside.

### 2.3 Drag gameplay

State lives in the `M12` component:

| State | Purpose |
|---|---|
| `stage` | `'waterfall' \| 'briefing' \| 'playing' \| 'won' \| 'lost'` |
| `seconds` | 15-minute countdown |
| `path` | ordered list of visited nodes, starting with `"ENTRANCE"` |
| `mazeSeed` | bumped on retry to force a freshly generated maze |
| `instructionsOpen` | toggles the instructions dialog |

Gameplay is driven by pointer events on the `<svg>` element:

- **Pointer down** only starts a drag if the press lands on the `ENTRANCE`
  zone (the arrow above the outer rim). It seeds `path = ["ENTRANCE"]`.
- **Pointer move** resolves the pointer to a node and calls `extendPath()`:
  - moving onto the same node is a no-op;
  - moving back onto the second-to-last node in `path` pops the last node
    (this is how backtracking / undo-by-dragging works);
  - moving onto a node that is graph-adjacent to (and open from) the last
    node in `path` appends it;
  - moving onto `"CENTER"` this way also sets `stage = 'won'` and fires
    `onComplete?.({ solved: true })`;
  - any other target (a wall, or a disconnected cell) is silently ignored —
    the drag simply cannot cross into it.
- **Pointer up** before reaching the centre discards the in-progress attempt
  (`path` resets to empty); the player must start again from the entrance.

The drawn trail is rendered as an SVG `<polyline>` connecting the centre
points of every node currently in `path`.

### 2.4 Timer and win/loss

A `setInterval` effect counts `seconds` down once `stage === 'playing'`.
`timeUp` and `lost` are derived values (`lost = stage === 'lost' || timeUp`)
rather than being written by a second effect, so there is no
effect-triggers-effect chain. When `lost` is true, gameplay input is disabled
and a "Try Again" button calls `retry()`, which bumps `mazeSeed` (generating
a brand new maze), resets the timer and path, and returns to `stage =
'playing'`.

## 3. Notes / gotchas

- **The waterfall intro is a placeholder.** `WATERFALL_VIDEO` is `null` and
  the intro screen renders a labelled placeholder box instead of a `<video>`.
  Once the real clip is provided, drop it in `client/src/assets/M12/` and
  point `WATERFALL_VIDEO` at it with `new URL(...)`.
- **The maze is procedurally generated, not a literal recreation of the
  reference artwork.** The design reference is a specific hand-drawn circular
  maze image; reproducing that exact layout in code isn't practical without a
  vector source, so this implementation generates a new, always-solvable
  circular maze of the same style (entrance at top, stepwell exit at bottom)
  on every playthrough and retry instead.
- There is no "lives" mechanic. Because the maze physically prevents invalid
  moves (a drag can't cross a wall), the only failure mode is running out of
  time, so lives did not add a meaningful additional constraint.
- Instructions modal copy is intentionally the finished shipped copy, not a
  placeholder — see [`Instructions`](../../src/minigames/M12.jsx).
- The game route is active in `App.jsx` at `/m12`.
