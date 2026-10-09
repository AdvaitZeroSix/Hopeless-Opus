# M8 — The Cipher Wheel

> **Author**: Codex
> **Date modified**: 2026-10-05
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A three-ring decoding puzzle in which a player calibrates binary,
> alphabet, and symbol rings, reveals four Sanskrit-inspired inscriptions, and
> enters each recovered word. Ancient flat styling: sharp corners, no gradients
> outside the brass dial, yellowed old-paper panel, wooden section frames.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M8.jsx`](../../src/minigames/M8.jsx)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js)
>
> **Change log:**
> - 2026-10-05 — left header text and wheel legend removed (TARGET badge kept); wheel stage is lighter wood;
>   ring labels above the −/+ controls removed; banned helper sentence replaced; bigger instructions button;
>   crumpled paper (heavier grain + fold creases).
> - 2026-10-05 — left panel header text removed (TARGET badge kept); wheel stage is lighter wood grain.
> - 2026-10-05 — ancient restyle: sharp corners everywhere, all gradients removed except the untouched brass
>   dial, right-up panel is yellowed old paper with burnt-edge vignette, wooden `WoodFrame` wrappers join the
>   three sections, wood/paper grain via inline `feTurbulence` filters, brass start CTA.
> - 2026-10-03 Codex — initial implementation.

---

## 1. Overview

`M8` is a responsive cipher-wheel game with four selectable inscriptions:
`SURYA`, `VARA`, `STEP`, and `WELL`. Each word has an ordered list of binary
codes. The initial letter is revealed by aligning all three rings to the
calibration line; after that, the alphabet and symbol rings lock and only the
binary ring needs moving.

## 2. Controls

- Use the `−` and `+` buttons below each ring to rotate it one position.
- Press **Lock & reveal** only when the target code reaches the top pointer.
- Select an inscription tab to switch puzzles; use **Reset** to clear the
  current inscription's revealed letters.
- Type the fully revealed word and press **Check**. **Reveal hint** supplies a
  semantic clue without changing puzzle state.

## 3. Working principle

`CODES`, `LETTERS`, and `SYMBOLS` each contain 26 entries at corresponding
indices. `rotations` stores an integer offset for every ring; the item at the
pointer is calculated using a positive modulo of the negated offset.

Each `WORDS` entry supplies its answer, code sequence, first-letter anchor, and
hint. Before a letter has been revealed, the active binary, alphabet, and symbol
indices must all equal the current target code's index. Once the first lock is
successful, only the outer binary ring may move. Every successful lock appends
the letter at the target index to `decoded[word.id]`.

The word cannot be checked until all of its letters are revealed. Correct
answers are recorded in `checked`; mistakes remain retryable. There is no timer,
lives counter, or client-side score. When all four checks are correct,
`useMinigameOutcome(true, onComplete)` reports success to the story host after
the shared hook's normal delay.
