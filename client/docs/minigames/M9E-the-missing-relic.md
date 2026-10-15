# M9E — The Missing Relic (Case Investigation)

> **Author**: Hopeless Opus team
> **Date modified**: 2026-10-13
> **Status**: Implemented (frontend prototype)
> **Classification**: minigame reference
> **Summary**: A detective-style investigation puzzle. Rebuild the case board section by section (Timeline →
> Locations → Contradiction → Methods), then name the thief (Varda) and his entry (Hidden Passage). Wrong
> placements and wrong deductions increment a Wrong counter shown top-right; a How-to-play briefing opens at
> start and can be reopened anytime.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/M9E.jsx`](../../src/minigames/M9E.jsx)
> - Assets: [`client/src/minigames/minigameAssets.js`](../../src/minigames/minigameAssets.js) (`M9E_ASSETS`,
>   Cloudinary-first with local fallback) + [`client/src/assets/M9e/`](../../../src/assets/M9e/) (5 PNGs)
> - Registry and direct route: [`client/src/minigames/registry.js`](../../src/minigames/registry.js) (`/m9e`, `MG9E`)
>
> **Change log:**
> - 2026-10-13 — 15-minute countdown (`MG9E` `timerSeconds: 900`) replaces the untimed count-up. It starts only
>   when "Start investigating" is pressed (`POST /minigames/begin`), resumes from the server `startedAt` after a
>   reload, and at zero shows a "Time has run out" dialog and records a loss. Supersedes the 2026-10-08
>   "no timer" note below.
> - 2026-10-12 AdvaitZeroSix — solving opens a "Case solved" dialog (wrong attempts, hints, time) with Continue,
>   auto-advancing after 8s; Skip asks for confirmation first (it costs 5 points); taking a hint is recorded on
>   the server (`POST /minigames/hint`) so it counts toward the score, and taken hints persist across reloads;
>   briefing mentions hints and Skip.
> - 2026-10-11 AdvaitZeroSix — three stage-based hints (Timeline / Locations / Contradiction / Method / Final
>   Deduction) with an offer popup, an animated hint view and a rereadable hint scroll; hint use added to the
>   payload. GSAP motion: panel entrance, flickering lamplight, wrong-counter shake, Guard line slide-in, tray
>   deal-in, card settle, Reveal/Solved pops, accusation stagger, solved glow, breathing hint button.
> - 2026-10-08 — board slot card type up (titles/bodies 13px, headings untouched); Soma/Varda/Devan sketch
>   portraits wired into the suspect panel as medallions.
> - 2026-10-08 — tray card type up (titles/bodies 14px), tray widened into the gutter (34.1%), helper line removed,
>   Guard popup widened to 50vw (same low height, bottom-right).
> - 2026-10-08 — briefing promises wrong-attempt counting (no timer at the time; see 2026-10-13); Instructions button
>   moved to top-right.
> - 2026-10-08 — suspect portrait squares (64px) appear bottom-right of each location card once Timeline is complete.
> - 2026-10-05 — added Wrong counter, intro briefing + Instructions button; L4/L5 moved to Contradictions tab.
> - 2026-10-05 — M9E assets mapped through `minigameAssets.js` (Cloudinary-first, local fallback).
> - 2026-10-05 — renamed M9F → M9E (component, route, assets, doc).

---

## 1. Overview

The player is a Temple Guard investigating a stolen temple relic. Drag (or tap-tap) evidence cards from the
tray onto fixed board slots across four gated sections. Finishing all four unlocks the final accusation:
name the culprit, then the entry method. There is no failure state; incorrect attempts just raise the Wrong
counter. Solving reports a solution payload via `onComplete` so the server stays authoritative — no backend,
no score, local React state only.

## 2. The case and its solution

- **Culprit:** Varda (travelling merchant). **Method:** Hidden Passage (behind the eastern shrine; the sealed,
  unforced sanctum door rules out key/forced entry).
- **Solution:** Timeline T1→T2→T3→T4 · Soma→L1, Varda→L3, Devan→L2 · Claim E1 + Evidence E2 (alibi contradiction:
  Varda) · Methods M1+M2 (thief needed no key) → accuse Varda → Hidden Passage → case solved → Guard trusts
  player → Acharya lead is revealed.

## 3. Core loop and progression

Read cards → place on board → Guard feedback → complete all four sections → accusation → method → solved →
main storyline. Solving opens a "Case solved" dialog with Continue (auto-advances after 8s). Skip asks for
confirmation first and costs 5 points. Sections gate strictly in order (Timeline → Locations → Contradiction → Methods); locked
slots reject drops with "Not yet. Finish the earlier sections first." Solved sections freeze their cards
in place. Placed cards can otherwise be tapped/activated to return them to the tray.

## 4. Screen layout

One framed board (fixed `721/346` aspect, `min-w-[1080px]`, horizontal scroll on small screens, page itself
scrolls): Suspects top-left (sketch portrait medallions + pager), paged evidence tray bottom-left (34.1% width,
no helper line, card titles/bodies 14px), cork investigation board right (Timeline row,
Soma/Devan/Varda location notes, centre Final Deduction card, Claim/Evidence boxes, Methods box, red-string
SVG links). Chrome: Guard feedback popup bottom-right at 50vw width (low strip, same height), **Wrong counter top-right**, lamp art top-left,
How-to-play briefing over everything at start, Instructions button top-right afterwards.

## 5. Suspects (permanent reference cards)

| ID | Name | Role | Statement | Claims |
|---|---|---|---|---|
| S1 | Soma | Temple Keeper | Sealed the sanctum after evening rites, tended courtyard lamps | Temple Courtyard |
| S2 | Varda | Travelling Merchant | Left before the seventh bell, went directly to the market | City Market |
| S3 | Devan | Temple Sculptor | Stayed at the eastern shrine until the seventh bell | Eastern Shrine |

Pager cycles S1→S2→S3. Varda's notes (visited temple that afternoon; relic valuable to him) plus Soma's
sanctum key are shown on their cards.

## 6. Evidence cards by tray tab

Tray tabs page through the four categories; cards are shuffled on load (Fisher-Yates, never solution order)
and filter out once placed. Any card can be dropped on any unlocked slot — wrong ones just don't validate.
Keyboard: focused slots accept Enter/Space (place selected card, or return a placed one).

| ID | Tab | Title | Body |
|---|---|---|---|
| T1 | Timeline | The Evening Rites | Final rites ended shortly before the sixth hour |
| T2 | Timeline | The Sanctum Sealed | At the sixth hour the Keeper sealed the sanctum, relic within |
| T3 | Timeline | The Seventh Bell | At the seventh hour the great bell sounded |
| T4 | Timeline | The Merchant Arrives | Marketkeeper: Varda reached his stall only after the seventh bell |
| T5 | Timeline | The Evening Procession | A procession passed through the eastern quarter (unused) |
| T6 | Timeline | The Courtyard Lamps | Courtyard lit with lamps after rites (unused) |
| L1 | Locations | Soma in the Courtyard | Soma tending courtyard lamps → **Soma's slot** |
| L2 | Locations | Devan at the Shrine | His unfinished tools lay by his eastern-shrine work → **Devan's slot** |
| L3 | Locations | Varda at the Market | Seen at the market after the seventh bell → **Varda's slot** |
| E1 | Contradictions | Varda's Claim | "I left before the seventh bell and went directly to the market." → **Claim slot** |
| E2 | Contradictions | The Marketkeeper | "The merchant reached my stall only after the seventh bell." → **Evidence slot** |
| E3 | Contradictions | Red Stone Dust | Dust at pedestal and eastern shrine (unused) |
| E4 | Contradictions | Torn Cloth | Dark fabric matching Varda's cloak (unused) |
| L4 | Contradictions | Shrine Attendant | "Devan remained at the eastern shrine when the seventh bell rang." (unused; supports Devan) |
| L5 | Contradictions | Potter's Testimony | "I noticed Varda near the temple earlier that afternoon." (unused) |
| M1 | Methods | The Locked Sanctum | Door showed no forced entry (either method slot) |
| M2 | Methods | The Hidden Passage | Old passage behind the eastern shrine needs no key (either method slot) |

Red herrings (never required): T5, T6, E3, E4, L4, L5. The tray keeps showing unused cards all game.

## 7. Validation

- **Timeline** (4 positional slots): `T1→T2→T3→T4` ⇒ reveal "Evening Rites → Sanctum Sealed → Seventh Bell → Varda reaches Market".
- **Locations** (3 rows): Soma→L1, Varda→L3, Devan→L2.
- **Contradiction** (2 slots): E1 + E2 ⇒ reveal "ALIBI CONTRADICTION: VARDA".
- **Methods** (2 slots, order-free set): M1 + M2 ⇒ reveal "THE THIEF DID NOT NEED THE KEY".
- **Accusation:** all four complete ⇒ pick culprit (only Varda locks) ⇒ pick method (only Hidden Passage solves).
- Guard narrates each completion ("That fits…", "ALIBI CONTRADICTION: VARDA…"); wrong-but-full sections get
  "Something doesn't add up here. Check the statements again." The Guard guides, never reveals cards.

## 8. Wrong attempts, briefing, Instructions button

- `wrongAttempts` (React state, starts 0) increments on every incorrect card placement (static slot check, so
  no extra renders or logic changes), every wrong culprit pick, and every wrong method pick. Correct actions
  never count; locked-slot taps don't count.
- Displayed large at the board's top-right ("Wrong" + serif count, `aria-live`). Included in the payload as
  `wrongAttempts`. No other penalty.
- A How-to-play briefing (goal, section order, drag/tap controls, accusation, Wrong counter) opens over the
  board on mount and blocks interaction until "Start investigating" is pressed; the 15-minute countdown
  (top-right, above the Wrong counter) starts at that press. The Instructions button
  (top-right, beside Hint, same dark/brass language) reopens it anytime.

## 9. Hints

Three hints per case (`MAX_HINTS`). There is one hint per stage, held in `HINTS`, and the stage is worked out
from the board:

| Stage (`currentStage`) | Active while |
|---|---|
| `timeline` | Timeline incomplete |
| `locations` | Locations incomplete |
| `contradiction` | Contradiction incomplete |
| `method` | Methods incomplete |
| `deduction` | all four sections done, case not yet solved |

Hints point at the reasoning; they never name a card or the answer.

- **Hint** button (top-right, with three diamond pips for hints left). Pressing it:
  - stage hint already taken → reopens it (free);
  - hints left → **offer** popup ("Ask for a hint?") with **Take the hint** / **Not yet**;
  - no hints left → the hint scroll with a "No hints remain" note.
- **Take the hint** spends one hint, records the stage in `hintsTaken` and shows the **view** popup; the text
  fades in word by word.
- **Hint scroll · n** (appears after the first hint) lists every hint taken; click one to reread it. Rereading
  is always free.
- Popups close with the close button, Escape, or a click on the backdrop.
- Hints are a separate count from `wrongAttempts`; both go in the payload.
- **Take the hint** first records the hint on the server (`POST /minigames/hint`); the hint is only shown once
  that succeeds, so every hint read counts toward the score. Hints left = 3 minus the larger of the local and
  server counts, and taken hints are saved with the board so a reload never refunds them.

## 10. Motion (GSAP)

All motion uses `gsap` inside `gsap.context` (reverted on cleanup) and is skipped when the player prefers
reduced motion (`motionOK()`).

- Mount: the suspects, tray and board panels (`data-m9e-panel`) rise in with a stagger; a lamplight glow over
  the top-left lamp flickers forever (`repeatRefresh` random opacity/scale).
- Wrong attempt: the counter shakes and its number flashes red.
- Guard line: slides in on every change; the medallion nods.
- Evidence tab / suspect switch: cards deal in; the dossier fades across.
- Card placed: the slot content settles in (`Slot`).
- Section complete: the `Reveal` banner pops in; the **Solved** stamp slams down.
- Final deduction: culprit choices, then method choices, stagger in; on solve the card glows green.
- Hint button breathes while a hint is available for the current stage.

Tray cards, deduction buttons and the top-right buttons use `transition-[filter]` (hover only), so CSS
transitions do not fight GSAP over `transform` / `opacity`.

## 11. Solution payload and assets

```js
onComplete?.({ game: "M9E", culprit, entryMethod, wrongAttempts, hintsUsed, hintStages,
  placements: { timeline: [...], locations: {...}, contradiction: [...], method: [...] } })
```

Artwork (`Background`, `BoardOutline`, `Headingbar`, `PaperBG`, `TopLamp` PNGs) resolves via `M9E_ASSETS`:
Cloudinary URL from `cloudinaryAssetMap.json` when the `assets/M9e/*` keys exist, local file otherwise. The
`MG9E` URL list in `MINIGAME_ASSET_URLS` feeds the shared preloader. Direct testing at `/m9e`; story use
requires an `MG9E` story node.

## 12. State summary

| State | Purpose |
|---|---|
| `placements` | timeline array, locations map, contradiction array, method array |
| `trayOrder` | shuffled card order, fixed for the session |
| `selectedId` | tap-tap selection |
| `guard` | Guard feedback line |
| `culprit`, `culpritLocked`, `entryMethod`, `solved` | accusation flow |
| `wrongAttempts` | incorrect placements + wrong deductions |
| `showIntro` | briefing visibility |
| `hintsTaken` | stage keys of hints taken, in order (max 3) |
| `hintModal` | `null`, `{ mode: "offer" }`, `{ mode: "view", stage }` or `{ mode: "scroll" }` |
| `serverHints` | hints the server has recorded |
| `confirmSkip` | Skip confirmation dialog visibility |

## 13. Definition of done

Enter M9E → browse suspects/tray → place cards by drag or tap → complete all four gated sections with Guard
feedback → accuse Varda → pick Hidden Passage → CASE SOLVED → payload (with `wrongAttempts`) → storyline
continues. No final graphics required beyond the current board art; logic, interaction, and progression must
hold, and the doc must match the code.
