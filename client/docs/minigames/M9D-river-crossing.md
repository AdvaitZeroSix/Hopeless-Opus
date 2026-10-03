# M9D — River Crossing

> **Author**: white-shn
> **Date modified**: 2026-10-03
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A win-only river-crossing puzzle. 3 priests and 3 tribals start
> on the Forest bank; the 2-seat boat ferries everyone to the Temple bank under
> a relaxed leaving-bank-only safety rule, with a boat-aware BFS hint system.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9D.jsx`](../../src/minigames/M9D.jsx)
> - Registry: `client/src/minigames/registry.js` (`MG9D`, route `/m9d`)
> - Outcome hook: `client/src/useMinigameOutcome.js`
>
> **Change log:**
> - 2026-10-03 white-shn — first version (v2 rewrite doc).

---

## 1. Overview

Default export `M9D({ onComplete })`. Single scene: a sunset river with the
Temple bank (left), the boat mid-river, and the Forest bank (right). Top bar
holds `HINT`, a `TRIPS` counter, `CROSS THE RIVER`, and `RESET`; a message
strip at the bottom shows status, hints, and the rules reminder.

There is no timer, no lives, and no score. It is a win-only puzzle: a blocked
crossing simply stays docked with a warning. The result is reported through
`useMinigameOutcome(won ? true : null, onComplete)`, so the game auto-advances
inside `/play` and idles on its win screen at the standalone `/m9d` route.

## 2. Controls

- **Mouse / touch**: tap a villager on the docked bank to seat them in the
  boat; tap a passenger in the boat to walk them ashore.
- **CROSS THE RIVER**: attempts the crossing (the only safety gate).
- **HINT**: shows the next suggested `load` / `unload` / `cross` step from the
  BFS solver, or a reset notice when unsolvable.
- **RESET**: restores the starting position (all six on Forest, empty boat on
  the right, 0 trips).

## 3. Working principle

### 3.1 The relaxed ruleset

- The docked bank may temporarily have tribals outnumber priests.
- Boarding and disembarking never check safety — only boat capacity (max 2)
  and availability on the docked bank.
- `CROSS THE RIVER` checks **only** the bank being left:
  `bankOk(p, t) = p === 0 || p >= t`, computed on bank counts that **exclude**
  the passengers already in the boat.
- The destination bank is never checked.
- An empty boat cannot cross. Trips increment only on an allowed crossing;
  blocked attempts (empty or leaving-unsafe) show a warning and change nothing.

### 3.2 Win condition

`left.p === 3 && left.t === 3 && boat empty`, checked on disembark. Sets
`phase` to `"won"` with a `All six reached the temple in N trips.` message.
A full boat sitting at the Temple is not a win — passengers must disembark.

### 3.3 State model

Canonical state — the right (Forest) bank is always derived, never stored:

```text
left: { p, t }               // temple bank, boat excluded
boat: { p, t }               // current passengers
boatSide: 'left' | 'right'   // CURRENT DOCKED SIDE, never mid-river
phase: 'docked' | 'sailing' | 'won'
crossingTo: null | side      // destination while sailing
trips: number
message: { text, tone }      // single info/warn/win message
hint: string
right = { p: 3 - left.p - boat.p, t: 3 - left.t - boat.t }
```

Animation: `cross()` keeps `boatSide` as the departure side and sets
`crossingTo` + `phase = "sailing"`. After 700ms the timer docks:
`boatSide = crossingTo`, `crossingTo = null`, `phase = "docked"`. The boat
renders `crossingTo` while sailing and `boatSide` otherwise. Input is locked
unless `phase === "docked"`.

### 3.4 Hint solver

Boat-aware BFS over the full state `(lp, lt, bp, bt, side)` with invariants
`bp + bt <= 2` and non-negative derived bank counts. Successors use exactly
the game predicates:

- `load p/t`: boat space + docked-bank availability, no safety check.
- `unload p/t`: boat availability, no safety check.
- `cross`: `canCross` — non-empty plus `bankOk` on the leaving bank only.

Returns the shortest `load | unload | cross` path; the UI renders the first
step. `null` means unsolvable from here (drives the stuck notice). Because the
solver shares `bankOk` / `canCross` with gameplay, it never solves a
simplified version of the puzzle.

### 3.5 State summary

| State | Values | Purpose |
|---|---|---|
| `left` | `{ p, t }` | people on the Temple bank |
| `boat` | `{ p, t }` | current passengers |
| `boatSide` | `"left"` \| `"right"` | docked side (departure side while sailing) |
| `phase` | `"docked"` \| `"sailing"` \| `"won"` | interaction lock + win flag |
| `crossingTo` | `null` \| side | destination while sailing |
| `trips` | number | successful crossings only |
| `message` | `{ text, tone }` | `info` \| `warn` \| `win` status line |
| `hint` | string | current hint text |

## 4. Gotchas

- Do not reintroduce a both-banks check: the destination stays unchecked.
- Do not flip `boatSide` at departure; use `crossingTo` + `phase`.
- Do not put side effects (win/message) inside a state updater — win is
  derived and reported via `useMinigameOutcome`.
- Keep the right bank derived; never store it.
