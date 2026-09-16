# M2 — Poem Encryption Game

> **Author**: Sasha Makam (`sashamakam`)
> **Date modified**: 2026-09-16
> **Status**: Implemented
> **Classification**: client minigame reference
> **Summary**: Describes the two-stage poem decryption and reordering game used for minigame M2.
>
> **References — files this doc documents or depends on:**
> - Client source: [`client/src/minigames/M2.jsx`](../../src/minigames/M2.jsx)
> - Artwork: `client/src/assets/images/`
> - Route integration: [`client/src/App.jsx`](../../src/App.jsx)
>
> **Change log:**
> - 2026-09-16 Sasha Makam — documented M2 and its asset and route organization.

---

## 1. Overview

M2, **The Buried Verse**, asks the player to restore an eight-line encrypted poem and then place its decoded lines in their correct order. The game is available at `/m2` and `/poem`.

The experience has four main screens: instructions, cipher solving, poem ordering, and completion. If the shared timer expires during either playable stage, the game displays a game-over screen with a restart option.

## 2. Controls and working principle

### Timer and session state

- Pressing **Start Game** begins one uninterrupted 15-minute countdown.
- Refreshing or restarting creates a new local session and resets progress.
- The timer continues across the cipher and ordering screens.
- At zero, active play ends immediately and the game-over screen appears.

### Cipher stage

- The eight encrypted sentences appear in a randomized browsing order.
- Players use the on-screen previous and next buttons to loop through them.
- Each expected character has an underlined input slot. The caret can be moved into the middle of an answer to insert, replace, or delete text.
- Spaces and punctuation must match. Trailing spaces are ignored when checking a completed answer.
- A correctly positioned letter reveals every matching glyph in the current sentence and adds newly discovered mappings to the known-symbol panel.
- Incorrect input is marked red; a fully correct sentence is marked green.
- The game advances only after all eight sentences have been decoded correctly.

### Ordering stage

- The first and eighth poem lines are fixed.
- The six middle lines start in a randomized order and can be rearranged by pointer drag-and-drop.
- Dragged cards lift into a floating preview while surrounding cards animate into their prospective positions.
- The player presses **Check Order** to validate the arrangement.
- From `05:00` remaining to `00:00`, only the poem-line ink progressively fades; controls and instructions remain visible.

### Completion

The player wins when the middle lines match their canonical order and **Check Order** is pressed. The completion screen displays the restored English poem and offers **Play Again**.

There is no client-computed score, currency, reward, or life system in this standalone implementation.

## 3. Notes and gotchas

- M2 currently stores session state only in React memory; it does not persist across refreshes.
- The artwork is imported through Vite from `client/src/assets/images/`; no M2 images should remain under `client/public/`.
- Sentence validation is position-sensitive so incorrectly placed letters do not unlock mappings.
