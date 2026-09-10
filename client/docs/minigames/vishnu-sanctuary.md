# Vishnu Sanctuary

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (frontend prototype of the statue-temple design plan)
> **Classification**: minigame reference
> **Summary**: A temple-sanctum combination puzzle. The player inspects four
> inscriptions to acquire four divine weapons, sets each of the idol's four palms
> to the right mudra, places each weapon on its matching palm in the clue-defined
> order, and submits. Score + 5 lives + a one-time Reveal hint.
>
> **References — files this doc documents or depends on:**
> - Minigame: [`client/src/minigames/VishnuSanctuaryPage.jsx`](../../src/minigames/VishnuSanctuaryPage.jsx)
> - Assets: `client/src/assets/vishnu-sanctuary/` (statue + background)
> - Design plan: [`../../../docs/statue-temple-game-plan.md`](../../../docs/statue-temple-game-plan.md)
> - Rendered via: `client/src/App.jsx` (`?game=sanctuary`)
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version. Documents the prototype; the
>   full intended design (temple gates, pedestal clue object, falling-petal
>   reward, server verification) is in `docs/statue-temple-game-plan.md`.

---

## 1. Overview

Default export `VishnuSanctuaryPage`. Tailwind utility classes (no `<style>`
block); `lucide-react` icons. A single full-screen scene: a four-armed Vishnu
statue centred over a temple background, four inscription tablets in the corners,
a weapon inventory bar, and a score/lives HUD.

This is the frontend-only prototype called for in
[`docs/statue-temple-game-plan.md`](../../../docs/statue-temple-game-plan.md) §7 —
local score and lives, no backend.

## 2. Working principle

### 2.1 Content data

| Data | Contents |
|---|---|
| `weapons` | 4 — `weapon-chakra`, `weapon-lotus`, `weapon-conch`, `weapon-mace`, each with a `posture`, an icon, and a one-line mythological `reference` |
| `inscriptions` | 4 corner tablets, each linked to one `weaponId` and a position class |
| `palms` | 4 idol hands — `palm-1`..`palm-4` with position classes |
| `cycle` | `['neutral', 'lotus', 'conch', 'mace', 'chakra']` — the posture cycle for a palm |
| `expectedHands` | correct weapon per palm: p1→chakra, p2→lotus, p3→conch, p4→mace |
| `order` | correct **placement order**: chakra, lotus, conch, mace |

### 2.2 State (local, in `VishnuSanctuaryPage`)

| State | Purpose |
|---|---|
| `inspectedId` | which inscription's inspection dialog is open |
| `acquiredIds` | weapon IDs collected into the inventory |
| `selected` | weapon currently picked up (tap-to-place / drag source) |
| `postures` | `{ palmId: postureId }` — current mudra of each palm |
| `placements` | `{ palmId: weaponId }` — what is on each palm |
| `placementOrder` | ordered list of weapon IDs as they were placed (for order check) |
| `score` | starts at 0 |
| `lives` | starts at 5 |
| `revealUsed` | the Reveal hint is one-time |
| `feedback` | transient `{ text, tone }` toast |
| `result` | `null` \| `'success'` \| `'collapsed'` |

### 2.3 Actions and scoring

| Action | Effect | Score |
|---|---|---|
| Inspect an inscription → **Acquire relic** | adds the weapon to the inventory (once per weapon) | **+10** |
| Click a palm | cycles its posture through `cycle` | 0 |
| Place a weapon on a palm (drag or select-then-tap) whose posture **≠** the weapon's `posture` | rejected, weapon stays | **−3** |
| Place a weapon on a palm with the matching posture | placed; updates `placements` + `placementOrder` | 0 |
| Remove a placed weapon | frees the palm and the inventory slot | 0 |
| **Reveal −15** | halos the un-acquired inscriptions; needs score ≥ 15; once only; disabled after all 4 acquired | **−15** |
| **Test the offering** (submit) | see below | see below |

### 2.4 Submit

Enabled only when all 4 weapons are acquired and every palm has a weapon
(`canSubmit`). On submit, `correct` is true when **all** of:

- each palm's posture matches its placed weapon's `posture`, **and**
- each palm holds `expectedHands[palm]`, **and**
- `placementOrder` equals `order` (chakra → lotus → conch → mace).

- **correct** → `result = 'success'` — "Sanctum restored / Game completed".
- **incorrect** → −10 score, lose one life, feedback toast. At 0 lives →
  `result = 'collapsed'` ("The sanctum collapses"), submission blocked.

`reset()` (Restart button) returns every piece of state to its initial value.

### 2.5 Postures ↔ weapons

| Weapon | Required posture |
|---|---|
| Sudarshan Chakra | `chakra` |
| Lotus | `lotus` |
| Conch | `conch` |
| Mace | `mace` |

Posture colour-codes the palm border (`colors` map). The neutral posture accepts
nothing.

## 3. Notes / gotchas

- Score and lives are **local presentation state only**. The design plan
  (`statue-temple-game-plan.md` §4.2) requires the final version to submit a
  full solution payload and let the server judge it — this prototype does not.
- The prototype skips several planned elements: the temple-gate instructions
  screen, the separate pedestal clue object that teaches `order`, and the
  falling-lotus-petal reward transition. The correct order is currently only
  discoverable from the "Offering order" hint strip ("Wheel · bloom · breath ·
  strength").
- Drag-and-drop uses a custom MIME type `application/x-vishnu-weapon`; touch
  users get select-then-tap via the `selected` state.
- The whole component is a single ~55-line JSX return with dense Tailwind — read
  it alongside this doc.
