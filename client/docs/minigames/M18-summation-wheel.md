# M18 — Summation Wheel

> **Author**: abhiraj
> **Date modified**: 2026-10-16
> **Status**: Implemented
> **Classification**: minigame reference
> **Summary**: A concentric radial arithmetic puzzle set in an ancient stone vault chamber. The player rotates two concentric rings under a 5-minute countdown to align 12 radial columns such that every column sums to a target value (15).
>
> **References — files this doc documents or depends on:**
> - Minigame source: [`client/src/minigames/M18.jsx`](../../src/minigames/M18.jsx)
> - Processed image assets: [`client/src/assets/M18/`](../../src/assets/M18/)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js)
>
> **Change log:**
> - 2026-10-16 AdvaitZeroSix — bottom controls no longer cover the wheel's lowest numbers: ring step buttons and Skip / Instructions / Hint share one row (panel 166px → 85px), the control wrapper is click-through, and the wheel height is capped to the space above the panel on short or narrow windows. Moved the timer pill to the top-left and the Target pill to the top-right so they no longer cover the `XV` engraving, and shortened the revealed-hint sentence to one line so the bottom panel stays 85px tall. Shrank the `XV` block and its caption, and fixed it sitting off-centre once the hint was taken (the hint-time `scale-110` shifted it left, and letter-spacing added trailing space). Documented that the hint is client-limited to one use.
> - 2026-10-09 — defeat resolution update: aligned failure overlay with winning style; replaced full-wheel circular mask and hourglass emoji with a compact, localized dark text backdrop displaying rose "Vault Remains Closed" text centered over the wheel.
> - 2026-10-09 — winning resolution update: deferred `onComplete(true)` by 2500ms via `setTimeout` to show the win message before calling the winning API; simplified celebration overlay to a green "Vault Unlocked" text with a localized dark text backdrop (no emojis, no full-wheel mask).
> - 2026-10-08 — converted all typography to `Cinzel` serif; enlarged UI controls; redesigned instructions modal with rustic stone/parchment aesthetic; etched Roman numeral `XV` into stone chamber masonry as the target clue.
> - 2026-10-08 — integrated 5-minute client-side countdown timer persisted via `localStorage` (`m18_timer`); replaced top header title with live countdown pill; added defeat resolution on expiration and "Time's Up!" lock overlay.
> - 2026-10-08 — documented M18 component architecture, rotation math, hit testing, responsive cover scaling, and victory resolution.
> - 2026-10-08 — resolved edge black bars by transitioning stage to viewport-covering `max()` scaling while locking wheel coordinates to stone aperture.
> - 2026-10-08 — integrated `background.jpeg` chamber environment with pixel-aligned central stone circular portal.
> - 2026-10-08 — eliminated middle ring rotation skipping glitch via differential angle delta tracking and functional state updates.
> - 2026-10-07 — visual rendering migration from SVG vector rings to 4 stacked PNG artwork layers with overlay SVG numerals.

---

## 1. Overview

`M18` (Summation Wheel) is a responsive radial math puzzle rendered within an ancient stone vault chamber. A large bronze-and-stone mechanical dial is embedded directly into a circular aperture carved into the chamber masonry.

The wheel consists of three concentric numerical bands divided into 12 radial sectors (30° each):
- **Ring 0 (Outer Ring)**: Fixed in place; never rotates.
- **Ring 1 (Middle Ring)**: Rotatable clockwise or counter-clockwise.
- **Ring 2 (Inner Ring)**: Rotatable clockwise or counter-clockwise.
- **Center Hub**: Fixed decorative brass knob displaying the puzzle target state.

The player's goal is to rotate the middle and inner rings until the three numbers in every single radial column add up to the exact target sum (`15`).

```
                    [Col 0] (12 o'clock, 0°-30°)
                    Outer (L0)  : 8
                    Middle (L1) : 0  (when solved)
                    Inner (L2)  : 7  (when solved)
                    -----------------------------
                    Column Sum  : 15
```

---

## 2. Controls & Interaction

### 2.1 Pointer / Touch Dragging
- Players can drag either rotatable ring directly around the wheel center.
- **Radial Hit-Testing**: Distance from container center determines which ring receives drag events:
  - **Inner Ring (Ring 2)**: `[10.9%, 21.0%)` radius.
  - **Middle Ring (Ring 1)**: `[21.0%, 29.5%]` radius.
  - Outer ring (`> 29.5%`) and center hub (`< 10.9%`) are inactive for rotation.
- **Snap-to-Sector**: Upon pointer release, the ring calculates the nearest 30° sector (`Math.round(angle / 30) % 12`) and smoothly animates into place along the shortest circular arc (`getClosestTargetAngle`).
- **Seamless Wrap Tracking**: Dragging tracks angular deltas between move events rather than absolute pointer angles. Angular jumps crossing the 0°/360° vertical seam are normalized (`delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta`), preventing 360° unwind spins or skipped sector steps.

### 2.2 Step Buttons
- Dedicated step buttons below the wheel allow single-sector discrete steps:
  - **Ring 1 (Mid)**: `↺` (CCW, -30°) and `↻` (CW, +30°).
  - **Ring 2 (Inner)**: `↺` (CCW, -30°) and `↻` (CW, +30°).
- Step operations use functional React state updaters (`prev => ...`), preventing dropped steps or stale closures during rapid consecutive clicks within the 450ms CSS transition.

### 2.3 5-Minute Countdown Timer
- **Countdown Duration**: Starts at 5 minutes (`300` seconds) and decrements by 1 second via `setInterval`.
- **Client Persistence**: Automatically saves remaining seconds to `localStorage` under key `"m18_timer"` upon every tick, preserving elapsed time across browser refreshes.
- **Timeout Lockout**: Reaching `0:00` halts further interactions, disables step buttons, prevents ring dragging, and presents a "Time's Up!" lockout overlay.

### 2.4 Auxiliary Controls
- **Instructions**: Toggles an enlarged rustic stone-and-parchment modal outlining the core alignment rules, drag/step controls, and countdown timer. Opens automatically on first launch with an "Enter Chamber" CTA.
- **Hint (Chamber Guidance)**: Rather than revealing `15` directly in the UI button, the hint activates a luminous amber aura on the Roman numeral **`XV`** etched into the stone masonry arch above the aperture hole, with bottom guidance directing the player to inspect the wall inscription. A player gets **one** hint: the button disables once the target is revealed. The server records it (`hintsUsed`) but has no cap for MG18 (`maxHints: 0` means "no limit" in `/minigames/hint`), so the limit is enforced by the client only.

---

## 3. Working Principle & Mathematics

### 3.1 Data Model & Column Calculation

```javascript
const PUZZLE_DATA = [
  [8, 7, 9, 1, 5, 7, 6, 2, 3, 8, 4, 0], // L0 (Outer Base - Fixed)
  [2, 7, 8, 4, 3, 9, 0, 8, 1, 5, 9, 6], // L1 (Middle - Rotates)
  [4, 3, 8, 6, 7, 0, 5, 9, 1, 2, 7, 6], // L2 (Inner - Rotates)
];

const SECTORS = 12;
const ANGLE_PER_SECTOR = 30; // 360 / 12
const TARGET_SUM = 15;
const INITIAL_OFFSETS = [0, 4, 9];
```

For any column `col` ($0 \le \text{col} < 12$ clockwise from 12 o'clock), the number contributing from ring `layer` with discrete sector offset `offset` is looked up via modulo subtraction:

$$\text{dataIndex} = (\text{col} - \text{offset} + 12) \pmod{12}$$

$$\text{colSum}[\text{col}] = \sum_{\text{layer}=0}^{2} \text{PUZZLE\_DATA}[\text{layer}][(\text{col} - \text{offsets}[\text{layer}] + 12) \pmod{12}]$$

### 3.2 Initial State vs. Solution

- **Initial Offsets**: `[0, 4, 9]`
  - Column sums: `[15, 19, 18, 12, 16, 15, 16, 13, 12, 21, 7, 16]`
  - Only columns 0 and 5 match 15 (2 / 12 aligned).
- **Unique Solution Offsets**: `[0, 6, 8]`
  - Ring 1 (Middle): Rotate from offset 4 to **6** (+2 steps CW).
  - Ring 2 (Inner): Rotate from offset 9 to **8** (-1 step CCW).
  - At `[0, 6, 8]`, all 12 radial columns equal 15 simultaneously:
    - Col 0: $8 + 0 + 7 = 15$
    - Col 1: $7 + 8 + 0 = 15$
    - Col 2: $9 + 1 + 5 = 15$
    - Col 3: $1 + 5 + 9 = 15$
    - Col 4: $5 + 9 + 1 = 15$
    - Col 5: $7 + 6 + 2 = 15$
    - Col 6: $6 + 2 + 7 = 15$
    - Col 7: $2 + 7 + 6 = 15$
    - Col 8: $3 + 8 + 4 = 15$
    - Col 9: $8 + 4 + 3 = 15$
    - Col 10: $4 + 3 + 8 = 15$
    - Col 11: $0 + 9 + 6 = 15$

### 3.3 Win & Loss Conditions

- **Victory (`isSolved`)**:
  - Condition: `sums.every(s => s === TARGET_SUM)`.
  - Action: Immediately displays the green `"Vault Unlocked"` text banner with a localized dark text box over the wheel (with zero full-wheel black overlay or emojis). Local storage key `"m18_timer"` is cleared immediately, and `onComplete(true)` is deferred by 2500ms via `setTimeout` to ensure the win message is visible before triggering the winning API call and scene progression.
- **Defeat (`timeUp`)**:
  - Condition: `timeLeft <= 0 && !isSolved`.
  - Action: Displays the rose `"Vault Remains Closed"` text banner with a localized dark text box over the center of the wheel (matching the win condition's compact presentation with zero full-wheel overlay or emojis). Clears `"m18_timer"`, disables ring dragging and step buttons, and defers `onComplete(false)` by 2500ms via `setTimeout` to report failure.

---

## 4. Rendering Architecture

### 4.1 Layer Stacking (Bottom to Top)
The visual presentation combines 4 high-resolution PNG texture layers with lightweight SVG text overlays:

1. **Background**: `background.jpeg` (`1024 × 572`), centered and scaled to cover the viewport.
2. **Masonry Inscription**: Roman numeral `XV` etched into the stone arch above the aperture hole at `top: 5.5%`, illuminating (amber glow, no scale-up) when Hint is active. The numeral and its "Chamber Clue" caption add left padding equal to their letter-spacing so the trailing space does not push them left of the wheel's centre. Do not add a Tailwind `scale-*` class to this block: the `scale` property applies before its inline `translate(-50%)`, which shifts it off-centre.
3. **Layer 1 (Outer Fixed)**: `layer1.png` + fixed SVG text for Ring 0 numbers in `Cinzel` font.
4. **Layer 2 Wrapper (Middle Rotating)**: `<div>` rotated by `currentVisualAngles[1]`, containing `layer2.png` + SVG text for Ring 1 numbers in `Cinzel` font.
5. **Layer 3 Wrapper (Inner Rotating)**: `<div>` rotated by `currentVisualAngles[2]`, containing `layer3.png` + SVG text for Ring 2 numbers in `Cinzel` font.
6. **Layer 4 (Center Hub Fixed)**: `layer4.png` (brass hub boss).
7. **Fixed Top SVG Overlay**:
   - 12 outer rim circular badges displaying real-time column sums in `Cinzel` font.
   - Central circular disc displaying `TARGET` and `?` (revealing `15` upon solve).
   - Optional calibration guides (`DEBUG_CALIBRATION = true`).
8. **Solved Celebration Text**: Localized dark text box displaying green "Vault Unlocked" text over the center of the wheel when `isSolved` is true.
9. **Time's Up Failure Text**: Localized dark text box displaying rose "Vault Remains Closed" text over the center of the wheel when `timeUp && !isSolved` is true (matching the victory text style).

### 4.2 Artwork Calibration
All raw ring assets share a slight eccentric center in their transparent frames at $Y \approx 47.38\%$. To ensure rotation around $(50\%, 50\%)$ produces zero visual wobble:
- Images apply `transform: translate(0, 2.62%)` with `transformOrigin: "50% 47.38%"`.
- Minor radial scaling for Layer 3 (`1.025`) and Layer 4 (`1.08`) guarantees smooth overlap between adjacent rings without visible background gaps.

### 4.3 Responsive Viewport Cover Scaling
To prevent black letterbox bars on wide monitors, resized browser windows, or windowed mode with browser chrome/taskbars:

```css
/* Stage Container */
width: max(100vw, calc(100dvh * (1024 / 572)));
height: max(100dvh, calc(100vw * (572 / 1024)));
position: absolute;
left: 50%;
top: 50%;
transform: translate(-50%, -50%);
```

- **Zero Black Bars**: Because `max()` is evaluated against both viewport width and height, the background artwork always fills 100% of the visible area.
- **Aperture Connection**: The wheel is positioned inside this stage at `left: 50%`, `top: 48.25%`, with a height of `min(76%, 100% − 225px)` (`min(76%, 100% − 265px)` below 1100px wide) so the bottom controls never cover its lowest numbers on short or narrow windows; on tall windows this is the original `76%`. Because the background image and wheel share the exact same stage aspect ratio (`1024 / 572`), the wheel remains locked inside the stone circular hole across all screen resolutions and aspect ratios.
- **Viewport-Pinned Controls**:
  - **Header Bar** (`top-2 sm:top-3 md:top-4`): Houses the 5-minute countdown pill badge (`Time Left: MM:SS`, with pulsing crimson warning under 60 seconds) at the top-left and the Target/Progress tracker at the top-right. The centre is left clear so the pills never cover the `XV` engraving. The bar is click-through (`pointer-events-none`).
  - **Bottom Controls** (`bottom-1 sm:bottom-2.5`): Houses the step rotation buttons and the Skip / Instructions / Hint buttons in a single row (about 85px tall, wrapping to two rows below roughly 1100px wide), with the hint line beneath. The wrapper is click-through (`pointer-events-none`); only the button row captures input, so the empty space beside it no longer blocks dragging the wheel's lower edge.

---

## 5. Notes & Gotchas

- **Direct Play Route**: Registered in [`client/src/minigames/registry.js`](../../src/minigames/registry.js) under key `MG18` with route `/m18`.
- **Client-Side Timer Persistence**: Timer relies purely on `useState` + `localStorage` (`m18_timer`) without backend API calls, matching the client-side architecture of earlier minigames like M3.
- **CSS Transitions during Drag**: When `draggingRing === i`, the rotating wrapper sets `transition: "none"` to track cursor position with 0ms latency. On release, transition resets to `transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **High Contrast Digit Outlines**: SVG numbers use `paintOrder="stroke fill"` with heavy contrasting outlines (light font with dark stroke on dark outer ring; dark font with cream stroke on middle/inner rings) to remain readable over weathered stone textures.

