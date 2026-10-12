# M14 — Flask Flex: The Alchemist's Duel

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-12
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A player-vs-computer speed-duel set in an ancient alchemist's study. Both alchemists hold the same 5
> painted vessels (Amethyst Flask, Saffron Alembic, Lapis Mortar, Verdigris Retort, Cinnabar Crucible) on dark cards;
> 2 vessels appear on the central workbench with re-mixed apparatus/colour combos every round. The player must find the
> single hand vessel that shares neither apparatus nor colour with the centre — before the rival alchemist does.
> Opens on a full instructions page with a Start Duel button. Ancient styling: painted desk-scene backdrop, wooden
> frames, serif type, brass accents.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M14.jsx`](../../src/minigames/M14.jsx)
> - Backdrop: [`client/src/assets/M14/backgroundNew.png`](../../src/assets/M14/backgroundNew.png) (painted round-table alchemist study)
> - Vessels: [`Amethyst_Flask.png`](../../src/assets/M14/Amethyst_Flask.png),
>   [`Saffron_Alembic.png`](../../src/assets/M14/Saffron_Alembic.png),
>   [`Lapis_Mortar.png`](../../src/assets/M14/Lapis_Mortar.png),
>   [`Verdigris_Retort.png`](../../src/assets/M14/Verdigris_Retort.png),
>   [`Cinnabar_Crucible.png`](../../src/assets/M14/Cinnabar_Crucible.png) — fixed shelf on both sides;
>   centre mixes render with inline SVG
> - Hands: [`alchemisthand.png`](../../src/assets/M14/alchemisthand.png) (rival strike),
>   [`playerhand.png`](../../src/assets/M14/playerhand.png) (player tap)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m14`, `MG14`)
> - Related docs: [Minigames index](./README.md)
>
> **Change log:**
> - 2026-10-12 AdvaitZeroSix — one attempt per game: Duel Again removed; the end overlay offers Continue for
>   win and loss and auto-advances after 8s. Worked example fixed (the old Cinnabar Retort + Verdigris Flask
>   left two survivors; now Cinnabar Flask + Verdigris Alembic → Lapis Mortar). Five hearts in the top bar
>   mirror the server's MG14 lives (5 − rival score) and lost-round messages say a life is lost. The Rules
>   overlay is opaque and closing it mid-round deals a fresh puzzle, so pausing can't be used to solve a
>   round. Round advance no longer runs side effects inside a `setRound` updater.
> - 2026-10-10 — win locks replay everywhere: end overlay shows Duel Again on loss only (no rematch after a win, story or standalone); Enter key, `startMatch` guard, and briefing Start all match.
> - 2026-10-10 — win locks replay in story flow: end overlay shows Duel Again on loss only (standalone practice still replays); Enter key and `startMatch` guard match.
> - 2026-10-09 AdvaitZeroSix — added `Amethyst_Crucible`, `Cinnabar_Flask`, `Verdigris_Alembic` to the centre art: 8 valid puzzles
>   (answers: Alembic, Mortar, Retort, Crucible — never the Flask).
> - 2026-10-09 AdvaitZeroSix — shelves fan along the table rim; workbench vessels are now painted PNGs. The generator
>   enumerates every pair of available painted combos that leaves exactly one shelf vessel (replaces the constructive
>   SVG generator, SVG vessel art removed) and never repeats the previous round's puzzle. Old `Saffron_flask`,
>   `Lapis_Alembic`, `Verdigris_Mortar`, `Amethyst_Retort` kept as centre-only art.
> - 2026-10-09 AdvaitZeroSix — removed the wooden frames and card boxes: vessels sit directly on the table image —
>   rival's shelf at the top, workbench pair in the centre, player's shelf at the bottom.
> - 2026-10-08 AdvaitZeroSix — new painted vessels (Amethyst Flask, Saffron Alembic, Lapis Mortar, Verdigris Retort),
>   `backgroundNew.png` backdrop, painted rival-hand strike asset and a player hand that taps the picked vessel.
> - 2026-10-07 — fixed painted vessel PNGs as the shelf items on both sides (dark cards); centre keeps re-mixing
>   SVG combos every round.
> - 2026-10-07 — painted `backgroundNew.png` desk scene as the full-bleed backdrop (procedural parchment/wood layers removed).
> - 2026-10-06 AdvaitZeroSix — centred workbench (side tips removed); fixed `h-svh` viewport layout with no page
>   scroll (overlays scroll internally if needed).
> - 2026-10-06 AdvaitZeroSix — first-to-5 match (up to 9 duels); fuller coloured fills in flask/alembic/retort;
>   rival hand redrawn as an open downward palm with knuckles and nails.
> - 2026-10-06 AdvaitZeroSix — all-glass vessels with prominent colours; hidden timer with rival hand-strike
>   asset (`strike` stage); wider board, slim score strip with no title.
> - 2026-10-06 AdvaitZeroSix — richer visuals: crumpled-paper sheet (mottle, creases, folds, coffee rings,
>   burnt edge + brass outline, vignette) on a wood surround; proper shaded vessel assets (glass/liquid/stone/iron
>   gradients, highlights, cork, brass, powder, fire).
> - 2026-10-06 AdvaitZeroSix — built `M14.jsx` frontend prototype (instructions page + Start Duel, 5-round duel,
>   constructive single-solution generator, rival timer, parchment/wood/brass theme) and wired `MG14` (`/m14`).
> - 2026-10-06 AdvaitZeroSix — entry flow: full instructions page with Start Duel button before round 1 (§3.0).
> - 2026-10-06 AdvaitZeroSix — initial design doc (rules, duel flow, single-solution generator, theme).

---

## 1. Overview

`M14 Flask Flex` is a reaction + deduction duel: **you vs. the rival alchemist (computer)**.

- Each side holds **5 apparatus** — the same 5 types on both sides (e.g. Flask, Alembic, Mortar, Retort, Crucible),
  each in a **different colour** (5 colours, one per vessel, so each shelf is a full permutation).
- At the start of each duel round, **2 vessels pop up in the middle** (the shared workbench). Their apparatus types
  come from the same set of 5; their colours are randomised per round.
- The player gets **a few seconds** to pick their answer **before the computer locks in the correct one**.
- The correct vessel is the **single** hand vessel that matches **neither apparatus nor colour** of **either**
  centre vessel. By construction there is always exactly one such vessel per round, identical for both sides — so the
  round is a pure race to spot it first.
- Theme is **ancient alchemist**: aged paper / parchment backdrop with fibre grain and stain vignette, dark-wood
  framed shelves and workbench, serif type, brass title plates and buttons, wax-seal round markers. All texture via
  inline SVG `feTurbulence` filters (same approach as M11 / M8) — no photo assets, no gradients outside brass.

Match format (planned default): **first to 5 round wins** (up to 9 duels, early clinch at 5). Each round is self-contained with its
own generated puzzle and hidden countdown.

## 2. Controls

- **Mouse or touch:** click / tap one of your 5 vessels on the player shelf to lock in your answer for the round.
- **Keyboard:** `1`–`5` selects the corresponding vessel on your shelf (left to right); `Enter` starts the match from
  the briefing overlay; `Esc` opens / closes the instructions overlay.
- **Overlays:** briefing (Start Duel), instructions (? button, `Esc` to close), round banner (correct / wrong /
  rival-first reveal), and end overlay (victory / defeat + Play Again on loss only, never after a win). All buttons are focusable and operable by
  keyboard.

No drag, no text input, no mid-round restart. Input locks the moment an answer is submitted or the round resolves.

## 3. Working principle

### 3.0 Entry flow — instructions page first

The game always opens on a full **instructions page** (stage `briefing`), never straight into a duel:

- The page shows the title plate ("Flask Flex — The Alchemist's Duel"), the story hook (one line), the rules
  (both shelves hold the same 5 vessels; the centre shows 2; pick the one vessel sharing neither shape nor colour
  with either centre vessel), a small worked example (two centre vessels + the surviving answer highlighted), the
  controls (click/tap or keys `1`–`5`), the stakes (5 rounds, first to 3, ~8 s per round, the rival answers fast),
  and a single brass **Start Duel** button.
- Nothing deals, no timer runs, and the computer is idle until Start is pressed. `Enter` also starts.
- The same content reopens mid-match via the `?` / Instructions button (which pauses the round timer); closing it
  resumes the current round.

### 3.1 Content data

| Set | Entries |
|---|---|
| Apparatus (5) | Flask, Alembic, Mortar, Retort, Crucible (fixed order left → right on shelves) |
| Colours (5) | Cinnabar red, Lapis blue, Verdigris green, Saffron amber, Amethyst violet (thematic names; solid fills only) |
| Centre (2) | Two `(apparatus, colour)` pairs generated per round (see §3.2) |

Art direction: both shelves show the same five fixed painted vessels on dark cards (black-ground PNGs, colour names
set in their own bright tone); the centre workbench re-mixes apparatus/colour combos every round, rendered with
detailed inline SVG glassware. The backdrop is the painted `backgroundNew.png`
alchemist-desk scene (candle, books, mortar, flasks around a clear central sheet); shelves keep wood grain with brass
corners via a shared `feTurbulence` filter. Wide `max-w-5xl` board, large vessels; the top strip shows only duel count
and score — no title, no clock. Serif type throughout.

### 3.2 Round generator — exactly one solution, guaranteed

> **Current implementation (2026-10-09):** the workbench only shows combos that have painted art
> (`CENTRE_ART` in `M14.jsx`). At load, every pair of those combos is tested and kept only if exactly one shelf
> vessel shares neither apparatus nor colour with either — the valid-puzzle list. Each round picks one at random,
> never the same as the previous round. The number of distinct puzzles grows with the art available; the
> constructive description below is the original design.


Definitions: hand = 5 cards `H[0..4]`, each `(apparatus[i], colour[perm[i]])` with all apparatus distinct and all
colours distinct. Centre = 2 cards `C[0], C[1]`. A hand card `H[k]` is **eliminated** if it shares its apparatus
*or* its colour with *either* centre card. The **solution** is the unique surviving card.

Constructive generator (planned implementation, avoids rejection sampling):

1. Both shelves show the fixed five painted vessels (same order, same colours — no permutation).
2. Pick solution index `s` uniformly at random.
4. From the remaining 4 indices, pick 2 to donate their **apparatus** to the centre (`a`, `b`) and the other 2 to
   donate their **colours** (`c`, `d`).
5. Centre card 1 = `(apparatus[a], colour[c])`, centre card 2 = `(apparatus[b], colour[d])`, order shuffled.

Why this works: `a` and `b` are eliminated by apparatus match; `c` and `d` are eliminated by colour match; `s`
shares neither apparatus (`a`/`b` only) nor colour (`c`/`d` only) with the centre — the sole survivor. Both shelves
are dealt **identically**, so player and computer race for the same answer.

Edge rules: the two centre cards always have distinct apparatus (from `a ≠ b`) and distinct colours (from
`c ≠ d`); a centre card never duplicates a full hand card (its apparatus donor and colour donor are different
indices by construction).

### 3.3 Duel flow and timers

Planned defaults (tunable at build):

| Param | Default |
|---|---|
| Rounds per match | up to 9 duels, first to 5 wins the match |
| Round clock | hidden — 8 s internally; nothing time-like renders, the rival just feels random |
| Computer answer delay | uniform random 3.5–6.5 s per round (feels alive, still beatable) |
| Rival strike | ~1.05 s hand descent onto the answer, then the round concedes |
| Reveal pause | ~1.6 s showing the correct vessel highlighted on both shelves |

Round sequence:

0. `briefing` — instructions page with **Start Duel** button (see §3.0). Pressing Start deals round 1.
1. `dealing` (~600 ms): shelves fade in, centre vessels pop with a GSAP scale-in.
2. `answering`: hidden timer runs; player may pick one vessel; computer's hidden deadline counts down in parallel.
3. First event wins the round:
   - Player picks the solution → round win (player score +1).
   - Player picks a wrong vessel → round loss immediately (no second try; wrong pick highlighted red, solution
     revealed gold).
   - Computer deadline hits first, or the hidden clock runs out → `strike`: input locks and the rival's painted pointing hand
     (`alchemisthand.png`, sleeved arm with brass cuff) drops from the top of the screen onto
     the answer on the rival shelf (measured from the card's live position, accelerating descent, gold press-flash), then the round concedes as `rival-first` / `timeout`.
4. `reveal` pause, then next round deals fresh (new permutation + new solution). Scores persist across rounds.
5. After 9 rounds (or early clinch at 5 wins): `won` if player rounds ≥ 5 else `lost`. The end overlay shows the result with Continue; `useMinigameOutcome` advances the story after 8s otherwise. There is no rematch after a win or a loss (the server records one attempt): `startMatch` guards on `matchWon` and the loader session (`session.completed`), and the briefing Start button disables while that lock holds, closing the mount-sync race.

Difficulty knob (optional, post-prototype): shrink computer delay range as rounds progress (e.g. rounds 4–5 use
3.0–5.0 s). Not in the first build.

### 3.4 State summary

| State | Purpose |
|---|---|
| `stage` | `briefing`, `dealing`, `answering`, `strike`, `reveal`, `won`, or `lost` |
| `round` | 1–9 current duel number |
| `playerScore` / `rivalScore` | rounds won each |
| `hand` | 5 `(apparatus, colour)` entries, identical on both shelves |
| `centre` | 2 `(apparatus, colour)` entries |
| `solutionIndex` | index into `hand` of the sole survivor |
| `selection` | player's picked index (null until picked) |
| `rivalPick` | computer's pick (always `solutionIndex`, pressed by the hand asset) |
| `strike` | hand-asset placement `{ x, y, down }` in viewport px, null when hidden |
| `lastResult` | `player-correct` / `player-wrong` / `rival-first` / `timeout` for the banner |
| `instructionsOpen` | instructions overlay flag (pauses the hidden timer while open) |

There is no client-side score currency, no backend request, and no reward calculation in the prototype — the match
reports via the shared minigame outcome hook (`onComplete(true)` on match win, `onComplete(false)` on loss), same
pattern as other minigames. Server remains authoritative for any persistent scoring.

### 3.5 Win / lose conditions

- **Round win:** player selects `solutionIndex` before the computer deadline and before the hidden clock runs out.
- **Round loss:** wrong selection, rival beats the player to it, or timeout.
- **Match win:** first to 5 round wins (max 9 rounds) → `onComplete(true)`. Otherwise `onComplete(false)`.
- Lives: the server tracks 5 lives for MG14 and takes one per lost round, so the top bar shows 5 − rival score
  hearts, and wrong / rival-first / timeout messages say a life is lost.
- Rules overlay mid-round: the hidden timer pauses, the overlay is opaque, and closing it deals a fresh puzzle.

## 4. Notes / gotchas

- Single-solution invariant is structural (§3.2), not luck — never ship a "re-roll until unique" fallback as the
  primary path; if a future variant randomises centre colours freely, it must validate uniqueness and regenerate.
- Both shelves must stay visually identical so the race is fair — same order, same colours. Any "mirror for drama"
  idea would break the shared-solution property; don't.
- Colour palette must stay distinguishable under the `sepia` ageing wash — verify contrast for red/green/amber at
  build; add apparatus-shape differences (not colour alone) as the redundant cue for colour-blind players.
- Timer must pause while the instructions overlay is open and while the tab is hidden (`visibilitychange`); the
  computer deadline pauses with it.
- Motion: GSAP transform/opacity only (deal fade, centre pop, selection pulse, banner); honour
  `prefers-reduced-motion` by skipping tweens (same as M11).
- Accessibility: each vessel is a `<button>` with `aria-label` like "Cinnabar Flask"; live region announces round
  results; keyboard `1`–`5` works; focus returns to the shelf on each new round.
- Registry wiring (at build): add `MG14: { route: '/m14', Component: lazy(() => import('./M14.jsx')) }` to
  `registry.js`; file must be `M14.jsx` (`.jsx`, not `.tsx`) per client conventions.
