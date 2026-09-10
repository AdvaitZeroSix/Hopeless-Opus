# M1b — Restricted Archive

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (frontend prototype, not wired into `App.jsx`)
> **Classification**: minigame reference
> **Summary**: A three-stage "pick the right door" pattern puzzle. Each stage
> shows a numeric sequence with the last term hidden; the player picks the door
> whose value completes it. Three lives, 15-minute timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M1b.jsx`](../../src/minigames/M1b.jsx)
> - Not currently reachable via `App.jsx` — imported directly during dev.
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version.
> - Note: the briefing and instructions modals still read "Instructions to be
>   added" in the source — placeholder copy.

---

## 1. Overview

Component `OneB` (default export, file `M1b.jsx`). Inline `<style>` blocks,
class prefix `oneb-`. Ancient-library theme: three arched doors, one plaque
showing a pattern, and a "wrong door leads into darkness" jump-scare beat.

Accepts props `{ globalTimer = null, onComplete }`:
- `globalTimer` — optional string rendered as a counter chip (a future global
  countdown; the game does not drive it).
- `onComplete` — called with `{ stages: 3 }` when the player clears all stages.

## 2. Working principle

### 2.1 Stages

```js
STAGES = [
  { kind: 'flowers',   answer: 9,       choices: [8, 9, 10] },
  { kind: 'fibonacci', answer: 8,       choices: [7, 8, 9] },
  { kind: 'roman',     answer: 'XXXVI', choices: ['XXXII', 'XXXVI', 'XL'] },
]
```

Each stage renders a `Pattern` (the visible sequence with the last item blurred)
and three `LibraryDoor`s, one per `choices` entry, **shuffled** each time the
stage loads.

| Stage | Pattern shown | Logic | Answer |
|---|---|---|---|
| flowers | flowers with 5, 7, 6, 8, 7 petals → ? | +2 on the last step | 9 petals |
| fibonacci | shape groups of 1, 1, 2, 3, 5 → ? | Fibonacci | 8 shapes |
| roman | II, IV, IX, XVI, XXV → ? | squares as Roman numerals (2², 3², 4², 5², 6²) | XXXVI (36) |

### 2.2 State (local, in `OneB`)

| State | Purpose |
|---|---|
| `started` | briefing dismissed? gates the timer and input |
| `seconds` | 15 × 60 countdown |
| `lives` | starts at 3 |
| `stage` | 0–2 index into `STAGES` |
| `doors` | shuffled copy of the current stage's `choices` |
| `feedback` | `null` \| `{ type: 'correct' \| 'wrong', value, scare }` |
| `instructionsOpen` | instructions modal visibility |
| `complete` | all three stages cleared |

`locked` (derived) blocks door clicks when: not started, out of lives, time up,
complete, or feedback is showing.

### 2.3 Flow

1. Briefing modal → **Start Game** sets `started`, which starts the 1-second
   timer interval.
2. Player clicks a door:
   - **correct** → `feedback = { type: 'correct' }`; after 750 ms, advance to the
     next stage (reshuffle its doors) or, on the last stage, set `complete` and
     call `onComplete({ stages: 3 })`.
   - **wrong** → lose one life, `feedback = { type: 'wrong', scare }` where
     `scare` is randomly `'spider'` or `'deadend'`; after 1150 ms the feedback
     clears and the same stage stays.
3. Timer hitting 0 → "Time's Up". Lives hitting 0 → "Out of Lives". Both are
   terminal (the `locked`/timer effects stop).

### 2.4 Scoring

No point score — only lives and the completion callback. `onComplete` receives
`{ stages: 3 }` as the solution-shaped payload; the server would verify the run.

## 3. Notes / gotchas

- Briefing and instructions copy are placeholders ("Instructions to be added").
- Not registered in `App.jsx`; wire it through the registry when that exists.
- The jump-scare is purely visual (a `.oneb-scare` overlay on the wrong door) and
  respects nothing about reduced-motion yet.
