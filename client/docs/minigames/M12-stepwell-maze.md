# M12 — The Stepwell Maze

> **Author**: Prasang Motwani, Neelesh Singh (itsneeleshsingh)
> **Date modified**: 2026-10-13
> **Status**: Implemented (frontend wired to `/m12` and story progression)
> **Classification**: minigame reference
> **Summary**: A drag-to-trace circular maze whose exact wall layout was
> vectorized offline from a reference image into static code data. Player 2
> has opened the mountain mechanism before the drainage below was finished,
> and the river is racing toward the settlements; the player must trace the
> flood from the rim arrow to the stepwell arrow at the centre before the
> 5-minute timer runs out.
>
> **References — files this doc documents or depends on:**
> - Minigame (including its extracted maze data — see
>   [2.2](#22-the-extraction-pipeline)): [`client/src/minigames/M12.jsx`](../../src/minigames/M12.jsx)
> - Original reference art (design-time only, not loaded by the game):
>   [`client/src/assets/m12/m12_maze.jpeg`](../../src/assets/m12/m12_maze.jpeg)
> - Registry entry (`MG12`): [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m12`)
>
> **Change log:**
> - 2026-10-13 Neelesh Singh (itsneeleshsingh) — updated timer duration to 5
>   minutes (300s) to align with backend `MINIGAME_RULES`; replaced waterfall
>   placeholder with Cloudinary video stream (with video/upload fallback and
>   poster), Skip intro button, and Replay video modal action; added
>   `sessionStorage`-based timer persistence (`m12_stepwell_session`) tracking
>   gameplay deadline so mid-game reloads resume directly into play without
>   restarting countdown or being overwritten by session sync.
> - 2026-10-03 Prasang Motwani — folded the generated maze data back into
>   `M12.jsx` (this project keeps one file per minigame; it previously lived
>   in a sibling `m12MazeData.js` module) and switched its routing from a
>   direct `App.jsx` import to the shared `registry.js` (`MG12`), matching
>   every other minigame.
> - 2026-10-03 Prasang Motwani — re-extracted the maze data at the source
>   image's full native resolution (previously downsampled 2×, which is what
>   was causing the blurry/pixelated wall edges) and thickened every wall by
>   one dilation pass so they read as solid stone rather than thin ruled
>   lines; restyled the maze as sandstone/terracotta walls with a tiered
>   stepwell (baoli) at the centre, in place of the earlier plain parchment
>   look.
> - 2026-10-03 Prasang Motwani — replaced runtime image-pixel collision with
>   an offline-vectorized wall dataset (`m12MazeData.js`): same maze, no
>   image load/canvas work during play, rigid wall collision, themed stone
>   rendering, and an animated water trail.
> - 2026-10-03 Prasang Motwani — first version, which sampled the reference
>   JPEG's pixels live during drag (superseded by the above).

---

## 1. Overview

`M12` renders a full-screen circular maze puzzle. A down-arrow marks where
the flood enters at the rim; an up-arrow marks the stepwell opening at the
centre. The player presses and drags continuously from the entrance arrow,
and the drawn "water" trail can only travel through the maze's actual open
channels — the walls are a rigid, fixed boundary the water cannot cross at
all.

The maze itself is **not** the reference JPEG rendered on screen. It is the
same maze's exact wall geometry, extracted offline into a block of generated
constants near the top of `M12.jsx` and drawn as themed vector/stone
graphics in code — see
[2.1](#21-why-extracted-data-instead-of-the-raw-image).

The game includes:

- a Cloudinary-hosted waterfall cinematic before the briefing with an interactive Skip button (plus fallback video/poster support)
- a briefing modal (with Replay Video option) and an instructions modal, framed around the flood narrative
- a 5-minute countdown timer (no lives — see [2.5](#25-why-no-lives))
- persistent countdown via `sessionStorage` (`m12_stepwell_session`) ensuring mid-game page reloads resume seamlessly without resetting the clock or replaying the intro video
- instant, static-data collision (no per-frame image/canvas work)
- an animated, flowing water trail with backtracking
- ancient-Indian-stepwell (baoli) theming — sandstone walls, tiered pool —
  instead of the raw artwork's plain black-on-white
- `onComplete({ solved: true })` callback support for visual novel story progression

## 2. Working principle

### 2.1 Why extracted data instead of the raw image

The brief calls for this maze to look *exactly* like a specific hand-drawn
reference image, while behaving as a rigid, lag-free maze. The first version
of this component achieved exactness by loading the JPEG into a canvas and
sampling its pixels live during every drag — simple, but it meant decoding
and rasterizing a real image, and growing per-drag state, on every pointer
move, which was the actual source of the reported lag.

The current version removes the image from the runtime path entirely.
Offline (see the Python pipeline summarized in
[2.2](#22-the-extraction-pipeline)), the exact same reference artwork was
vectorized once into two constants defined directly in `M12.jsx`
(`WALL_BITS_B64`, a compact wall bitmask for collision, and `WALL_PATH`, a
single SVG path for rendering) rather than a sibling data module — this
project keeps one file per minigame, so generated data lives inline with
the component that uses it instead of its own `m12MazeData.js`. The game
now only ever reads that static data — there is no `<img>`, no `<canvas>`,
and no pixel sampling at runtime, which is what makes dragging smooth. The
maze the player sees and solves is still the *same* layout as the reference
image (verified by re-rendering the extracted data and comparing it against
the source), just expressed as code instead of a raster file.

### 2.2 The extraction pipeline

Offline, a Python script (PIL + NumPy):

1. Thresholds the source JPEG to a binary ink mask (dark pixel = wall) at
   the image's full native resolution (413×488 — an earlier pass downsampled
   this 2× for a smaller dataset, but that made the already-thin maze lines
   blur badly once scaled back up for display, so the pipeline now keeps
   native resolution and relies on rectangle-merging, step 4, to keep the
   data size reasonable instead).
2. Dilates that mask by one pass (each wall pixel's 4-neighbours become wall
   too), roughly doubling the ink coverage so every wall reads as a solid
   stone boundary rather than a thin ruled line. This is checked with a
   flood-fill before committing to it: the entrance is still connected to
   the stepwell afterward (about 88% of the original open space stays
   connected; a heavier dilation pass tried earlier dropped that to ~35%
   and started sealing off whole branches, so one pass is the limit).
3. Packs the dilated grid as one bit per cell (row-major) and base64-encodes
   it — this becomes `WALL_BITS_B64`, used for collision.
4. Merges the same wall cells into horizontal runs, then merges vertically
   adjacent runs of matching width into rectangles, and emits one SVG path
   `d` string (`M x y h w v h h -w Z` per rectangle) — this becomes
   `WALL_PATH`, used for rendering.
5. Converts the same reference measurements used for geometry (circle
   centre, stepwell radius, entrance point) from native image pixels — at
   native resolution these need no further scaling.

Because both the arrows and every wall line are plain dark ink in the
source, they're captured by the same thresholding step — the arrows don't
need separate hand-authored graphics; they're part of `WALL_PATH`.

### 2.3 Collision: static bitmask, not canvas pixels

`M12.jsx` decodes the generated `WALL_BITS_B64` constant exactly once, at
module load (not inside a component or effect — it's pure static data),
into a `Uint8Array`. `isWallCell(gx, gy)` is a single bit test against that
array; `isOpenAt(x, y)` rounds to the nearest cell and negates it. There is
no image decode, no `getImageData`, and no per-drag allocation beyond the
path array itself.

Dragging is handled with pointer events on a wrapper `<div>` sized to the
grid's aspect ratio. On every `pointermove`, `furthestOpenPoint()` steps
from the last confirmed path point toward the new pointer position one grid
unit at a time and stops at the first wall cell it samples — so the water
advances exactly as far as the open corridor allows and no further, even if
the pointer itself jumps past a wall in one event. This is what makes the
walls a **rigid, fixed boundary**: the water's path can only ever contain
points that passed this check, so it is structurally impossible for the
drawn trail to cross a wall.

Backtracking is supported: if the pointer moves closer to the
second-to-last path point than to the current last point, the path is
trimmed back a step (repeated as needed), letting the player retreat and
try a different branch without lifting the pointer.

Reaching the stepwell is a distance check: once the path's current tip is
within `INNER_RADIUS` of `CENTER` (both generated constants, defined at the
top of `M12.jsx`), `stage` becomes `"won"` and `onComplete?.({ solved: true })`
fires.

### 2.4 Rendering and theme

The maze is drawn entirely as SVG, `viewBox`-sized to the extracted grid,
themed after ancient Indian stepwell (baoli) architecture rather than the
reference art's plain black-on-white:

- a sandstone/ochre radial gradient fills the background;
- the stepwell at the centre is drawn as descending concentric rings
  (`#5a3a1c` → `#7a5126` → `#966636`) down to a cool blue-green pool
  gradient at its heart, evoking a real baoli's tiered steps rather than a
  flat circle;
- the water trail is a gradient-stroked polyline (`#176d87` → `#5fd3ea` →
  `#176d87`) with an animated dashed stroke (`@keyframes m12-flow-dash`,
  scoped in a local `<style>` tag) so it visibly flows rather than sitting
  as a static line, sized to sit clearly inside the (now thicker) walls
  rather than reading as an overflow;
- the walls (`WALL_PATH`) are drawn last, filled with a terracotta/sandstone
  gradient (`#8a4a24` → `#6b351a` → `#401f0f`) rather than a flat dark fill,
  so they read as carved stone, on top of the water layer so wall edges
  stay crisp even under the water stroke's width.

### 2.5 Why no lives

There is no "lives" mechanic. Because the maze's walls are a fixed boundary
the water cannot cross, the only failure mode is running out of time, so a
lives counter wouldn't add a meaningful extra constraint — matching the
brief's framing that this is a time-pressure puzzle (outrun the flood), not
an attempts-limited one.

### 2.6 Reset behaviour

Lifting the pointer (`pointerup`/`pointercancel`) before reaching the
stepwell resets the path to empty — the flood drains away and the player
must press back down inside the entrance capture zone to start again.
Losing on time (`"lost"` state, from either an explicit loss or `timeUp`)
shows a "Try Again" button (`retry()`) that resets the timer and path and
returns to `"playing"`; the maze itself never changes, since it isn't
procedurally regenerated — it's the one fixed layout from the reference art.

### 2.7 Timer persistence and session reload

To prevent players from circumventing the 5-minute countdown by refreshing the browser:

1. **Persistent deadline in `sessionStorage`:** When the player initiates play via `handleStart()` or restarts via `retry()`, `M12` saves `{ begun: true, begunAt, deadline: Date.now() + duration * 1000, duration }` into `sessionStorage` under `m12_stepwell_session`.
2. **Reload detection:** On component mount, the initial state of `seconds` and `stage` checks `loadM12Local()`. If `begun` is true, remaining seconds are calculated as `remainingFromDeadline(deadline) = Math.max(0, Math.round((deadline - Date.now()) / 1000))`. The game immediately initializes into `stage = "playing"` (or `"lost"` if time expired while away), completely bypassing the video cutscene and briefing modal.
3. **Safe session sync:** The background `syncSession()` effect queries `GET /minigames/status/MG12`. If `loadM12Local()?.begun` is true and valid remaining seconds exist, it restores `seconds` to the persistent deadline value and stays in `"playing"`, ensuring it does not overwrite the countdown back to the full 300 seconds. If the player has not yet begun (session created by story loader prior to pressing Start), it maintains the full clock on the intro screen.
4. **Lifecycle clean-up:** Once the minigame reaches a terminal outcome (`won`, `lost`, or `skipped`), `clearM12Local()` clears the storage entry.

## 3. Notes / gotchas

- **Waterfall video cinematic:** The intro video is streamed from Cloudinary (`https://res.cloudinary.com/dgnupgwlr/video/upload/v1773489814/m12_video_2_dknm2q.mp4`) with automatic video resolution and fallback poster/video support. Players can skip the cutscene using the Skip button or re-watch it from the briefing modal via "Replay Video".
- **The maze is a single fixed layout**, not regenerated per playthrough or
  per retry — every attempt (and every player) sees the exact same maze.
- **The `GRID_WIDTH` … `WALL_PATH` block at the top of `M12.jsx` is
  generated, not hand-written.** If the reference artwork ever changes,
  that block needs to be regenerated by re-running the extraction pipeline
  described in [2.2](#22-the-extraction-pipeline) against the new image and
  pasting the new constants in — editing them by hand isn't practical. It's
  deliberately kept as plain `const` declarations inline in this file
  rather than its own module, in line with this project's one-file-per-
  minigame convention.
- `m12_maze.jpeg` itself is kept in the repo as the design reference the
  data was extracted from, but the running game no longer imports or loads
  it.
- The game is wired into `registry.js` as `MG12` (`route: '/m12'`), the
  same mechanism every other minigame uses — not a direct `App.jsx` import.
