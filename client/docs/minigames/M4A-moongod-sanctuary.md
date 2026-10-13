# Moongod Sanctuary (M4A — as built)

> **Author**: sparrow7559
> **Date modified**: 2026-10-12
> **Status**: Implemented (frontend prototype; diverged from the statue-temple
> design plan — place-only rules, no mudras/score/lives, 2-minute timer)
> **Classification**: minigame reference
> **Summary**: A temple-sanctum placement puzzle. The player observes four
> sculptures to claim four relics, places each relic on the correct palm in the
> verse-defined order, and submits before the 2-minute timer runs out.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M4A.jsx`](../../src/minigames/M4A.jsx)
> - Assets: `client/src/assets/M4A/` (statue, background, four sculpture plates)
> - Design plan: [`./statue-temple-game-plan.md`](./statue-temple-game-plan.md)
> - Rendered via: `client/src/App.jsx` (`/m4a`)
>
> **Change log:**
> - 2026-10-09 AdvaitZeroSix — renamed to follow the `M<number>-<slug>` doc naming rule.
> - 2026-09-09 sparrow7559 — first version. Documented the chakra/lotus/conch/mace
>   prototype with mudras, score, and lives.
> - 2026-09-17 Hopeless Opus team — rewrote to match M4A as built:
>   bow/sword/spear/shield relic set, mudra/score/lives systems removed, 90s
>   timer, pedestal-verse pager, assets moved to `client/src/assets/M4A/`.
> - 2026-09-17 Hopeless Opus team — removed the Reveal button/system; renamed
>   game assets folder to uppercase `client/src/assets/M4A/`.
> - 2026-09-17 Hopeless Opus team — inventory and placed relics render the
>   `bow/sword/spear/shield.png` portraits as circular medallions instead of
>   lucide icons; drag-and-drop now moves real item art.
> - 2026-09-17 Hopeless Opus team — win order is bow → spear → shield → sword
>   (p1 bow, p2 sword, p3 spear, p4 shield); added `The Sacred Rite` start
>   overlay gating the timer, fullscreen `Winning.png` win screen, and a north
>   compass beside the timer.
> - 2026-10-03 AdvaitZeroSix — Observe opens a frameless photo popup on a
>   blurred backdrop; clicking the photo itself claims the relic (no Claim
>   button). Escape or backdrop click closes; claimed photos show dimmed with
>   an `In inventory ✓` hint.
> - 2026-10-03 AdvaitZeroSix — verses now encode the full solution: spear is
>   southern/western, shield southern/eastern, sword northern/eastern (bow
>   was already northern/western), plus an in-verse legend (north above ·
>   dawn=east/right · dusk=west/left).
> - 2026-10-03 AdvaitZeroSix — timer is 2 minutes (`TIME_LIMIT 120`); the
>   timer HUD gains an `i` button that reopens the instructions mid-game as
>   Resume (timer keeps running, shown live inside the overlay); Escape
>   resumes too.
> - 2026-10-03 AdvaitZeroSix — win-screen Continue completes immediately in
>   the story flow instead of clearing `result` (which cancelled the delayed
>   success callback); inspection and result overlays moved to `<main>` level
>   so the game layer goes `inert` behind any open modal.
> - 2026-10-03 AdvaitZeroSix — timeout plays the `M4A_Lose.mp4` cinematic
>   fullscreen, then shows "Time Ran Out — You Lose" with Restart.
> - 2026-10-12 AdvaitZeroSix — Restart removed (the server records one attempt);
>   both end screens have Continue and auto-advance after 8s. The loss is only
>   reported once the cinematic ends (Click to skip hint shown), so the panel
>   is always seen. The countdown anchors to when Start was pressed, saved with
>   the board, so a reload resumes the same clock. Briefing now explains the
>   controls and the Test the offering button.
> - 2026-10-12 AdvaitZeroSix — removed the in-verse direction legend line
>   (north above · dawn=east/right · dusk=west/left) from the pedestal verse
>   panel; players infer dawn/dusk directions from the verses and the compass.
> - 2026-10-12 AdvaitZeroSix — game renamed to Moongod Sanctuary everywhere
>   (title, loader, labels, drag MIME type, docs); this doc renamed to match.

---

## 1. Overview

Default export `M4A`. Tailwind utility classes (no `<style>` block);
`lucide-react` icons. A single full-screen scene: a four-armed statue centred
over a temple background, four `Observe` buttons on the wall sculptures, a
pedestal-verse clue box, a weapon inventory bar, a submit button, and a
timer HUD with a decorative north compass plus an `i` button. A start
overlay (`The Sacred Rite`) gates play until the player presses Start; the
`i` button reopens the same briefing mid-game (Resume) without pausing.

This is a frontend-only prototype. There is no backend: no session, no
server verification, no persisted score or progress.

## 2. Working principle

### 2.1 Content data

| Data | Contents |
|---|---|
| `weapons` | 4 — `weapon-bow`, `weapon-sword`, `weapon-spear`, `weapon-shield`, each with a `bow/sword/spear/shield.png` item portrait, an icon-free medallion render, and a one-line mythological `reference` |
| `sculptures` | 4 wall plates, each linked to one `weaponId` and a position class (tuned manually in the `sculptures` array, `M4A.jsx:23`) |
| `palms` | 4 static idol drop targets — `palm-1`..`palm-4` with position classes. No postures; every palm looks the same |
| `expectedHands` | correct relic per palm: p1 (upper left)→bow, p2 (upper right)→sword, p3 (lower left)→spear, p4 (lower right)→shield |
| `order` | correct **placement order**: bow, spear, shield, sword |
| `poemStanzas` | 4 stanzas × 2 lines — the pedestal verse. Stanza sequence is the placement order (bow → spear → shield → sword); each stanza's north/south + dawn-dusk/east-west anchors name its palm (north=upper, south=lower, dawn/east=right side, dusk/west=left side, per the verse legend) |
| `TIME_LIMIT` | `120` (seconds, 2 minutes) |

### 2.2 State (local, in `M4A`)

| State | Purpose |
|---|---|
| `inspectedId` | which sculpture's Observe dialog is open |
| `acquiredIds` | relic IDs claimed into the inventory |
| `selected` | relic currently picked up (tap-to-place / drag source) |
| `placements` | `{ palmId: weaponId }` — what is on each palm |
| `placementOrder` | ordered list of weapon IDs as they were placed (for order check) |
| `feedback` | transient `{ text, tone, fading }` toast |
| `result` | `null` \| `'success'` \| `'timeout'` |
| `poemPage` | verse pager index, `0`..`3` |
| `timeLeft` | seconds remaining on the countdown |
| `started` | whether the player pressed Start; gates the timer and all interaction |

### 2.3 Actions

| Action | Effect |
|---|---|
| `Observe` → click photo to claim | the wall photo appears frameless on a blurred backdrop; clicking the photo claims it into the inventory (once per relic). Claimed photos reopen dimmed with `In inventory ✓`; Escape or backdrop click closes |
| Place a relic on a palm (drag or select-then-tap) | placed freely on any palm; replacing and removing are allowed before submit |
| Verse pager (`◀` `▶`) | steps through the 4 stanzas, 2 lines at a time, with a `1 / 4` indicator |
| Info (`i`) button beside the timer | reopens the briefing mid-game (Resume / Escape); the countdown never pauses and is shown live inside the overlay |
| **Test the offering** (submit, bottom-right) | see below |

There is no score and there are no lives. Toasts (`Relic acquired`,
`Wrong offering`) fade out starting at 2s and are removed at
2.5s.

### 2.4 Submit

Enabled only when all 4 relics are claimed and every palm holds a relic
(`canSubmit`). On submit, `correct` is true when **both**:

- each palm holds `expectedHands[palm]`, **and**
- `placementOrder` equals `order` (bow → spear → shield → sword).

- **correct** → `result = 'success'` — fullscreen `Winning.png` takeover with
  the completion text up top and Continue.
- **incorrect** → `Wrong offering` toast; the player may rearrange and retry
  freely until the timer ends.

There is no restart: the server records one attempt per game. Both end
screens offer Continue and move the story on by themselves after 8s.

### 2.5 Start screen and timer

On load the game sits visible but blurred behind a start overlay (`The Sacred
Rite` briefing) with a Start button (the game layer is `inert` until then,
removed entirely after Start). The same overlay doubles as the instructions
popup: the `i` button beside the timer reopens it mid-game with a Resume
button (Escape resumes too). The
2-minute countdown runs only after Start, shown top-center next to a
decorative north compass (`m:ss`, turning red at ≤ 15s), and it is also
shown live inside the reopened instructions — opening them never pauses it.
It halts on any end state. On expiry `result = 'timeout'`: the `M4A_Lose.mp4`
cinematic plays fullscreen (click skips it; a load failure skips straight
ahead), then a "Time Ran Out — You Lose" panel offers Continue. The loss is
reported only after the cinematic, so the panel is never cut off. The
countdown is anchored to the Start press (saved with the board), so a reload
resumes the same clock rather than the server session's earlier start.
Observe wall buttons render above the verse box (`z-20`); the verse box
itself is pointer-through except its pager buttons, so wall clicks are never
swallowed on narrow screens.

## 3. Notes / gotchas

- This build intentionally diverges from the design plan
  (`statue-temple-game-plan.md`): no mudra/posture cycle, no score, no lives,
  a bow/sword/spear/shield relic set instead of chakra/lotus/conch/mace, and
  a countdown timer instead of collapse-after-5-submissions.
- Verse gives the full solution: the poem stanzas read bow → spear → shield
  → sword, matching the win `order`, and each stanza's north/south +
  dawn-dusk/east-west anchors match its palm (bow upper-left, spear
  lower-left, shield lower-right, sword upper-right), so players can solve
  the puzzle from the verse alone. There is no on-screen legend: dawn means
  east (right side), dusk means west (left side), and the compass beside the
  timer shows north.
- Inspection, result, and help overlays render at `<main>` level (outside
  the game layer), and the game layer goes `inert` whenever one is open, so
  keyboard focus cannot slip behind a modal.
- Drag-and-drop uses a custom MIME type `application/x-moongod-weapon`; touch
  users get select-then-tap via the `selected` state. The dashed overlay on a
  palm is the keyboard/touch place target.
- When embedded in the `/play` story flow, `M4A` reports its outcome through
  the shared `useMinigameOutcome` hook (`success` → true, `timeout` → false);
  opened directly at `/m4a` the hook no-ops and the end screens just stay up.
- `client/src/assets/M4A/` also contains `LotusPart.jpeg`, which is currently
  unused by `M4A.jsx` (`Winning.png` is the fullscreen win art).
