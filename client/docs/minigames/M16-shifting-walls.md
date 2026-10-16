# M16 — Trial of Shifting Walls

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-16
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: Move stone walls across two chambers to form squares within a shared five-minute server timer.
>
> **References:**
> - [M16.jsx](../../src/minigames/M16.jsx)
> - Assets: `M16_ASSETS` in [minigameAssets.js](../../src/minigames/minigameAssets.js)
> - Registry: [registry.js](../../src/minigames/registry.js), `MG16`, `/m16`
>
> **Change log:**
> - 2026-10-16 Codex — consolidate all game code into M16.jsx and use Tailwind for styling; remove added files.
> - 2026-10-16 Codex — keep the final Solved screen visible until Next is pressed.
> - 2026-10-16 Codex — require every wall to belong to a completed square; reject three-square arrangements with spare walls.
> - 2026-10-16 Codex — chamber two accepts any three-square arrangement instead of a fixed target.
> - 2026-10-10 AdvaitZeroSix — first version of this doc.
> - 2026-10-16 Codex — accept the reflected first-chamber solution; fullscreen responsive layout and smooth wall movement; regression tests.

## 1. Overview

Briefing → Continue → start screen → Start Game → chamber 1 → Next → chamber 2 → Solved → Next continues the story. Timer expiry plays the loss video. Running out of moves shows the retry dialog.

## 2. Controls

Click or tap a wall to select it, then an empty slot to move it. Clicking a selected wall deselects it. Each placement uses one move and may change wall orientation. Reset retries the current chamber. Instructions opens the rules; Escape or clicking outside closes them. Next advances after chamber one. Try Again retries after running out of moves.

## 3. Working principle

### Grid and validation

Each wall is `{ o: 'H' | 'V', x, y }`. Horizontal walls span `(x,y)` to `(x+1,y)`; vertical walls span `(x,y)` to `(x,y+1)`. All empty segments are available as placement targets. A cell glows when its four walls are present.

| Chamber | Grid | Moves | Accepted result |
|---|---|---|---|
| 1 | 3 × 2 | 2 | Top-middle and bottom-right squares, or top-middle and bottom-left squares |
| 2 | 3 × 3 | 3 | Exactly three squares within three moves, using every wall |

`M16.jsx` contains both initial layouts, the first chamber target, and the second chamber square-count requirement. `isSolvedLayout` compares every wall against the target, also allowing its horizontal reflection in chamber one. The wall count must match and duplicates are rejected. Chamber two counts closed square outlines anywhere on the grid, including larger squares and squares sharing edges. Exactly three squares wins within the existing three-move budget only when every wall belongs to a completed square. Any spare wall rejects the arrangement. All wall positions must be valid and distinct.

`placeWall` updates the selected segment and move count, then validates immediately. A valid result resolves before the exhausted-move check. Otherwise spending the last move fails the chamber.

### Timer and persistence

The server supplies the shared timer (300 seconds by default). Start Game calls `beginMinigame`; briefing time is excluded. The clock continues across both chambers and while Instructions is open. Local sessionStorage retains chamber, wall positions, moves, and solved state; refresh resumes with the authoritative server session and remaining time.

### Retries and outcome

Reset or Try Again records a retry through `/minigames/retry-reset` and resets the current chamber without restarting the shared clock. Timer expiry records a loss and plays the video. Completing chamber two records the win through `/minigames/complete`; `useMinigameOutcome` reports win metrics to the parent only after the player presses Next on the final Solved screen. Wins no longer advance automatically; loss reporting retains its existing delay. `onSolved` also fires on completion.

## 4. Layout and animation

The game fills the viewport; in the sandbox the navigation toolbar stays visible above it. Moves, timer, Reset and Instructions sit above the riddle. The existing artwork and board fill the remaining space. ResizeObserver scales either grid to fit the available width and height, including short desktop windows. Existing game elements and assets are retained.

Selected walls lift and glow. Position and orientation-size changes ease into place over 480 ms. Keyboard focus remains visible. `prefers-reduced-motion` disables wall and chamber transitions. All layout and animation styles use Tailwind utilities in `M16.jsx`. No new files, dependencies, or external animation assets are used.

## 5. Verification

Seven temporary regression checks cover both first-chamber solutions, invalid/incomplete/duplicate walls, alternate chamber-two arrangements, and spare-wall rejection. Browser checks cover completion and the manual Next button. Test helpers are not included in the repository.
