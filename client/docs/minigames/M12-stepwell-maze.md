# M12 — The Stepwell Maze

> **Author**: Prasang Motwani; sashamakam
> **Date modified**: 2026-10-13
> **Status**: Implemented (`MG12`, `/m12`)
> **Classification**: minigame reference
> **Summary**: Drag the flood through a fixed circular stone maze into the
> central stepwell before the countdown expires.
>
> **References — files this doc documents or depends on:**
> - Minigame and collision data: [`client/src/minigames/M12.jsx`](../../src/minigames/M12.jsx)
> - Artwork URLs: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js) (`M12_ASSETS`)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js)
> - Shared outcome handling: [`client/src/useMinigameOutcome.js`](../../src/useMinigameOutcome.js)
>
> **Change log:**
> - 2026-10-13 sashamakam — removed per-pointer React renders and trail
>   copies, batched SVG updates with animation frames, added bounded
>   collision-safe corner following and small-step backtracking, and restyled
>   the water/flood-meter fill in deep blue with moving ripples.
> - 2026-10-13 sashamakam — blended the maze's decorative perimeter into
>   the courtyard with an SVG radial mask, softened its brightness/saturation,
>   and enlarged the responsive board to give channels more screen space.
>   Corrected this reference to describe the current artwork and session flow.
> - 2026-10-03 Prasang Motwani — extracted static collision data and moved
>   M12 into the shared registry.

---

## 1. Overview

Water enters near the top of the circular maze. Hold the pointer there and
trace a continuous route to the central stepwell. The stone walls block
water; the countdown is the failure condition. There are no lives or hints.

The display uses the Cloudinary `FINAL MAZE.png` artwork, with a matching
courtyard background and a separate flood meter. Collision uses a static
bitmask embedded in the component, independently of image loading.

## 2. Working principle

### 2.1 Controls

- Mouse or touch: press and hold within eight grid units of the entry point
  `(210, 23.33)`; drag through the open channel.
- Backtrack over the trail to retreat and try another direction.
- Releasing or cancelling the pointer resets an unfinished trail.
- Instructions opens the rules; close it with its button, backdrop, or Escape.
- Skip reports a skipped session through the existing API flow.
- Keyboard movement through the maze is not implemented.

### 2.2 Geometry and collision

The square SVG and pointer coordinates both use a `418 × 418` grid. The
original `1254 × 1254` artwork was downsampled threefold for the offline
collision extraction. The embedded `WALL_BITS_B64` describes the smoothed
open route from the source solution, with a wider final alley into the well.
It is decoded once at module load; no canvas sampling occurs during play.

Every drag segment is sampled at one-grid-unit intervals. A direct segment
stops at the first blocked cell. When the pointer is within twelve units of
the tip, a bounded search of open cells within six units lets the water
follow a nearby corner. This search uses four-neighbour connectivity and
checks every resulting segment against the original bitmask; it cannot
cross a wall or find a route through the whole maze for the player.

Backtracking searches up to 24 units along the existing trail's tail and
trims to a nearby earlier point when the pointer moves back toward it.
Small movements work; retreating does not copy the entire trail. Reaching
within `9.7` units of `(210.63, 210.72)` changes the stage to `won`.

### 2.3 Rendering and responsive size

The original maze image remains aligned with the collision grid. An SVG
radial mask keeps the inner 82% of its radius opaque and gradually fades the
surrounding decorative stonework to transparent at the perimeter. The mask
applies only to the artwork, so the water trail remains clear. Brightness is
90% and saturation 85%, bringing the artwork closer to the courtyard palette.

The board uses up to 96% of the viewport width on narrow screens and 78%
from the `sm` breakpoint, capped at `100dvh - 100px`. Reduced padding lets it
occupy more of the available height. Channels are therefore wider **on screen**;
wall geometry and relative corridor widths inside the source image are unchanged.
The page uses dynamic viewport height and a translucent header. The original
flood meter remains visible from `sm` upward.

The flood is a deep-blue gradient with a seven-unit soft halo, four-unit
core, and a thin blue highlight. Dashed highlights move toward the tip via
a browser CSS animation; reduced-motion users see static highlights. The
flood-meter fill uses the same blue palette.

The mutable trail lives in a ref. Pointer events process browser-coalesced
samples and queue at most one `requestAnimationFrame` paint; only the three
SVG polylines update, without rerendering the game or copying the growing
trail on every move. Unchanged tips do not queue another paint. The board
rectangle is read once when a drag begins. Pointer identity is tracked so
another touch cannot steer or end the active drag. Release, cancellation,
and lost capture reset an unfinished trail; pending frames are cancelled
on unmount.

### 2.4 State, timer, and session

Stages are `waterfall`, `playing`, `won`, and `lost`. Without an existing
started session, the introductory video plays before the briefing and Start
Game control. A started session enters play immediately.

The default duration is five minutes; session/API `timerSeconds` can override
it. On mount the game reads `/minigames/status/MG12`, restores elapsed time
from `startedAt`, and respects completed, won, or skipped status. Start Game
calls `/minigames/start`. A local interval advances the visible countdown.

Winning, timing out, and skipping use the existing `/minigames/complete` or
`/minigames/skip` calls, and `useMinigameOutcome` notifies the parent. The game
reports retries as zero and never calculates a score locally. Try Again
resets the local timer and trail using the current duration.

## 3. Notes / Gotchas

- This is one fixed maze; retries never generate a different layout.
- The visual changes leave the collision bitmask, entrance, centre, and
  success radius unchanged. A different maze layout needs new collision data.
- The flood-meter fill currently uses the five-minute default for its
  percentage calculation even when the API supplies another duration.
- Existing API failures are logged; the component can still advance local
  state. Retry currently restarts locally without a new backend session call.
- Instructions currently refer to arrows, although the rendered artwork
  itself has no separately drawn arrow markers.
