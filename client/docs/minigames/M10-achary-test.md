# M10 — The Beam Balance

> **Author**: [abhiraj]
> **Date modified**: 2026-10-09
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A visual mathematics puzzle. The player drags and drops Moon and Diamond weights onto a beam balance tray to match a target weight derived from background equations, featuring dynamic 2D stacking, attempts limit, and feedback banners.
> **References — files this doc documents or depends on:**
>
> - Minigame: [`client/src/minigames/M10.jsx`](../../src/minigames/M10.jsx)
>
> **Change log:**
>
> - 2026-10-03 — initial documentation created.
> - 2026-10-09 — updated to document drag-and-drop interaction, 3-attempt limit, delayed outcome reporting (`useMinigameOutcome`), `UI_POSITIONS.errorComponent` configuration, separate wrong weight & game over banners, and instructions modal pointers.

---

## 1. Overview

Default export `BeamBalanceGame`. Built with React and Tailwind CSS for layout and interactive states, combined with Container Query Width (`cqw`) units to maintain exact relative positioning across fluid screen sizes.

The game enforces a strict 16:9 aspect ratio stage, filling the remainder of the viewport with fullscreen background art. Mobile and coarse-pointer devices are restricted via `useUnsupportedDevice`.

## 2. Working Principle

### 2.1 The Math Target

```js
TARGET_WEIGHT = 7;
MOON_VALUE = 2;
DIAMOND_VALUE = 3;
```

The player deduces the weight values and target from equations embedded in the background scene, combining weights to equal 7. The valid solution with available pieces is two Moons and one Diamond ($2 \times 2 + 3 = 7$).

### 2.2 Selection and Placement (Drag & Drop)

- There are 4 Moons (`moon1` to `moon4`) and 4 Diamonds (`diamond1` to `diamond4`) rendered on the workbench.
- Weights are placed by pressing and dragging them toward the balance tray.
- Proximity snapping (`SNAP_RADIUS = 0.07`) snaps the dragged weight into the next available tray slot upon pointer release.
- Placed weights disappear from the table and render directly in the tray stack. Clicking a placed weight on the tray returns it to the table.

### 2.3 Stacking Mechanics (`getTrayPosition`)

Placed weights stack dynamically in a tiered layout:

- **Row limits:** Up to 4 weights in the bottom row, 3 in the middle, and 1 on top (max 8 weights).
- **Micro-adjustments:** `spacingCorrections` dictionary offsets widths between moon/diamond sequences.
- **State offsets:** When the balance tilts (`targetHeavier`, `equal`, or `userHeavier`), tray offsets shift to align with the tilted balance art.

### 2.4 Checking, Attempts, and Outcome Resolution

- **Attempts Limit:** The player has 3 attempts to solve the balance (`attemptsLeft`).
- **Check Balance:**
  - **Empty tray:** Warns `"Empty Tray"` without deducting attempts.
  - **Correct ($= 7$):** Sets `balanceState = "equal"`, `hasWon = true`, triggers celestial victory aura & banner, and reports victory via `useMinigameOutcome(true, onComplete)`.
  - **Incorrect ($\neq 7$):** Decrements `attemptsLeft` by 1, updates balance tilt (`userHeavier` or `targetHeavier`), and displays the `WrongWeightBanner` with contextual guidance.
  - **Loss ($0$ attempts left):** When attempts run out, displays the `GameOverBanner` ("You ran out of attempts"). Reports failure via `useMinigameOutcome(false, onComplete)` after a 2.5-second delay so the player sees the loss message first.
- **Reset:** Clears placed weights, resets balance tilt to `targetHeavier`, and restores attempts.

### 2.5 Instructions Modal

Toggled by the top-left **Instructions** button:
- Displays the rules scroll image (`ruleScroll`).
- Displays two bullet pointers directly below the image:
  - `• Check the background for equations`
  - `• Drag and drop weights`
- Features a **Close** button underneath to dismiss the modal.

### 2.6 UI Positioning & Configuration (`UI_POSITIONS`)

Centralized positioning dictionary configuring coordinate anchors:
- `beamBalance`: Scale anchor top, left, and width.
- `tableWeights`: Initial coordinates for moon and diamond weights.
- `balanceTray`: Base tray anchor, row offsets, tilt offsets, and spacing corrections.
- `errorComponent`: Configures `top` and `left` anchors (e.g., `{ top: "50%", left: "45%" }`) for positioning the Game Over banner.

### 2.7 State Summary

| Component | State | Purpose |
| --- | --- | --- |
| `BeamBalanceGame` | `placedWeights` | Array of `{id, type}` objects placed on the tray |
| `BeamBalanceGame` | `drag` | Current dragging state `{id, type, x, y}` |
| `BeamBalanceGame` | `balanceState` | Balance tilt: `"targetHeavier"`, `"equal"`, or `"userHeavier"` |
| `BeamBalanceGame` | `attemptsLeft` | Number of attempts remaining (starts at 3) |
| `BeamBalanceGame` | `hasWon` | Winning state flag |
| `BeamBalanceGame` | `hasChecked` | Tracks whether Check Balance has been clicked |
| `BeamBalanceGame` | `errorType` | `"empty"`, `"wrongWeight"`, or `null` |
| `BeamBalanceGame` | `lossReported` | Delayed flag triggering `useMinigameOutcome(false)` |
| `BeamBalanceGame` | `isInfoOpen` | Controls the instructions modal visibility |
| `useUnsupportedDevice` | `unsupported` | Restricts non-desktop viewports |

## 3. Notes / Gotchas

- **Delayed Minigame Completion:** On game over (`attemptsLeft <= 0`), `useMinigameOutcome` intentionally delays failure by 2500ms so the game over card is visible to the player prior to navigation or parent callback execution.
- **Device Guard:** Completely blocks small screens or touch-only devices with a fallback notice.
- **Container Units (`cqw`):** Interactive elements scale with the fixed 16:9 stage using container query width units (`cqw`), preserving pixel-accurate alignment across different monitor sizes.
