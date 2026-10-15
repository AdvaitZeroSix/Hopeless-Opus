# M5 — The Lighthouse Signal

> **Author**: sparrow7559
> **Date modified**: 2026-10-06
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A two-scene puzzle. First a lighthouse intro; then a telescope
> console where the player turns two dials to bring the blur to exactly 0, watches
> the lighthouse flash a signal, and types the decoded word (`LUNA`). The player
> gets one chance to submit the word. A correct answer wins and continues the
> story; an incorrect answer loses and skips the game before continuing.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M5.jsx`](../../src/minigames/M5.jsx)
> - Rendered via: `client/src/App.jsx` (`?game=M5`)
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version.
> - 2026-10-06 — updated signal-answer logic to allow one guess only and
>   continue the story on both win and loss.
> - 2026-10-13 AdvaitZeroSix — the lighthouse intro now shows although
>   MinigameLoader pre-creates the session (`started` follows `begunAt`); Start
>   calls `/minigames/begin` so the 3-minute timer and score start there; the
>   in-game instructions no longer reopen on the first start or on resume;
>   fixed the garbled arrow on the intro's Begin signal button.

---

## 1. Overview

Default export `M5`. One inline `<style>` block, class prefix `m5-` plus generic
scene classes. Two scenes switched by local state:

1. **`lighthouse`** — a static night scene with an Instructions modal and a
   **Start Game** button.
2. **`telescope`** — the actual puzzle.


## 2. Working principle

### 2.1 The Morse target

```js
MORSE_WORD    = "LUNA"
MORSE_PATTERN = ".-.. ..- -. .-"
UNIT_MS       = 1000
```

`morseTimingConfig` expands the pattern into a list of `{ state, duration }`
steps: dot = 1 unit on, dash = 3 units on, 1 unit off between symbols, 5 units
off between letters. `StoneBeamView` walks this list on a `setTimeout` chain,
toggling the `beam-lit` class so the on-screen beam flashes the real message.

### 2.2 The lens / blur mechanic

| Constant | Value | Meaning |
|---|---|---|
| `INITIAL_BLUR` | 29 | starting blur |
| `KNOB_ONE_STEP` | 7 | Knob I changes blur by ±7 per detent |
| `KNOB_TWO_STEP` | 3 | Knob II changes blur by ±3 per detent |
| `KNOB_STEP_DEGREES` | 30 | one detent = 30° of drag |

- `TelescopeScene` holds `blur` (starts at 29). `clear = blur === 0`.
- Each `Knob` is a draggable dial (`pointerdown` / `pointermove` with pointer
  capture). It converts drag angle into whole 30° steps, keeping the sub-step
  remainder so slow drags still register. Each step calls `onStep(+1 | -1)`,
  which does `setBlur(b => b + direction * stepAmount)`.
- To reach exactly 0 from 29 the player combines the two step sizes
  (e.g. 29 − 7·2 − 3·5 = 0, or −7·2 −3·5, etc.). Clockwise adds, counter-clockwise
  subtracts. Negative and >29 values are allowed mid-solve.
- **Reset lens** sets `blur` back to 29 and remounts both knobs (via a `key`).

### 2.3 Clearing and decoding

- While `blur !== 0`: the lens shows a blurred harbour view.
- When `blur === 0`: the lens swaps to `StoneBeamView` (the flashing beam) and the
  `MorseInputForm` appears.
- `MorseInputForm`: the player types the decoded word and presses **Confirm**.
  `answer.trim().toUpperCase() === "LUNA"` → success message; otherwise a failure
  message. **Restart signal** clears the field and replays the beam from the
  start (via a `morseReset` key bump), without touching the lens.

### 2.4 State summary

| Component | State | Purpose |
|---|---|---|
| `M5` | `scene` | `"lighthouse"` \| `"telescope"` |
| `TelescopeScene` | `blur` | current blur; 0 = clear |
| `TelescopeScene` | `knobReset`, `morseReset` | keys to remount knobs / beam |
| `Knob` | `rotation`, `drag` ref | visual angle + drag bookkeeping |
| `StoneBeamView` | `pulse` | index into `morseTimingConfig` |
| `MorseInputForm` | `answer`, `result` | text field + `idle`/`success`/`failure` |

### 2.5 Scoring

None, and no `onComplete`. Success is only a message today. When wired to the
session contract the decoded word (or the fact the lens reached 0 plus the
answer) is the solution payload.

## 3. Notes / gotchas

- Restarting the whole app returns to the `lighthouse` scene (intro state is
  intentionally local).
- The knob drag maths uses `atan2`; there is no keyboard equivalent for turning a
  dial yet — an accessibility gap to close.
- The beam timing chain is real time; a slow tab / backgrounded tab will stretch
  the message.
