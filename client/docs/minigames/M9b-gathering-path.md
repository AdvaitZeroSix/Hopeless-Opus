# M9b — The Gathering Path

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A timed grid-rescue game in which the player gathers seven elders into a trailing chain and leads the full group to a final meeting place.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9b.jsx`](../../src/minigames/M9b.jsx)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m9b`)
> - Centralized image references: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js) (`M9B_ASSETS`)
>
> **Change log:**
> - 2026-10-07 sashamakam — added a top-right instructions icon and compact modal panel; paused the countdown and blocked movement/collection while it is open, with close-button, Escape, and backdrop dismissal.
> - 2026-10-07 sashamakam — fitted the board, hearts, countdown, roster, and controls into one viewport without page or instruction-panel scrolling; removed the segmented timer strip and made start/result panels responsive to available height.
> - 2026-10-05 sashamakam — replaced the player with a transparent cutout of the upper-right female portrait supplied in `player 2.png`, preserving her red-streaked black hair, jacket, and original illustration style.
> - 2026-10-05 sashamakam — reduced each attempt to 35 seconds and updated start/retry instructions.
> - 2026-10-05 sashamakam — gave each of the seven elders a distinct portrait using the three supplied characters, three original elder sprites, and one additional elderly woman; the same portraits follow through the board, chain, and group panel.
> - 2026-10-05 sashamakam — clarified start instructions with four steps covering movement, direct adjacency, clicking the glowing elder portrait, and reaching the flag; allowed the instructions panel to scroll on small screens.
> - 2026-10-05 sashamakam — redesigned the game from the supplied forest references, with illustrated sprites, moss tiles, gold controls, and forest start/result panels.
> - 2026-10-03 sashamakam — added three visible hearts, one-heart timeout penalties, and retries before final failure.
> - 2026-09-18 sashamakam — reshaped the board into a branching maze with dead ends and reduced the timer to one minute.
> - 2026-09-17 sashamakam — increased the obstacle density and changed the timer from five minutes to three minutes.
> - 2026-09-17 sashamakam — created the local M9b frontend prototype.

---

## 1. Overview

`M9b` is a React and Tailwind grid-navigation minigame inspired by a top-down rescue board. Eight characters are present: the player and seven waiting elders. The player must choose between branching corridors, recognize and backtrack from dead ends, collect every elder, and then reach the golden meeting place before a local 35-second countdown expires.

Visual styling is expressed with Tailwind utility classes in `M9b.jsx`, with inline image references and sprite framing; the game has no separate CSS or CSV file. Board data is declared directly in JSX. Forest artwork, moss texture, portraits, and the character/obstacle atlas use the existing centralized `M9B_ASSETS` image URLs from `minigameAssets.js`, preserving staging's asset migration. SVG viewports display individual raster sprites without modifying the atlas.

The design follows the supplied `final1.png`–`final4.png` references: a forest backdrop, translucent deep-green shell, gold-edged board, textured moss tiles, illustrated portraits and obstacles, gold D-pad buttons, and forest-themed start/retry/result panels. The shell fits one dynamic viewport height without scrolling. The board keeps its 10:7 proportions and scales to the available width and height. On narrow screens, compact roster and movement panels sit below the board; on wider screens they sit alongside it. Start/result panels cover the content area and use height-responsive spacing so their buttons remain visible without an internal scrollbar. Hearts remain visible above the board. Only the numeric countdown is shown, with no segmented timer strip; it turns rose in the final 15 seconds.

## 2. Working principle

### 2.1 Controls

- **Keyboard:** arrow keys or WASD move the player one square at a time.
- **Mouse or touch:** the on-screen D-pad moves the player one square at a time.
- **Collecting:** stand on a square directly above, below, left, or right of an elder, then click or tap that elder's portrait. Diagonal adjacency does not count.
- **Instructions:** the question-mark icon at the top right opens a compact How to play panel with the same four steps as the start screen. Close it with the X button, Escape, or a click/tap outside. The native dialog traps keyboard focus and returns focus to the icon when dismissed. Opening it during play pauses the countdown and blocks movement and collection; closing it resumes the same attempt without resetting time, hearts, or progress.
- The start panel explains these steps explicitly: an in-reach elder glows, and the player must click or tap that portrait. Walking beside the elder does not collect them automatically. Its compact instructions and Start Game button fit in the same frame without scrolling.

### 2.2 Board and movement

- The board is a fixed 10-column by 7-row grid.
- Rocks, trees, logs, and bushes form branching corridors, loops, choke points, and four deliberate dead ends.
- A waiting elder also blocks entry into their square. The player must collect them from an adjacent square first.
- Movement does not wrap around the board edges.
- The trailing group may overlap itself while turning; there is no self-collision failure.

### 2.3 Chain state

The component stores the player position, collected elder IDs in collection order, and one trail position for each collected elder. After every valid player move, the first follower takes the player's previous square and each later follower takes the previous position of the person ahead. Newly collected elders are appended at the current tail position and spread into the trail on subsequent movement.

### 2.4 Timer and outcomes

- The timer is local component state and starts at `00:35` only after **Start Game** is pressed.
- The countdown pauses while the instructions panel is open and resumes from the remaining seconds when it closes.
- A new game starts with three hearts displayed at the top right. Reaching `00:00` removes exactly one heart, even if some elders were collected.
- With hearts remaining, **Try Again** resets the player, collected elders, trail, and timer for another 35-second attempt without restoring hearts. The countdown pauses on the retry screen.
- Losing the third heart produces the final failure screen and allows continuing along the failure path.
- The player wins only when all seven elders have been collected and the leading player enters the golden final square.
- Entering the final square early does not end the game; the status message reports how many elders remain.
- **Play Again** on the final failure screen starts a new game with three hearts. Victory presents **Continue**, matching the supplied design. There is no free restart during an active attempt.
- **Continue** calls the supplied `onComplete` callback. The story uses that result to advance; the current direct `/m9b` route passes a callback that advances to the next minigame. If rendered without a callback, the game displays a temporary integration message instead.

### 2.5 State summary

| State | Purpose |
|---|---|
| `status` | `ready`, `playing`, `retry`, `won`, or `lost` |
| `livesRemaining` | hearts left, from three to zero |
| `playerPosition` | current grid coordinate of the leading player |
| `collectedIds` | elder IDs in collection order |
| `trailPositions` | current coordinate for each collected elder |
| `timeRemaining` | local countdown in seconds |
| `message` | accessible contextual instruction or movement feedback |
| `continueMessage` | standalone-route placeholder for future story integration |
| `instructionsOpen` | whether the help dialog is open; pauses active gameplay |

There is no score, currency, backend request, or reward calculation in this prototype.

## 3. Notes / gotchas

- The leading player uses `M9B_ASSETS.playerPortrait`, the transparent portrait originally extracted from the upper-right bust in the user's `player 2.png`. Changing her artwork does not affect movement, collection, lives, or the 35-second timer.
- Seven unique elder portraits are assigned by `portrait` index: Asha, Joseph, Meera, Harish, Fatima, David, and Narayan. Three original atlas elders remain; the added atlas contains cutouts based on the supplied grandfather, grandmother, and moustached uncle, plus one additional headscarf-wearing elderly woman. A character's portrait remains consistent in the board, trailing chain, and group panel. Unique elder IDs and all starting squares are unchanged.
- The board configuration and 35-second duration are fixed constants near the top of `M9b.jsx`.
- Direct testing is available at `/m9b`; story use requires an `MG9B` story node to invoke the registered component.
