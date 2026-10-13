# M8 — The Cipher Wheel

> **Author**: Codex
> **Date modified**: 2026-10-12
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A three-ring decoding puzzle. The player spins a binary ring, a
> letter ring and a symbol ring to a calibration clue from a parchment, locks
> them, then turns the joined wheel to each binary code in turn and presses
> Reveal to recover a letter. Two inscriptions (VIJAYA and NAGARA; the year 1564 is printed on the parchment) must be decoded
> within 5 minutes and 3 lives. Ancient flat styling: sharp corners, yellowed
> paper, wooden section frames, brass dial.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M8.jsx`](../../src/minigames/M8.jsx)
> - Parchment clue: [`client/src/assets/M8/parchment_hint.jpeg`](../../src/assets/M8/parchment_hint.jpeg)
> - Registry: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`MG8`, `/m8`)
> - Related docs: [Minigame solutions](./SOLUTIONS.md)
>
> **Change log:**
> - 2026-10-14 — new parchment image (`parchment_hint.jpeg`, bundled locally): the answer is now VIJAYA / NAGARA, six
>   codes each with no pre-filled cells, and the year 1564 is printed on the parchment, so the third (year)
>   inscription is gone. Instructions and the win screen (VIJAYA · NAGARA · 1564) updated. Start now calls
>   `/minigames/begin`, so the countdown and score begin when Start is pressed.
> - 2026-10-13 AdvaitZeroSix — time limit raised from 3 to 5 minutes (`MG8` rule and `DEFAULT_DURATION`); answer changed from SURYA / VARA to VIJAY / NAGAR / 1564: three inscriptions,
>   pre-filled (`given`) cells, and a Roman-numeral year (V, VI) in the third. The parchment image still
>   shows the old two inscriptions and needs replacing.
> - 2026-10-12 AdvaitZeroSix — instructions show the real limit (3 minutes, from the session timer); the sand
>   timer no longer pauses for dialogs (the server times the session regardless); a wrong press shows a
>   "Wrong — a life is lost (n left)" toast; dedicated win dialog; both end dialogs have Continue and
>   auto-advance after 8s; reloading a finished game no longer reopens the instructions.
> - 2026-10-10 AdvaitZeroSix — rewrote the body for the current game: two inscriptions, drag-to-spin rings,
>   calibrate-then-reveal flow, 3 lives, 5-minute sand timer, parchment hint image. The old text described
>   four words, −/+ buttons, typed answers and no lives or timer.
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

Default export `M8`. One screen with three wooden-framed sections:

- **Wheel** — the cipher wheel with a fixed pointer at the top, a brass lock in
  the centre and a **Reveal** button.
- **Parchment** — hearts (lives), the recovered parchment image
  (`parchment_hint.jpeg`) showing both inscriptions' calibration clues and code
  rows (the inactive one is dimmed) and the year 1564, and two inscription tabs.
- **Status** — the sand timer and the decoded letters so far.

An instructions dialog opens on load. **Start** begins the game, and the
**i** button reopens the dialog later.

## 2. Controls

- **Spin a ring:** press on a ring and drag around the centre. A quick drag
  coasts with friction, and on release the ring snaps to the nearest entry.
  Rings, outer → inner: **binary codes**, **letters**, **symbols**.
- **Lock (centre hub):** checks the calibration for the active inscription.
- **Reveal:** reads the letter at the pointer once calibrated.
- **Inscription tabs:** switch between Inscriptions I, II and III. Switching resets
  the wheel angles.
- **Next inscription →:** shown after a word is decoded. Decoding the last word opens the win dialog.

## 3. Working principle

### 3.1 Data

- `CODES` — 26 binary strings, one per letter A–Z (`A = 01`, `B = 10`, …).
- `LETTERS` — A–Z. `SYMBOLS` — 26 glyphs. O and U are drawn as SVG pictograms
  (`GLYPH_O`, `GLYPH_U`) to match the parchment.
- `WORDS`:

| Inscription | Answer | Codes | Calibration key (code / letter) | Hint |
|---|---|---|---|---|
| I | VIJAYA | `1011 111 100 01 1111 01` | `101` / U | "The first half of an empire's name: victory." |
| II | NAGARA | `1101 01 011 01 1001 01` | `10` / O | "The second half of an empire's name: a city." |

The year 1564 is printed on the parchment (`GIVEN_YEAR`) and is not decoded; it is only added to
the win screen. Each word also has a `layout` of six cells, one reveal each (`given` cells would be
pre-filled, but none are used now). `fillLayout` lays the revealed letters into it.

The calibration key deliberately pairs a code with a *different* letter (`101`
is really E), so the clue has to be read off the parchment, not worked out.

### 3.2 Ring positions

`angles` holds a free rotation per ring. `ringIndex(ring, angle)` turns an
angle into the entry under the pointer. `ringAtRadius` decides which ring a
press grabbed (binary 33–45 %, letter 21–33 %, symbol 10–21 % of the wheel
width).

### 3.3 Calibrate

Before calibration each ring turns on its own. Pressing the lock:

- if binary = key code, letter = key letter and symbol = that letter's glyph →
  the inscription is marked `calibrated`;
- otherwise → `flashError`: the wheel shakes and **one life is lost**.

Once calibrated, all three rings turn together. The letter ring animates into
true order (`letterShift`) so each letter sits next to its own code.

### 3.4 Reveal

The target is the next code in the word. Pressing **Reveal**:

- binary ring on the target code → its letter (`LETTERS[targetIndex]`) is
  appended to `decoded[word.id]`;
- otherwise → shake, a "Wrong — a life is lost (n left)" toast, and **one life lost**.

When the last letter is revealed, the word is marked `correct` and the
"Inscription decoded" dialog shows. **Next inscription →** switches to the
first unsolved word.

### 3.5 Timer, lives and outcome

| Constant | Value |
|---|---|
| `MAX_LIVES` | 3 |
| `TIME_LIMIT` | 300 s (the session's `timerSeconds` wins when present) |

- The sand timer runs from Start until the game is over. Dialogs do not pause
  it, matching the server, which times the session from its start.
- **Win:** both inscriptions decoded ("The cipher yields" dialog). **Lose:** lives reach 0 or the timer
  reaches 0 ("The sands have run out" / "The wheel has turned against you").
- Both end dialogs have Continue; otherwise `useMinigameOutcome` reports the
  result after 8s.

### 3.6 State summary

| State | Purpose |
|---|---|
| `angles` | rotation of the binary / letter / symbol rings |
| `activeWord` | 0, 1 or 2 |
| `calibratedWords` | `{ wordId: true }` once locked |
| `decoded` | revealed letters per word |
| `checked` | `{ wordId: 'correct' }` for finished words |
| `lives`, `timeLeft` | 3 lives, 300 s |
| `lifeLost` | `{ left, key }` while the life-lost toast shows |
| `shaking` | wrong-press animation |
| `finishedWord` | word shown in the "decoded" dialog |
| `gameStarted`, `instructionsOpen` | start flow / dialog |

## 4. Notes / gotchas

- Calibration is per inscription. Switching tabs resets the wheel, but a word
  that is already calibrated stays calibrated.
- The letter ring visibly rearranges after calibration. This is intentional
  (`entryAngle` sends odd entries the long way round so the letters cross over).
