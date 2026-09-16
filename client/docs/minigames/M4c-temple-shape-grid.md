# M4c — Temple Shape Grid

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (frontend prototype, not wired into `App.jsx`)
> **Classification**: minigame reference
> **Summary**: A 6×6 Sudoku-style puzzle played with six shapes instead of
> digits. Twelve cells are fixed; the player cycles the rest to the one
> arrangement that matches the temple's solution. Three lives, two hints,
> 15-minute timer.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M4c.jsx`](../../src/minigames/M4c.jsx)
> - Not currently reachable via `App.jsx` — imported directly during dev.
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version.
> - Note: briefing and instructions modals still show "Instructions to be added".

---

## 1. Overview

Component `M4c` (default export). Inline `<style>` blocks, class prefix `m4c-`.
Stone-temple frame around a 6×6 grid; a legend on the side names the six
"light types" (shapes). Props `{ globalTimer = null, onComplete }` —
`onComplete` is called with `{ board }` on success.

## 2. Working principle

### 2.1 The grid

- Six shapes: `CIRCLE, TRIANGLE, SQUARE, STAR, DIAMOND, HEXAGON`.
- `SOLUTION` — a fixed 6×6 Latin-square-style layout (each row is a rotation of
  the shape list). This is the single accepted answer.
- `FIXED` — a `Set` of 12 `"row-col"` keys that are pre-filled from `SOLUTION`
  and cannot be edited.
- `CYCLE = [EMPTY, ...SHAPES]` — clicking an editable cell advances it to the
  next value in this list (wraps).
- `initialBoard()` — `SOLUTION` with every non-fixed cell blanked to `EMPTY`.

### 2.2 Validity vs. the solution

The puzzle distinguishes **valid** (no rule broken) from **correct** (equals
`SOLUTION`).

`collectConflicts(board)` returns the set of cells that violate a group rule:

- **Rows** — a value may not exceed its allowed count in that row.
- **Columns** — same.
- **3×3 regions** — the four 3×3 blocks; the allowed count per value comes from
  `regionValueCounts`, precomputed from `SOLUTION` (so a region that legitimately
  holds a value twice is allowed to).

### 2.3 State (local, in `M4c`)

| State | Purpose |
|---|---|
| `board` | current 6×6 array of shape values |
| `lives` | starts at 3 |
| `hints` | starts at 2 |
| `errors` | `Set` of conflicting cell keys, from the last submit |
| `hinted` | `Set` of cell keys filled by a hint (styled with a glow) |
| `hasStarted` | briefing dismissed? gates timer + input |
| `secondsRemaining` | 15 × 60 countdown |
| `complete` | solved |
| `message` | status line text |

`locked` (derived): not started, out of lives, complete, or time up.

### 2.4 Actions

- **Click a cell** — `cycleCell`: advances the value, and clears that cell from
  `errors` / `hinted` and any message. Fixed cells and a locked board do nothing.
- **Submit** — `submit()`:
  1. `collectConflicts` → if any, mark them red, **lose one life**, stop.
  2. If any cell is still `EMPTY` → "board is incomplete", stop (no life lost).
  3. If valid and full but `!== SOLUTION` → "valid but does not match the temple
     pattern", stop (no life lost).
  4. If it equals `SOLUTION` → `complete = true`, call `onComplete({ board })`.
- **Hint** — `hint()`: costs one hint. Picks the first editable `EMPTY` cell
  (or, if none, the first editable wrong cell), sets it to its `SOLUTION` value,
  and marks it in `hinted`.

### 2.5 End states

- **Time up** — "Time's Up" (`role="alert"`), board locked.
- **Out of lives** — "Out of Lives", board locked.
- **Complete** — success message; `onComplete` fired.

### 2.6 Scoring

No point score. Lives (3) and hints (2) are the only economy. Solution payload
for the future server contract is the final `board`.

## 3. Notes / gotchas

- Only an exact match to `SOLUTION` wins — a different valid Latin square is
  rejected by design (step 3 above).
- Briefing/instructions copy are placeholders.
- Region borders are drawn with `nth-child` rules in the `<style>` block; changing
  the grid size breaks them.
