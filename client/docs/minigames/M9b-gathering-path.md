# M9b — The Gathering Path

> **Author**: sashamakam
> **Date modified**: 2026-10-03
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A timed grid-rescue game in which the player gathers seven elders into a trailing chain and leads the full group to a final meeting place.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9b.jsx`](../../src/minigames/M9b.jsx)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m9b`)
>
> **Change log:**
> - 2026-10-03 sashamakam — added three visible hearts, one-heart timeout penalties, and retries before final failure.
> - 2026-09-18 sashamakam — reshaped the board into a branching maze with dead ends and reduced the timer to one minute.
> - 2026-09-17 sashamakam — increased the obstacle density and changed the timer from five minutes to three minutes.
> - 2026-09-17 sashamakam — created the local M9b frontend prototype.

---

## 1. Overview

`M9b` is a React and Tailwind grid-navigation minigame inspired by a top-down rescue board. Eight characters are present: the player and seven waiting elders. The player must choose between branching corridors, recognize and backtrack from dead ends, collect every elder, and then reach the golden meeting place before a local one-minute countdown expires.

All visual styling is expressed with Tailwind utility classes in `M9b.jsx`; the game has no separate CSS or CSV file and uses emoji placeholder avatars until final character artwork is supplied. Board data is declared directly in JSX.

## 2. Working principle

### 2.1 Controls

- **Keyboard:** arrow keys or WASD move the player one square at a time.
- **Mouse or touch:** the on-screen D-pad moves the player one square at a time.
- **Collecting:** stand on a square directly above, below, left, or right of an elder, then click or tap that elder's portrait. Diagonal adjacency does not count.

### 2.2 Board and movement

- The board is a fixed 10-column by 7-row grid.
- Rocks, trees, logs, and bushes form branching corridors, loops, choke points, and four deliberate dead ends.
- A waiting elder also blocks entry into their square. The player must collect them from an adjacent square first.
- Movement does not wrap around the board edges.
- The trailing group may overlap itself while turning; there is no self-collision failure.

### 2.3 Chain state

The component stores the player position, collected elder IDs in collection order, and one trail position for each collected elder. After every valid player move, the first follower takes the player's previous square and each later follower takes the previous position of the person ahead. Newly collected elders are appended at the current tail position and spread into the trail on subsequent movement.

### 2.4 Timer and outcomes

- The timer is local component state and starts at `01:00` only after **Start Game** is pressed.
- A new game starts with three hearts displayed at the top right. Reaching `00:00` removes exactly one heart, even if some elders were collected.
- With hearts remaining, **Try Again** resets the player, collected elders, trail, and timer for another one-minute attempt without restoring hearts. The countdown pauses on the retry screen.
- Losing the third heart produces the final failure screen and allows continuing along the failure path.
- The player wins only when all seven elders have been collected and the leading player enters the golden final square.
- Entering the final square early does not end the game; the status message reports how many elders remain.
- **Play Again** on a victory or final failure screen starts a new game with three hearts. There is no free restart during an active attempt.
- **Continue** calls the supplied story `onComplete` callback when the game is mounted by the story. On the standalone `/m9b` route, it displays a temporary integration message instead.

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

There is no score, currency, backend request, or reward calculation in this prototype.

## 3. Notes / gotchas

- Character portraits are intentionally temporary emoji placeholders.
- The board configuration and one-minute duration are fixed constants near the top of `M9b.jsx`.
- Direct testing is available at `/m9b`; story use requires an `MG9B` story node to invoke the registered component.
