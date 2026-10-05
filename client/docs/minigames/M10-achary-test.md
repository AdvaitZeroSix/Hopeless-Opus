# M10 — The Beam Balance

> **Author**: [abhiraj]
> **Date modified**: 2026-10-03
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A visual mathematics puzzle. The player clicks to select and move Moon and Diamond weights onto a beam balance to exactly match a hidden target weight, featuring dynamic 2D stacking logic.
> **References — files this doc documents or depends on:**
>
> - Minigame: [`client/src/minigames/M10.jsx`](https://www.google.com/search?q=../../src/minigames/M10.jsx)
>
> **Change log:**
>
> - 2026-10-03 — initial documentation created.

---

## 1. Overview

Default export `BeamBalanceGame`. Uses Tailwind CSS for general layout and interactive states, combined with inline styles heavily reliant on Container Query Width (`cqw`) units to maintain exact relative positioning across fluid screen sizes.

The game forces a strict 16:9 aspect ratio stage, filling the remainder of the viewport with a blurred background (letterboxing). It actively restricts usage on mobile devices via a media query guard.

## 2. Working principle

### 2.1 The Math Target

```js
TARGET_WEIGHT = 7;
MOON_VALUE = 2;
DIAMOND_VALUE = 3;
```

The player must combine weights to exactly equal 7. The only valid solution using the provided denominations is two Moons and one Diamond ($2 \times 2 + 3 = 7$).

### 2.2 Selection and Placement

- There are 4 Moons (`moon1` to `moon4`) and 4 Diamonds (`diamond1` to `diamond4`) rendered on the "table".
- Clicking a table weight sets it as `selectedWeight` (highlighted via drop-shadow and brightness).
- Clicking the `Beam Balance` image transfers the `selectedWeight` into the `placedWeights` array.
- Transferred weights disappear from the table (filtered out during the map render) and re-render on the balance tray.

### 2.3 Stacking Mechanics (`getTrayPosition`)

When weights are placed on the balance, they dynamically stack in a pyramid-like structure:

- **Row limits:** Up to 4 weights in the bottom row, 3 in the middle, and the rest on top.
- **Micro-adjustments:** Because Moons and Diamonds have different visual widths, a `spacingCorrections` dictionary adjusts the horizontal offset of a weight based on the combination of the previous and current weight type (e.g., `"diamond-moon": -0.3`).
- **State offsets:** When the balance tips (e.g., from `targetHeavier` to `userHeavier`), the entire stack shifts downward (`top` +12.3) and slightly right (`left` +1.2) to match the new tray position in the swapped background asset.

### 2.4 Checking and Resolution

- **Check Balance**: Calculates `(moonCount * 2) + (diamondCount * 3)`.
- `=== 7`: Updates state to `equal`, swaps balance image, sets `hasWon = true`.
- `> 7`: Updates state to `userHeavier`, swaps balance image, sets `hasWon = false`.
- `< 7`: Updates state to `targetHeavier`, swaps balance image, sets `hasWon = false`.

- **Reset**: Clears `placedWeights`, resets state to `targetHeavier`, clears win/check states.
- **Rules**: Opens a modal overlay displaying the rule scroll image (`isInfoOpen`).

### 2.5 State summary

| Component              | State                  | Purpose                                   |
| ---------------------- | ---------------------- | ----------------------------------------- | --------- | --------------- |
| `BeamBalanceGame`      | `placedWeights`        | Array of `{id, type}` objects on the tray |
| `BeamBalanceGame`      | `selectedWeight`       | The weight currently queued for placement |
| `BeamBalanceGame`      | `balanceState`         | `"targetHeavier"`                         | `"equal"` | `"userHeavier"` |
| `BeamBalanceGame`      | `hasWon`, `hasChecked` | Controls success/failure banner rendering |
| `BeamBalanceGame`      | `isInfoOpen`           | Toggles the rule scroll modal             |
| `useUnsupportedDevice` | `unsupported`          | Tracks desktop vs. mobile/touch viewports |

### 2.6 Scoring

None, and no `onComplete` callback is implemented. Success triggers an animated "Perfect Balance Achieved" banner.

## 3. Notes / gotchas

- **Device Guard:** The `UNSUPPORTED_QUERY` (`(max-width: 899px), (pointer: coarse) and (hover: none)`) completely blocks rendering the game on mobile phones, tablets, or small browser windows, displaying a fallback message instead.
- **Responsive Geometry:** The container relies on `containerType: "size"`. All UI coordinates (top/left) are hardcoded as percentages or `cqw` to guarantee that clickable areas and nested weights always align perfectly with the background image art, regardless of absolute screen resolution.
- **Image Swapping vs Animation:** The scale tipping is not CSS-animated. It relies on instantly swapping the base image (`getCurrentBalanceImage`) while CSS `transition-all` on the child weights allows them to smoothly slide to their new calculated tray coordinates.
