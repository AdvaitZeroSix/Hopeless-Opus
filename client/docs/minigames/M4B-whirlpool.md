# M4B — The Drowned Bloom (Whirlpool)

> **Author**: sparrow7559
> **Date modified**: 2026-10-12
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A dive-into-the-whirlpool ring puzzle. On the ocean surface the
> player descends; underwater they rotate four concentric rings to align a
> scattered circular relic within a 15-second round while the screen blurs and sways.
> Three lives, 15-minute global timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M4B.jsx`](../../src/minigames/M4B.jsx)
> - Images: M4B entries in `client/src/story/cloudinaryAssetMap.json` — `pregame.png`, `gamebg.png`, `gamecircle.png`, `foundclue.png`
> - Preloading: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) — `MG4B`, route `/m4b`
> - Loader: [`client/src/components/MinigameLoader.jsx`](../../src/components/MinigameLoader.jsx)
>
> **Change log:**
> - 2026-10-12 sashamakam — show a pre-start instruction panel, defer M4B's
>   server timer until Start game, restore Out/In ring retention with a reset
>   after life loss, accept 8° alignment, remove replay from every end screen,
>   constrain the game to the viewport, and refresh the shared instructions.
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
| `instructions` | Modal instructions over the surface artwork; **Start game** is pinned at the bottom. A new game/timer starts only when clicked. |
| `ocean` | Surface scene, HUD, an **IN** button to descend |
| `game` | Underwater; the canvas ring puzzle + round timer + **OUT** button |
| `win` / `gameover` | End card with **Continue** only; no **Play again** after a win, global timeout, or exhausted lives. |

### 2.2 Timers

| Constant | Value | Role |
|---|---|---|
| `GAME_SECONDS` | 15 × 60 | **global** countdown, runs on `ocean` and `game` |
| `ROUND_SECONDS` | 15 | **local** countdown, runs only inside `game` |

Both timers are deadline-based (`Date.now()` compared against a stored
`globalDeadline` / `localDeadline` ref) and ticked by `setInterval` (200 ms
global, 200 ms local) so they stay accurate if the tab stutters.

- The shared loader only reads M4B status while loading. **Start game** creates
  the server session; its `startedAt` sets the global deadline. A failed start
  stays on the panel with an error and cannot start local play.
- Already-started server sessions resume at the surface with their remaining
  time/lives. Reopening cannot pause or restart that global timer.
- Global time continues during transitions and the info popup. Voluntary
  Out/In preserves ring angles and renews only the 15-second dive timer.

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
| `transition` | `null` or `dive-cover`, `dive-reveal`, `surface-cover`, `surface-reveal` |
| `infoOpen` | instructions panel toggle in the HUD |
| `globalSeconds` / `localSeconds` | displayed time, recomputed each tick |
| `lives` | starts at 3 |
| `starting` / `startPendingRef` / `startError` | duplicate-start guard and failed-start feedback |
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
- **Play again** is never shown on an end screen. **Continue** retains the
  existing story/navigation flow after a win or any loss.
- Ring retention applies within the mounted game across Out/In, not browser
  reloads. A new game or a lost life clears the angles.

### 2.7 Scoring

The existing `useMinigameOutcome` hook reports the win/lose result to the
loader through `onComplete`; this game does not calculate a points score.

## 3. Notes / gotchas

- The puzzle is canvas-drawn; screen readers get only the canvas `aria-label`.
  Alignment is mouse/touch drag only — no keyboard path.
- `enterWater` / `returnToSurface` use `setTimeout` for the transition; all
  transition timeouts are cleared on unmount via `clearTransitionTimer`, and
  countdown intervals clean themselves up in their effects.
- The game is fixed to the viewport with page scrolling locked only while
  mounted. Long instructions scroll inside their panel, leaving **Start game**
  visible. The translucent info popup uses the same concise instructions.
- Direct play is available at `/m4b`; `/play` uses the same component in-story.
