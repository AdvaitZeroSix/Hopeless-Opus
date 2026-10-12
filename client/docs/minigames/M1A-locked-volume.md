# M1A — The Locked Volume

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A 3D book puzzle. The player reads three riddles on the book's
> leaves, then rotates to the spine and sets three symbol dials to the answer
> sequence before a 10-minute timer runs out.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M1A.jsx`](../../src/minigames/M1A.jsx)
> - Rendered via: `client/src/App.jsx` (`?game=M1A`)
>
> **Change log:**
> - 2026-10-12 Codex — Added a pre-game instruction dialog. The in-game countdown begins when the player selects **Begin puzzle**; refreshes retain the instruction acknowledgement and resume the existing server-backed clock without resetting it.
> - 2026-09-09 sparrow7559 — first version.

---

## 1. Overview

A single self-contained component (`M1A.jsx`) with an inline `<style>` block
(class prefix: none — uses generic classes like `.book`, `.game-shell`). It
renders a CSS-3D book that flips between two faces:

- **Cover face** — a parchment page showing three riddles, each with a
  "Reveal a hint" button.
- **Spine face** — three circular dials, each cycling through five symbols.

The fantasy: decode the three riddles, then set the spine dials to the matching
three symbols to unlock the book.

## 2. Working principle

### 2.1 Content

- `riddles` — three entries (`lotus`, `moon`, `ring`), each with `text` and two
  `hints`.
- `symbolCycle = ["moon", "diamond", "lotus", "ring", "star"]` — the order each
  dial cycles through on click.
- `answerSequence` — derived from the riddles: `["lotus", "moon", "ring"]`. This
  is the solution.
- `GAME_DURATION_SECONDS = 600` (10 minutes).

### 2.2 State (all local, in the `M1A` component)

| State | Purpose |
|---|---|
| `orientation` | `"cover"` or `"spine"` — which face is showing |
| `slotSymbols` | `["", "", ""]` → each dial's current symbol |
| `timeRemaining` | counts down from 600 |
| `gameStatus` | `"playing"` \| `"won"` \| `"lost"` \| `"timed-out"` |
| `hintsUnlocked` | `{ riddleId: [bool, bool] }` — which hint cards are revealed |

### 2.3 Interaction

- **Flip the book**: the `‹` / `›` buttons, or the **ArrowLeft / ArrowRight**
  keys (ignored while a hint modal is open or the game is over).
- **Set a dial**: clicking a spine slot advances it to the next symbol in
  `symbolCycle` (wraps around).
- **Hints**: "Reveal a hint" opens a modal (rendered through a portal to
  `document.body`) with two locked cards per riddle; clicking a card unlocks that
  hint permanently for the session. Hints are free — no score cost.
- **Confirm sequence**: compares `slotSymbols` to `answerSequence` element by
  element → `gameStatus` becomes `"won"` or `"lost"`.
- **Skip puzzle**: button is present but not wired to anything yet.

### 2.4 Timer

A 1-second `setInterval` decrements `timeRemaining` while `gameStatus` is
`"playing"` or `"lost"`. At 0 it clears itself and sets `gameStatus` to
`"timed-out"`.

### 2.5 End states

A result overlay shows on any non-`playing` status:

- **won** — "The Locked Volume Opens", offers "Seal it anew" (restart, keeps the
  remaining time).
- **lost** — "The sequence is not the key", offers "Try again" (restart, keeps
  time — the player can retry until the clock runs out).
- **timed-out** — "Time has run out", no retry button.

`restart(resetTimer)` resets orientation, dials, status, and hints;
`resetTimer` also refills the clock.

### 2.6 Scoring

None. There is no score, no lives, and no `onComplete` callback — this prototype
predates the session contract. When wired into the registry it must report
`slotSymbols` as its solution payload and let the server judge it (see
`AGENTS.md` §2).

## 3. Notes / gotchas

- The `<style>` block sets global rules on `body`, `html`, `#root` — this leaks
  outside the game and must be scoped once M1A shares an app shell with other
  screens.
- The timer, action bar, and hint modal all use `position: fixed`.
- `M1A` is the only current game whose exported name matches its file name and
  `?game=` key exactly.
