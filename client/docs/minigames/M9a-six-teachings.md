# M9a — The Six Teachings

> **Author**: sparrow7559
> **Date modified**: 2026-10-11
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A three-life logic puzzle where players choose three of six
> principle cards, reveal their teachings, and identify the principles that make
> the four true and two false statements logically consistent.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9a.jsx`](../../src/minigames/M9a.jsx)
> - Direct route registry: `client/src/minigames/registry.js` (`/m9a`)
>
> **Change log:**
> - 2026-10-11 Sasha Makam (`sashamakam`) — removed the visible minigame label and game title from the opening instructions panel, retaining a screen-reader heading.
> - 2026-10-08 sparrow7559 — enlarged the gameplay prompt, cards, answer frame, status text, and controls; narrow screens now use a three-by-two source-card grid so the artwork stays readable while the full game remains within one viewport.
> - 2026-10-08 sparrow7559 — rebuilt the gameplay screen as three balanced sections, separated the corner HUD controls from the puzzle content, removed the redundant gameplay title, and resized revealed-card names and teachings to remain inside every card.
> - 2026-10-07 sparrow7559 — stopped rendering teaching text behind source cards so hovering cannot expose mirrored text.
> - 2026-10-07 sparrow7559 — added a top-right instructions icon that opens a compact in-game instructions panel without changing the one-viewport layout.
> - 2026-10-07 sparrow7559 — compacted the gameplay board so the prompt, six source cards, answer frame, feedback, and controls remain inside one viewport without page scrolling.
> - 2026-10-05 sparrow7559 — renamed the fourth principle to Power, allowed immediate chosen-card reveals, and applied the supplied tarot, wood, frame, and panel artwork.
> - 2026-10-03 sparrow7559 — kept revealed chosen cards face-up while hovered by removing the conflicting 3D hover filter.
> - 2026-09-18 sparrow7559 — registered `/m9a` through the current lazy-loaded minigame registry.
> - 2026-09-16 sparrow7559 — moved styling into JSX Tailwind utilities and made card reveals persistent.
> - 2026-09-16 sparrow7559 — first version.

---

## 1. Overview

The opening instructions panel omits the visible minigame label and title; it retains an accessible Instructions heading.

M9a begins with a dedicated instructions panel and then opens a card-based logic
trial. Six cards represent Knowledge, Time, Destiny, Power, Material, and Chaos.
The player must place exactly three cards in the answer box, reveal all three
teachings, and check the selected combination.

The frontend currently owns the whole prototype state. It does not call the API,
award score, or report completion to the server. It is registered for direct
play at `/m9a` but is not attached to a story node yet.

## 2. Controls and working principle

### 2.1 Controls

- **Mouse or touch:** drag a principle card into the answer box.
- **Tap/click fallback:** tap/click a source card to place it immediately.
- **Reveal:** immediately after a card enters the answer box, tap/click it to
  flip it and read its name and teaching. The other slots do not need to be filled first.
  A revealed card stays face-up for the rest of that attempt, including while
  the pointer remains over it.
- **Redo:** returns all selected cards to the source bank without consuming a
  life.
- **Check:** becomes available only after all three selected cards have been
  revealed.
- **Instructions icon:** opens a compact rules panel over the gameplay screen;
  closing it returns to the current attempt without resetting any cards.

All interactive cards and controls are native buttons and can also be operated
with a keyboard.

### 2.2 Content data

| Card | Teaching |
|---|---|
| I — Knowledge | Exactly one of Power, Knowledge and Time is true. |
| II — Time | Exactly two of Material, Time and Knowledge are true. |
| III — Destiny | Material and Knowledge share the same truth. |
| IV — Power | Exactly one of Material, Time and Chaos is true. |
| V — Material | Time and Chaos share the same truth. |
| VI — Chaos | Knowledge, Destiny and Power are all true. |

Teachings I and VI are false; II–V are true. Solving those constraints makes
Knowledge, Power, and Material the three true principles and therefore the
winning card set.

### 2.3 State and attempts

`M9a` keeps these local state values:

| State | Purpose |
|---|---|
| `screen` | `instructions`, `game`, `solved`, or `gameover` |
| `lives` | Starts at 3; one is removed after each wrong check |
| `selected` | Ordered IDs of the cards in the three answer slots |
| `flipped` | Set of selected card IDs currently showing their teaching |
| `attemptLocked` | Prevents checking the same wrong set repeatedly before Redo |
| `dragGhost` | Pointer position and card ID for mouse/touch drag feedback |

The Check control compares the three selected IDs with `WINNING_PRINCIPLES`.
Order does not matter. A correct set opens the solved screen. A wrong set removes
one life and locks Check until Redo. The third wrong answer opens Game Over;
restarting there returns to the instructions panel with three restored lives.

### 2.4 Timer and scoring

There is no timer or client-computed score. When this prototype is connected to
the minigame session API, it should submit a solution payload and let the server
validate completion.

## 3. Notes / gotchas

- Chosen cards can be revealed before all three answer slots are filled; Check
  still requires three selected and revealed cards.
- M9a is styled entirely with Tailwind utility classes inside `M9a.jsx`; it has
  no separate stylesheet.
- The gameplay screen is height-constrained to one viewport and uses a larger
  three-by-two source-card grid on narrow screens, a six-card row on wider
  screens, a centered answer frame, and compact feedback/actions. Lives stay in
  the upper-left corner and the instructions control stays in the upper-right so
  neither overlaps the puzzle prompt.
- Artwork lives in `client/src/assets/M9A/`: the wood texture is the page
  background, the named tarot art supplies the six card faces, the blank tarot
  is the teaching side, the three-slot frame is the answer box, and the ornate
  panel frames the instruction and ending screens.
- The selected set stays visible after a wrong check so the player can review it;
  Redo is required before another attempt.
- Pointer dragging uses capture and `document.elementFromPoint` so the same path
  works for mouse, pen, and touch. The direct tap/click fallback remains
  available when a browser or assistive technology does not support that gesture.
