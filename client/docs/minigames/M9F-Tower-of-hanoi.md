# M9F Tower of Hanoi (Color Twist) — Minigame Reference

> **Author**: white-shn
> **Date modified**: 2026-10-04
> **Status**: Implemented
> **Classification**: client minigame reference
> **Summary**: Rules, state model, hint solver, and layout notes for the M9F minigame, a three-pot Tower of Hanoi where each pot has a blue and a pink side and same-colored pots can't be stacked.
>
> **References — files this doc documents or depends on:**
> - Component: `client/src/minigames/M9F.jsx`
> - Registry: `client/src/minigames/registry.js`
> - Assets: `client/src/assets/M9F/` (`bg.png`, `movesbutton.png`, `hintsbutton.png`, `resetbutton.png`, `rotatebutton.png`, `bluepot2.png`, `redpot2.png`, `stick.png`)
>
> **Change log:**
> - 2026-10-04 white-shn — Initial doc
> - 2026-10-05 white-shn — Renamed M9E to M9F

---

## 1. Overview

M9F is a Tower of Hanoi variant with a color twist. There are 3 towers and 3 pots (small, medium, large). Each pot has two painted sides, blue and pink, and only the visible side counts for the rules. The player can flip a pot, but only while holding it.

There is one pot artwork per color (`bluepot2.png`, `redpot2.png`). The three sizes are the same image rendered at three different widths.

**Rules**

- Only the top pot of a tower can be picked up.
- A pot can't be placed on a smaller pot.
- A pot can't be placed on a pot whose visible color matches its own.
- Rotating is only allowed while a pot is held.

**Start state:** all three pots on Tower 1, all showing blue.

**Goal state:** all three pots on Tower 3, with small = pink, medium = blue, large = pink (bottom to top: pink, blue, pink).

## 2. Concepts

### 2.1 State

| State | Type | Meaning |
|---|---|---|
| `towerOf` | `number[3]` | Tower index (0–2) of each pot. Index 0 = small, 1 = medium, 2 = large |
| `color` | `("blue" \| "pink")[3]` | Visible color of each pot, same indexing |
| `heldDisk` | `number \| null` | Pot currently in hand |
| `moves` | `number` | Completed placements |
| `message` / `messageType` | `string` / `info \| error \| success \| hint` | Status bar text and style |
| `hintTower` | `number \| null` | Tower highlighted by the current hint |

Stack order is never stored. It follows from the rules: pots on a tower are always ordered large to small, so the top pot is the lowest-index pot on that tower.

### 2.2 Interaction flow

1. Tap a tower to pick up its top pot (`heldDisk` is set; the pot glows).
2. Optionally tap **Rotate** to flip the held pot's color.
3. Tap another tower to place it. The move is validated by `canPlace`.
4. Tapping the origin tower puts the pot back down without counting a move.

The move counter only increases on a successful placement onto a different tower. Picking up and rotating don't count.

### 2.3 Win check

`isGoal(towerOf, color)` compares both arrays to `GOAL_TOWER_OF` and `GOAL_COLOR`. When it is true, interaction (towers, Rotate, Hints) is disabled and the trophy banner shows. **Reset** stays enabled.

### 2.4 Hint solver

`findNextHintAction(towerOf, color)` runs a breadth-first search over (tower assignment, colors) states. Each step is either a move of a top pot to another tower or a color flip of a top pot. It returns the first action of the shortest path to the goal, which the UI turns into a message and a tower highlight. The state space is tiny (3³ tower assignments × 2³ color combinations), so it runs instantly on every click.

The solver counts a rotation as an action of its own, which is why hints sometimes say "pick up … then rotate it".

### 2.5 Layout and pot sizing

Pot sizes are set in `DISK_SIZE`:

```js
const DISK_SIZE = ["w-[155px]", "w-[220px]", "w-[282px]"]; // small, medium, large
```

Both pot PNGs are wide canvases (about 660×370) with the pot filling only the middle ~55%. The widths above are canvas widths; the visible pots come out at roughly 85px, 120px and 155px. To resize, scale all three together.

## 3. Notes / Gotchas

- **Tailwind `img` max-width.** Tailwind's preflight sets `img { max-width: 100% }`, which silently caps the pots to the width of the tower box. The pot images need `max-w-none`, and the stack container needs `w-max`.
- **Transparent padding.** Because of the padding in the PNGs, the large pot's image is wider than its tower. The pot `<img>` has `pointer-events-none` so taps on that padding fall through to the tower underneath.
- **Stack overlap.** Pots overlap with `-mb-3`. Adjust it if new artwork changes the proportions.
- **Held pot position.** A held pot isn't lifted off the tower. It stays in its stack position, scaled up with a yellow glow.
- **Same-color start.** All three pots start blue and stacked. This is an intentional starting position, not something `canPlace` would allow, so the player has to rotate pots to make moves.
- **Rotation check.** Rotation is not validated against the pot below, because the pot isn't placed yet. Only placement is validated.
- **Outcome reporting.** The component doesn't currently call `useMinigameOutcome`. TODO: wire it in on win if the story flow needs a result from this minigame, and confirm the registration in `registry.js`.