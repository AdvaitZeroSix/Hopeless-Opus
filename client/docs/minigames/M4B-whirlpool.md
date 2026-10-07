# M4B — The Drowned Bloom (Whirlpool)

> **Author**: sparrow7559
> **Date modified**: 2026-10-06
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A dive-into-the-whirlpool ring puzzle. On the ocean surface the
> player descends; underwater they rotate four concentric rings to align a
> scattered circular relic within a 15-second round while the screen blurs and sways.
> Three lives, 15-minute global timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M4B.jsx`](../../src/minigames/M4B.jsx)
> - Images: `client/src/assets/m4b/` — `pregame.png`, `gamebg.png`, `gamecircle.png`, `foundclue.png`
> - Preloading: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) — `MG4B`, route `/whirlpool`
>
> **Change log:**
> - 2026-10-06 sashamakam — preserve ring progress across voluntary exits,
>   reset it after a lost life, add a narrow solved tolerance, remove replay
>   after all lives are lost, store the four images locally under `assets/m4b/`,
>   and follow the numbered minigame file and document naming convention.
> - 2026-09-09 sparrow7559 — first version.

---

## 1. Overview

Default export `M4B`. Layout and styling use Tailwind classes directly in the
JSX; the component uses `lucide-react` icons (`Heart`, `Info`, `Waves`). The
puzzle is drawn on a `<canvas>`, not the DOM.

Theme: "The Drowned Bloom" — a scattered circular relic under a whirlpool that the player
must restore before the sea takes their time and lives.

## 2. Working principle

### 2.1 Screens

State machine in `screen`: `instructions → ocean → game → (win | gameover)`, with
a `transition` overlay (`dive` / `surface`) animating between `ocean` and `game`.

| Screen | What it is |
|---|---|
| `instructions` | Numbered how-to card + **Start game** |
| `ocean` | Surface scene, HUD, an **IN** button to descend |
| `game` | Underwater; the canvas ring puzzle + round timer + **OUT** button |
| `win` / `gameover` | End card. **Play again** remains available after a win or global timeout, but is removed after all three lives are lost. |

### 2.2 Timers

| Constant | Value | Role |
|---|---|---|
| `GAME_SECONDS` | 15 × 60 | **global** countdown, runs on `ocean` and `game` |
| `ROUND_SECONDS` | 15 | **local** countdown, runs only inside `game` |

Both timers are deadline-based (`Date.now()` compared against a stored
`globalDeadline` / `localDeadline` ref) and ticked by `setInterval` (200 ms
global, 100 ms local) so they stay accurate if the tab stutters.

- Global timer reaches 0 → `gameover`.
- Local timer reaches 0 → lose one life, surface back to `ocean`; if that was the
  last life → `gameover`. Guarded by a `localExpired` ref so it fires once.

### 2.3 The ring puzzle (`FlowerPuzzle`, canvas)

- `RING_BOUNDS = [180, 135, 90, 45, 0]` — radii of the four concentric rings.
- When there is no saved ring state, it picks a random base angle and applies
  four fixed offsets `[0, 57, 143, 238]`, so the circular relic starts scattered
  across the rings.
- `ARTWORK_PERIOD = 360` — alignment is checked across one complete rotation.
- Pointer down inside a ring selects it (only the selected ring glows); dragging
  rotates that ring by the pointer's angular delta.
- Ring angles are stored in the parent `ringAnglesRef`, so pressing **OUT** and
  descending again preserves every rotation. Re-entry restarts the 15-second
  local timer. A round timeout clears the saved angles, so the next life starts
  with a newly scrambled relic.
- On pointer up, `finish()` checks whether every ring is within **8°** of ring 0.
  If so: snap all rings equal, mark solved, and after 350 ms call `onSolved` →
  `win`.

### 2.4 Difficulty pressure

In `GameScreen`, `danger = 1 - localSeconds / ROUND_SECONDS` drives blur and
rotation on the puzzle shell, so as the round timer
drops the puzzle becomes blurrier and sways more. `LocalTimer` also shifts colour
green → yellow → red at 10 s and 5 s.

### 2.5 State summary (`M4B`)

| State / ref | Purpose |
|---|---|
| `screen` | which screen is showing |
| `transition` | `null` \| `'dive'` \| `'surface'` overlay |
| `infoOpen` | instructions panel toggle in the HUD |
| `globalSeconds` / `localSeconds` | displayed time, recomputed each tick |
| `lives` | starts at 3 |
| `gameOverReason` | distinguishes global-time loss from exhausting all lives |
| `ringAnglesRef` | keeps current ring rotations across voluntary Out/In navigation |
| `globalDeadline` / `localDeadline` / `transitionTimer` / `localExpired` | refs for timing bookkeeping |

### 2.6 Win / lose

- **Win** — align the circular relic before the round timer expires.
- **Lose** — lose all three lives (each from a round timeout), or the global
  15-minute timer hits 0.
- Pressing **OUT** before the round ends returns to the surface safely;
  re-entering keeps the ring positions and restarts the local timer.
- Losing a life clears the ring positions, so the next dive starts with a new
  scramble.
- **Play again** is not shown when all three lives are gone. It remains available
  after a win or a global-timer loss.

### 2.7 Scoring

The existing `useMinigameOutcome` hook reports the win/lose result to the
loader through `onComplete`; this game does not calculate a points score.

## 3. Notes / gotchas

- The puzzle is canvas-drawn; screen readers get only the canvas `aria-label`.
  Alignment is mouse/touch drag only — no keyboard path.
- `enterWater` / `returnToSurface` use `setTimeout` for the transition; all
  timers are cleared on unmount via `clearTransitionTimer`.
- Direct play is available at `/whirlpool` through the minigame registry.
