# M2 — Poem Encryption Game

> **Author**: Sasha Makam (`sashamakam`)
> **Date modified**: 2026-10-11
> **Status**: Implemented
> **Classification**: client minigame reference
> **Summary**: Describes the two-stage poem decryption and reordering game used for minigame M2.
>
> **References — files this doc documents or depends on:**
> - Client source: [`client/src/minigames/M2.jsx`](../../src/minigames/M2.jsx)
> - Artwork mapping: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js) (`M2_ASSETS`)
> - Story outcome integration: [`client/src/useMinigameOutcome.js`](../../src/useMinigameOutcome.js)
> - Route integration: [`client/src/App.jsx`](../../src/App.jsx)
>
> **Change log:**
> - 2026-10-11 Sasha Makam — restored the reference deciphering layout on the scoring branch: torn parchment for the cipher and large translation dashes directly on the scene, without a visible answer box; retained server timer, session persistence, retries, and outcome reporting.
> - 2026-10-09 Sasha Makam — renamed the standalone return control to Skip game, keeping its existing story-mode destination.
> - 2026-10-09 Sasha Makam — matched the supplied line artwork with a foreground torn-parchment cipher strip and large cream answer dashes directly on the scene.
> - 2026-10-09 Sasha Makam — added Skip game in story mode and Back to story in the standalone preview, with updated instructions.
> - 2026-10-06 Sasha Makam — rewrote the in-game instructions to cover the current rules and made wrong-order feedback a prominent banner that clears when dragging begins.
> - 2026-10-06 Sasha Makam — limited decoding to poem lines 1, 3, 5, and 7, enlarged the known-symbol key, and added rhyme-scheme guidance to the eight-line ordering stage.
> - 2026-10-06 Sasha Makam — made cipher input letters-only and punctuation-optional, prevented hidden overflow input, limited readable ink fading to the final 30 seconds, and removed replay from the completion screen.
> - 2026-09-16 Sasha Makam — documented M2 and its asset and route organization.

---

## 1. Overview

M2, **The Buried Verse**, asks the player to decode four selected lines of a poem and then place all eight English lines in their correct order. The game is available at `/m2` and `/poem`.

The experience has four main screens: instructions, cipher solving, poem ordering, and completion. If the shared timer expires during either playable stage, the game displays a game-over screen with a restart option.

## 2. Controls and working principle

### Timer and session state

- Pressing **Start Game** begins one uninterrupted 15-minute countdown.
- Refreshing or restarting creates a new local session and resets progress.
- The timer continues across the cipher and ordering screens.
- At zero, active play ends immediately and the game-over screen appears.

### Leaving the game

- In story mode, **Skip game** is available on the instructions, decoding, ordering, and game-over screens.
- Skipping stops local play and immediately calls the existing story continuation callback with an unfinished result (`onComplete(false)`). The story follows its unsuccessful-result branch; skipping does not count as a win.
- A skip is dispatched only once, and the normal delayed outcome hook does not fire for the skipped screen.
- Standalone `/m2` and `/poem` previews have no active story callback. They show **Skip game**, linking to `/play`, where authentication and saved story progress are handled by the app.

### Cipher stage

- The cipher is live text on a wide, torn-parchment strip, using blank paper regions and edges from the corresponding supplied line artwork at full opacity. Baked-in symbols are not shown behind the changing text.
- Large cream answer dashes sit directly below the strip on the brown scene, with word rows matching the line references. Rows wrap on narrow screens; the answer caret and red/green feedback remain interactive.
- Only canonical poem lines 1, 3, 5, and 7 appear in a randomized browsing order: “When kingdoms slept beneath the weight of time,” “The quill may perish, and the written word decay,” “Seek where stone and craft preserve the past,” and “Beneath what silent hands have left behind,”.
- The known-symbol panel uses large, bold letters and glyphs for readability, including newly discovered mappings.
- Players use the on-screen previous and next buttons to loop through them.
- Each expected letter has an underlined input slot. The caret can be moved into the middle of an answer to insert, replace, or delete text.
- Input accepts only letters and is capped at the line's visible letter count, so unsupported characters and overflow cannot remain hidden in the answer.
- Spaces and punctuation are optional and ignored during validation; punctuation is displayed automatically beside the letter slots.
- A correctly positioned letter reveals every matching glyph in the current sentence and adds newly discovered mappings to the known-symbol panel.
- Incorrect input is marked red; a fully correct sentence is marked green.
- The game advances immediately after all four selected sentences have been decoded correctly; the other four lines do not require decoding.

### Ordering stage

- All eight English poem lines appear, and the prompt asks the player to arrange them according to the rhyme scheme.
- The first and eighth poem lines are fixed.
- The six middle lines start in a randomized order and can be rearranged by pointer drag-and-drop.
- Dragged cards lift into a floating preview while surrounding cards animate into their prospective positions.
- The player presses **Check Order** to validate the arrangement.
- An incorrect check displays a large, full-width error banner above **Check Order**. It disappears as soon as the player starts dragging a middle line again.
- During the final 30 seconds, only the poem-line ink progressively fades. It stops at 55% opacity so the letters remain readable; controls and instructions remain fully visible.

### Completion

The player wins when the middle lines match their canonical order and **Check Order** is pressed. The completion screen displays the restored English poem without a restart control.

There is no client-computed score, currency, reward, or life system in this standalone implementation.

## 3. Notes and gotchas

- The start screen and info panel share the same complete instructions, covering decoding, input editing, symbol discovery, rearranging, feedback, fading, the uninterrupted timer, and refresh resets.
- M2 currently stores session state only in React memory; it does not persist across refreshes.
- Artwork URLs are loaded through the shared `M2_ASSETS` mapping; no duplicate image imports or asset copies are introduced.
- When mounted by the story, M2 preserves `useMinigameOutcome` reporting through `onComplete`. Direct `/m2` and `/poem` play stays on the end screen.
- Sentence validation compares the letters only and remains position-sensitive, so incorrectly placed letters do not unlock mappings.
