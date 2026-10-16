# MinigameEndCard — Shared Win/Lose Card

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-17
> **Status**: Implemented
> **Classification**: client component reference
> **Summary**: A full-screen parchment card shown over a minigame when its outcome is decided, so games without their own end scene end the same way as M18 and M19.
>
> **References — files this doc documents or depends on:**
> - Component: [`client/src/components/MinigameEndCard.jsx`](../src/components/MinigameEndCard.jsx)
> - Used by: [`M17A.jsx`](../src/minigames/M17A.jsx), [`M17B.jsx`](../src/minigames/M17B.jsx)
> - Outcome hook: [`client/src/useMinigameOutcome.js`](../src/useMinigameOutcome.js)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — created; M17A and M17B had no proper win/lose scene.

## Overview

`<MinigameEndCard tone="win" | "lose" title message>` renders a fixed, dimmed overlay (`z-[100]`) with a parchment card.
`tone` only changes the title colour (green for a win, red for a loss). `children` render under the message, for example a
Continue button.

## How it works

The game decides the outcome itself and renders the card while that outcome holds. The card is display only: it never calls
the server and never reports a result. Reporting stays with `useMinigameOutcome`, which waits its end-screen delay (3.5 s by
default) and then calls `onComplete`, so the card is on screen for that delay.

## Gotchas

- M14, M15, M16, M18 and M19 keep their own end scenes (duel overlay, letter, lose video, vault overlays, study cards); only
  M17A and M17B use this component.
- The overlay covers the whole viewport, so it hides the game's own controls while it is up.
