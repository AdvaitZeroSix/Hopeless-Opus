# The Drowned Bloom (Whirlpool)

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (frontend prototype) — current default screen
> **Classification**: minigame reference
> **Summary**: A dive-into-the-whirlpool ring puzzle. On the ocean surface the
> player descends; underwater they rotate four concentric rings to align a
> scattered flower within a 15-second round while the screen blurs and sways.
> Three lives, 15-minute global timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/WhirlpoolGame.jsx`](../../src/minigames/WhirlpoolGame.jsx)
> - Styles: [`client/src/minigames/WhirlpoolGame.css`](../../src/minigames/WhirlpoolGame.css)
> - Background asset: `client/src/assets/ocean-whirlpool.png`
> - Rendered via: `client/src/App.jsx` — the **default** when `?game=` is absent or unrecognised
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version.

---

## 1. Overview

Default export `WhirlpoolGame`. Styles in the co-located `WhirlpoolGame.css`;
uses `lucide-react` icons (`Heart`, `Info`, `Waves`). The puzzle grid is drawn on
a `<canvas>`, not the DOM.

Theme: "The Drowned Bloom" — a broken flower under a whirlpool that the player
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
| `win` / `gameover` | End card with **Play again** |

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
- On mount (and whenever `scrambleKey` changes) it picks a random base angle and
  four fixed offsets `[0, 18, 39, 59]`, so each ring's copy of the flower starts
  rotated differently — the flower looks shattered across the rings.
- `PETAL_PERIOD = 72` — the flower has 5-fold symmetry (360/5), so alignment is
  modulo 72°.
- Pointer down inside a ring selects it (only the selected ring glows); dragging
  rotates that ring by the pointer's angular delta.
- On pointer up, `finish()` checks whether every ring is within **4°** of ring 0
  (using a modulo-72 `difference`). If so: snap all rings equal, mark solved, and
  after 350 ms call `onSolved` → `win`.

### 2.4 Difficulty pressure

In `GameScreen`, `danger = 1 - localSeconds / ROUND_SECONDS` drives CSS custom
properties `--blur` and `--woozy` on the puzzle shell, so as the round timer
drops the puzzle becomes blurrier and sways more. `LocalTimer` also shifts colour
green → yellow → red at 10 s and 5 s.

### 2.5 State summary (`WhirlpoolGame`)

| State / ref | Purpose |
|---|---|
| `screen` | which screen is showing |
| `transition` | `null` \| `'dive'` \| `'surface'` overlay |
| `infoOpen` | instructions panel toggle in the HUD |
| `globalSeconds` / `localSeconds` | displayed time, recomputed each tick |
| `lives` | starts at 3 |
| `scrambleKey` | bumped on each dive to reshuffle the flower |
| `globalDeadline` / `localDeadline` / `transitionTimer` / `localExpired` | refs for timing bookkeeping |

### 2.6 Win / lose

- **Win** — align the flower before the round timer expires.
- **Lose** — lose all three lives (each from a round timeout), or the global
  15-minute timer hits 0.
- Pressing **OUT** before the round ends returns to the surface safely;
  re-entering reshuffles the flower (`scrambleKey`).

### 2.7 Scoring

No points, no `onComplete`. Win/lose is terminal local state.

## 3. Notes / gotchas

- The puzzle is canvas-drawn; screen readers get only the canvas `aria-label`.
  Alignment is mouse/touch drag only — no keyboard path.
- `enterWater` / `returnToSurface` use `setTimeout` for the transition; all
  timers are cleared on unmount via `clearTransitionTimer`.
- This is the file that renders when you open the client with no `?game=` param.
