# Temple Statue Puzzle — Game Plan

> **Author**: Hopeless Opus team
> **Date modified**: 2026-10-03
> **Status**: Planned
> **Classification**: Minigame design and implementation plan
> **Summary**: Design for the opening Moongod sanctuary puzzle in which the player explores four inscription tablets, acquires four divine weapons, sets the idol's mudras, and places the weapons in the correct hands and clue-defined order to reveal the path toward Kapu.
>
> **Prototype note (2026-09-17)**: the as-built `M4A` prototype documented in
> [`./M4A-moongod-sanctuary.md`](./M4A-moongod-sanctuary.md) diverges from this plan —
> bow/sword/spear/shield relic set, no mudra postures, no score/lives, and a
> 90-second timer. This plan is kept as the original design reference.
>
> **Prototype note (2026-10-03)**: the as-built timer is now 120 seconds
> (2 minutes). Earlier 90-second mentions above and in the 2026-09-17 log
> lines describe the prototype as it was then.
>
> **References — files this plan will depend on when implemented:**
> - Client registry: `client/src/minigames/registry.js`
> - Client game (as built): `client/src/minigames/M4A.jsx`
> - Client outcome hook: `client/src/useMinigameOutcome.js`
> - Story content: `server/story/`
> - Prototype-as-built: [`./M4A-moongod-sanctuary.md`](./M4A-moongod-sanctuary.md)
> - Related docs: [API reference](../../../docs/api.md), [setup and development plan](../../../docs/SETUP-AND-PLAN.md)
>
> **Change log:**
> - 2026-09-07 Hopeless Opus team — Replaced the earlier tile-puzzle idea with the temple statue and inscription-weapon puzzle.
> - 2026-09-07 Hopeless Opus team — Defined the Moongod sanctuary setting, inscription clues, weapon placement, Reveal action, and Kapu progression.
> - 2026-09-10 sparrow7559 — Moved from `docs/` to `client/docs/minigames/`; fixed relative links.
> - 2026-09-17 Hopeless Opus team — Noted M4A prototype divergences (relic set, no mudras/score/lives, 90s timer); game assets moved to `client/src/assets/M4A/`.
> - 2026-09-17 Hopeless Opus team — M4A now wins on bow → spear → shield → sword, with a `The Sacred Rite` start overlay and fullscreen win art; see the as-built doc for details.
> - 2026-10-03 AdvaitZeroSix — corrected the References block to files that exist (`registry.js`, `M4A.jsx`, `useMinigameOutcome.js`); noted the as-built timer is now 120s.

---

## 1. Overview

The player enters the sanctum sanctorum of a Moongod temple and finds a Moongod idol at the center of the room. Four illustrated inscription tablets surround the sanctum. Each inscription depicts or references the Moongod using one of the four divine weapons and contains a clickable weapon that the player can acquire.

The opening objective is to:

1. Receive the temple-themed instructions at the gates.
2. Enter and inspect the sanctum environment.
3. Discover the four inscription tablets and acquire the Chakra, Lotus, Conch, and Mace in any practical exploration order.
4. Keep the four weapons in the inventory.
5. Return to the Moongod idol and inspect the stone tablet or trapdoor below the pedestal to discover the final order clue or poem.
6. Cycle each hand to the required mudra.
7. Drag each weapon from the inventory onto the hand with its matching posture, in the order indicated by the clue.
8. Submit the arrangement and, on success, reveal the next clue through the falling lotus petal.

This game is intended to be the first reference minigame for the project. Its implementation should establish the reusable pattern for exploration, inspectable objects, inventory, multi-part puzzle state, server verification, success, failure, retry, and accessibility.

The game should feel like an archaeological temple discovery rather than a conventional inventory puzzle. The room is the primary play space; the inventory is persistent chrome at the bottom; inscription inspection, exploration, idol interaction, and weapon placement happen in context.

## 2. Game Identity

The final game ID, title, story chapter, and narrative text are content decisions that must be confirmed before implementation.

Provisional metadata:

| Field | Planned value |
|---|---|
| Game type | Environmental observation and combination puzzle |
| Game ID | `M##` until the registry ID is assigned |
| Setting | Moongod temple sanctum sanctorum |
| Main interactable | Four-handed Moongod idol |
| Supporting interactables | Four inscription tablets and a stone order-clue tablet below the pedestal |
| Inventory size | Four weapon slots |
| Item format | Custom illustrated divine-weapon assets |
| Idol arm count | Four |
| Hand posture cycle | Open palm, Holding Lotus, Holding Conch, Holding Mace, Finger with Chakra |
| Player goal | Discover the weapons, set the mudras, and place the weapons in the clue-defined order |
| Completion | Falling lotus petal reveals the next clue toward Kapu |

### 2.1 Weapon and inscription set

For the first version, each inscription contains one illustrated weapon. The weapon should be rendered as a custom game asset in the inscription, inspection view, inventory, and idol hand. The item art should share one visual style, lighting direction, material treatment, and scale language so the game feels authored rather than assembled from unrelated symbols.

| Inscription ID | Mythological reference | Weapon ID | Planned visual asset | Matching hand posture |
|---|---|---|---|
| `inscription-chakra` | Krishna uses the Sudarshan Chakra to cut Shishupal's head | `weapon-chakra` | Ornamental Sudarshan Chakra illustration | Finger with Chakra |
| `inscription-lotus` | Krishna holds a lotus while standing with Radha | `weapon-lotus` | Hand-painted lotus illustration | Holding Lotus |
| `inscription-conch` | Krishna blows his conch to begin the Mahabharata | `weapon-conch` | Sculpted conch illustration | Holding Conch |
| `inscription-mace` | Krishna swings his mace at Kansa | `weapon-mace` | Stylized temple mace illustration | Holding Mace |

The four weapon concepts and stable IDs are fixed for this version, but the final art is not. Use custom transparent assets or a consistent illustrated sprite set instead of text symbols.

The four hand mudras are weapon-specific. The final idol layout must make the four palms distinguishable so the player can cycle each posture and match the correct weapon without the interface automatically solving the puzzle.

## 3. Player Experience

### 3.1 Room layout

The room should contain these clearly distinguishable areas:

- Temple gates with a short poetic tutorial.
- A central Moongod idol with four visible hands.
- Four inscription tablets positioned around the sanctum, each with one discoverable weapon.
- A stone tablet or trapdoor-like clue surface below the idol pedestal.
- A bottom inventory bar containing the four acquired weapons.
- A score/lives display and compact interaction/status area.
- `Inspect` and `Reveal` controls.
- A return, pause, or exit control supplied by shared minigame chrome.

The layout must remain usable on desktop, tablet, and mobile. On smaller screens, the tablets may be selected from a room navigation control or carousel, but the player must still understand that they are all part of the same sanctum.

### 3.2 Temple entry and player guidance

When the player reaches the temple gates, show a short poetic instruction instead of a generic tutorial. It should explain that:

- The four weapons are hidden among the inscriptions.
- Clicking a weapon acquires it into the inventory.
- The Moongod idol's hands can be inspected and cycled.
- A hand posture determines which weapon can be placed there.
- The final arrangement must be discovered rather than revealed by the tutorial.

Example tone, to be refined during narrative writing:

> Four signs guard the sanctum. Four hands await what is owed. Read the stone, seek the weapons, and let no hand receive what its gesture does not call.

### 3.3 Exploration and inscription interaction

The player explores the sanctum and discovers four interactive inscriptions. Each inscription has these states:

- **Undiscovered**: the inscription is present but its weapon affordance is subtle.
- **Inspected**: the player can read the mythological reference and see the weapon clearly.
- **Acquired**: the weapon has been added to the inventory and cannot be acquired again.

The player should be able to:

- Enter Inspect mode with the `Inspect` button.
- Select an inscription or weapon hotspot.
- Open a close inspection view or panel.
- Read the mythological reference and identify the weapon.
- Click/acquire the weapon exactly once.
- Close the inspection view and return to the sanctum.
- Reopen an inspected inscription to review its reference.

Acquiring a weapon adds it to the next available inventory slot and awards `+10` points. Once acquired, the inscription's state changes visibly and the weapon is not duplicated by reopening it. The player may acquire the four weapons in any exploration order.

The exploration phase must not automatically route the player from one inscription to the next. Subtle lighting, framing, sound, and interaction feedback should communicate discoverability while preserving the feeling of searching an archaeological site.

### 3.4 Reveal assistance

The `Reveal` button highlights all four undiscovered weapons with a temporary white halo.

- Using `Reveal` costs `-15` points.
- The halo should fade after a short duration or when the player leaves Inspect mode.
- Reveal highlights locations only; it does not acquire weapons, set postures, place weapons, or reveal the final order.
- Reveal should provide clear feedback that the score changed.
- The button should be unavailable after all four weapons have been acquired.

### 3.5 Inventory

The inventory is a fixed four-slot weapon bar at the bottom of the screen.

Each inventory slot should display:

- The weapon illustration.
- A short weapon name accessible to screen readers.
- An acquired/placed state.
- A drag affordance on desktop and a tap/select equivalent on touch devices.
- An optional action to inspect the weapon again.

Weapons must be draggable from the inventory. On touch devices, selecting a weapon and then selecting a target palm is the accessible equivalent of drag-and-drop. A weapon remains in the inventory until it is successfully placed.

The clue or poem below the pedestal determines the final placement order. The UI must not automatically reveal the order when weapons are acquired.

### 3.6 Moongod idol and mudra interaction

The Moongod idol has four independently clickable palms. Each palm begins in an open, neutral state and cycles through these postures:

1. Open palm / neutral state.
2. Holding Lotus.
3. Holding Conch.
4. Holding Mace.
5. Finger with Chakra.

After the fourth click, the implementation may either cycle back to the open palm or remain at Finger with Chakra. Choose one behavior and use it consistently across all four palms.

For each palm, the player can:

- Click or focus the palm.
- Cycle through the posture states.
- See the current posture clearly through the hand art and a small accessible label.
- Reset the idol arrangement before submission.

The hand postures must have stable identifiers: `neutral`, `lotus`, `conch`, `mace`, and `chakra`. The player must choose the appropriate posture before placing the corresponding weapon.

Changing a posture does not immediately fail the game or cost points. The player should receive tactile, visual, and audio feedback when a palm changes.

### 3.7 Weapon placement and order

The player drags a weapon from the inventory and drops it onto a palm whose posture corresponds to that weapon. On touch devices, the player selects the weapon and then selects the target palm.

The mapping is:

| Weapon | Required hand posture |
|---|---|
| Lotus | Holding Lotus |
| Conch | Holding Conch |
| Mace | Holding Mace |
| Sudarshan Chakra | Finger with Chakra |

A weapon is correctly placed only when the selected weapon, target palm posture, and placement action all match. The game must not automatically snap a weapon into the correct hand or solve the arrangement for the player.

A hand can hold at most one weapon. The player must be able to remove or replace a placed weapon before submission. A weapon already placed in one hand must not remain available for a second placement.

The final order is separate from the weapon-to-posture mapping. After the four weapons have been acquired, the player must inspect the stone tablet/trapdoor-like object below the pedestal to find the clue or poem that establishes the correct order. The player can arrange weapons during exploration, but the final submission is correct only when the complete weapon arrangement follows both the hand mapping and the clue-defined order.

- The hand is set to the posture matching the weapon.
- The matching weapon is placed in that hand.
- The four placements follow the order revealed by the clue below the pedestal.

Using the correct weapon with the wrong posture immediately triggers the wrong-posture penalty and rejects the placement. A complete but incorrectly ordered arrangement triggers the final-submission penalty.

### 3.8 Completion and reward sequence

The player needs an explicit action to test the complete arrangement, such as `Activate idol` or `Submit offering`.

The action should be:

- Disabled until all four weapons have been acquired.
- Disabled until all four postures and weapon placements are complete.
- Protected against duplicate submissions.

On a correct solution:

- A petal falls from the lotus held by the Moongod.
- The petal reveals or provides the next clue.
- The next clue leads the player onward toward Kapu.
- The game shows a clear transition state before returning to the story flow.

On an incorrect final arrangement, the game remains playable, applies the submission penalty, and explains that the idol did not respond. It must not reveal the complete answer or identify every incorrect hand.

The player may adjust postures and replace weapon placements freely before a final submission. These adjustments do not count as submissions; only pressing the final activation/submit action does.

### 3.6 Grading system

The initial frontend grading rules are:

- `+10` points for each weapon successfully acquired from an inscription.
- `-3` points when the player tries to place a weapon on a palm with the wrong posture. The weapon is rejected and remains available in the inventory.
- `-10` points when the player makes a final submission without the complete correct arrangement.
- `-15` points when the player uses `Reveal`.
- Each incorrect final submission removes one life.
- The player starts with five lives, represented by five available final submissions.
- When lives reach zero, the temple collapses and the game enters the terminal `collapsed` state.
- The score cannot be awarded for a weapon more than once, even if its inscription is reopened.

The `-3` posture penalty happens immediately when a weapon is attempted on a palm whose current posture does not match that weapon. The `-10` submission penalty and life loss happen when the player presses the final submit action with an incomplete or incorrectly ordered arrangement. During this frontend-only phase, score and lives are local game state for presentation and testing; a future backend must become authoritative without changing these rules.

## 4. Puzzle Rules and Content Contract

### 4.1 Required content data

The game content should be represented as data so that art, text, and the solution can be changed without rewriting the game engine.

Each inscription needs:

- Stable inscription ID.
- Weapon ID.
- Weapon name and image reference.
- Mythological reference text.
- Weapon hotspot or attachment point.
- Inspected, undiscovered, acquired, and revealed visual states.

Each idol arm/palm layer needs:

- Stable arm ID.
- Display name or positional label.
- Five hand-posture definitions, including the neutral state.
- Image, sprite, or animation reference for each position.
- Accessibility label for each position.

Each palm posture needs:

- Stable posture ID: `neutral`, `lotus`, `conch`, `mace`, or `chakra`.
- Display label.
- Visual state asset.
- Weapon ID it accepts, if any.

The puzzle configuration needs:

- A stable puzzle version.
- Four inscription definitions.
- Four weapon definitions: Sudarshan Chakra, Lotus, Conch, and Mace.
- Four palm definitions with the shared posture cycle.
- One pedestal order-clue definition containing the poem or sequence clue.
- One success-reward definition for the falling lotus petal and next clue toward Kapu.
- The server-side correct solution mapping.
- The score rules, Reveal cost, and five-submission/life limit.

### 4.2 Solution representation

The client must submit a complete solution payload, not a boolean success flag.

A provisional payload shape is:

```json
{
  "puzzleVersion": "moongod-sanctum-v1",
  "acquiredWeaponIds": [
    "weapon-chakra",
    "weapon-lotus",
    "weapon-conch",
    "weapon-mace"
  ],
  "palmPostures": {
    "palm-1": "lotus",
    "palm-2": "conch",
    "palm-3": "mace",
    "palm-4": "chakra"
  },
  "palmWeapons": {
    "palm-1": "weapon-lotus",
    "palm-2": "weapon-conch",
    "palm-3": "weapon-mace",
    "palm-4": "weapon-chakra"
  },
  "finalOrder": [
    "weapon-chakra",
    "weapon-lotus",
    "weapon-conch",
    "weapon-mace"
  ],
  "interactionSequence": [
    "inspect:inscription-chakra",
    "acquire:weapon-chakra",
    "inspect:pedestal-clue",
    "set:palm-1:lotus",
    "place:weapon-lotus:palm-1",
    "submit:arrangement"
  ]
}
```

This is a planning shape only. The first implementation keeps this state local in the frontend. The actual request and response must be documented in [api.md](../../../docs/api.md) when the session endpoint is implemented.

The server must determine whether the solution is correct. The client may provide interaction history for verification or telemetry, but the server must not trust client-provided score, reward, progress, or completion status.

### 4.3 Solution authoring

The final solution should be authored in server-controlled story or minigame data. The client may receive safe puzzle content needed to render the room, but it must not be the authority for rewards or story advancement.

Before implementation, the team must decide:

- What is the exact poem/order clue below the pedestal?
- Which palm is associated with each final order position?
- Which posture cycle behavior should follow the Chakra posture: reset to neutral or remain on Chakra?
- Whether the final order clue is direct or requires interpretation.
- Whether the idol's palms have names or only visual states.
- Whether the puzzle has one solution or multiple valid solutions.
- Whether hints are available.
- What happens to the temple after the five-life limit is reached?

## 5. State Model

The client needs local interaction state for rendering the puzzle. It must not treat that local state as authoritative game progress.

Provisional state:

```text
inscriptions
  inscription-chakra: { inspected, revealed, acquired, weaponId }
  inscription-lotus: { inspected, revealed, acquired, weaponId }
  inscription-conch: { inspected, revealed, acquired, weaponId }
  inscription-mace: { inspected, revealed, acquired, weaponId }

inventory
  [weapon-chakra, weapon-lotus, weapon-conch, weapon-mace]

palmPostures
  palm-1: neutral | lotus | conch | mace | chakra
  palm-2: neutral | lotus | conch | mace | chakra
  palm-3: neutral | lotus | conch | mace | chakra
  palm-4: neutral | lotus | conch | mace | chakra

palmWeapons
  palm-1: null or weapon ID
  palm-2: null or weapon ID
  palm-3: null or weapon ID
  palm-4: null or weapon ID

activeInspection
  null or inscription ID or weapon ID or idol or pedestal clue

status
  entering | exploring | inspecting | arranging | submitting | success | incorrect | collapsed | failed | unavailable

score
  current integer score

revealUsed
  boolean

lives
  0 through 5

incorrectSubmissions
  0 through 5
```

Rules for state handling:

- An inscription can be inspected repeatedly after it is discovered.
- A weapon can be acquired only once per session.
- The inventory must preserve stable weapon IDs and not depend on display order for correctness.
- Palm posture changes and weapon placements are local until the player submits the arrangement.
- A placed weapon leaves the available inventory selection until it is removed from the palm.
- The player can replace a weapon or change a palm posture before submission.
- The idol cannot be activated until every palm has both a selected posture and a placed weapon.
- Reveal can be used at most once and never acquires a weapon automatically.
- Each incorrect final submission decrements `lives` and increments `incorrectSubmissions` exactly once.
- When `lives` reaches zero, the session changes to `collapsed` and blocks further submissions.
- Resetting the puzzle resets arm positions and any local attempt state, but must not silently erase a server-recorded session.
- Refresh/reconnect behavior must follow the shared minigame session hook once that contract exists.
- A thrown component or interaction failure must be contained by the app and minigame error boundaries.

## 6. Client Implementation Plan

### 6.1 Registry entry

Add the game to `client/src/minigames/index.js` using the established lazy-loading registry. The registry metadata should include:

- Game ID.
- Display title.
- Short Ehome description.
- Thumbnail or preview asset.
- Story placement metadata if supported.
- Lazy component import.
- Availability or locked-state metadata supplied by the server where applicable.

Do not add a catch-all route or hard-code a range of game IDs.

### 6.2 Game component structure

The future game should remain self-contained under its registry directory. A likely structure is:

```text
client/src/minigames/M##/
  StatueTempleGame.jsx
  statueTempleData.js
  statueTemple.css
  components/
    TempleRoom.jsx
    Inscription.jsx
    InscriptionInspection.jsx
    Statue.jsx
    MoongodIdol.jsx
    Palm.jsx
    InventoryBar.jsx
    PedestalClue.jsx
    TempleTutorial.jsx
```

The exact split can be adjusted during implementation. Components should render state and dispatch actions; puzzle rules and API calls should not be duplicated across visual components.

### 6.3 Shared systems to reuse

The game should use existing or planned shared systems for:

- Session start, submit, completion, and reward lifecycle.
- Timer, pause, attempts, and failure handling.
- Loading, empty, and error states.
- Error boundaries and retry/skip recovery.
- API access through `client/src/lib/api.js` only.
- Authentication through the shared auth context.
- Keyboard focus and accessible modal/dialog behavior.

The game must not create a second Axios client, raw `fetch` calls, a second session hook, or a client-side copy of server scoring rules.

## 7. Future Server and API Plan

No backend is part of the first implementation. The first playable version is a frontend-only game prototype with local score, inventory, hand, and life state. Its purpose is to establish the actual game experience and interaction quality before the server contract is built.

The frontend must still keep the game rules in a clean data/configuration boundary so the local scoring logic can later be replaced by server responses. Do not add MongoDB, session endpoints, authentication, or reward persistence for this phase.

When backend work begins, it should be implemented as part of the shared minigame session contract, not as a special unrestricted endpoint for this game.

The eventual flow is expected to be:

1. The client starts a minigame session.
2. The server returns a session ID, puzzle version/content needed by the client, and timing/attempt metadata.
3. The player interacts with the room locally.
4. The client submits the complete statue solution and relevant evidence.
5. The server verifies the solution against server-controlled content.
6. The server calculates score, story progress, and rewards.
7. The server returns the authoritative result.
8. The client displays the result and advances or returns to Ehome.

The server must enforce:

- Authenticated access when the game is part of the protected play flow.
- Valid session ownership.
- Valid game ID and puzzle version.
- Valid inscription, weapon, palm, posture, and order-clue IDs.
- The four-weapon acquisition score, immediate wrong-posture placement penalty, Reveal cost, and incorrect-submission penalty.
- Five lives/final submissions, after which the session is collapsed and cannot be submitted again.
- No duplicate reward claims.
- Rate limits on session endpoints.
- Server-authoritative score, progress, inventory/reward changes, and story advancement.

The API contract remains provisional until the backend session routes and services exist. Update [api.md](../../../docs/api.md) in the same change that stabilizes the endpoints.

## 8. UX and Accessibility Requirements

The game must support:

- Keyboard navigation between inscriptions, inspection controls, inventory weapons, idol palms, Reveal, and the completion action.
- Visible focus states.
- Text alternatives for inscription artwork, weapons, palm postures, and clue text.
- A screen-reader announcement when a weapon is acquired, a palm changes posture, a weapon is placed, Reveal is used, or the idol result is returned.
- A dialog or equivalent accessible inspection surface that traps focus while open and returns focus to the triggering control when closed.
- A non-color-only indication for inspected inscriptions, acquired weapons, selected palms, Reveal highlights, and incorrect results.
- Touch targets large enough for mobile play.
- Responsive layout without overlapping the idol, inscriptions, inventory, or action controls.
- Reduced-motion behavior for users who request it.

## 9. Art, Audio, and Animation Checklist

Content production must provide:

- One temple-room background or composited room scene.
- Four inscription/tablet assets with distinct mythological scenes.
- Four weapon assets.
- One Moongod idol body plus four arm/palm layers, each with five finished posture states.
- Stone pedestal/trapdoor clue asset with a readable reveal state.
- A consistent selected, hover, inspected, acquired, revealed, disabled, and error visual state.
- Weapon pickup, drag, placement, idol activation, falling petal, and clue-reveal animations.
- Success, incorrect-result, and temple-collapse feedback.
- Optional ambient audio and interaction sounds.
- Responsive crops or alternate compositions for narrow screens.
- Alt text and asset names that match stable content IDs.

Art should make the four inscriptions and four idol palms visually discoverable without relying on text instructions alone.

## 9.1 Preproduction Gate: Visual Assets Before Code

The game should not begin with gray boxes, generic gradients, emoji, random stock images, or unfinished placeholder art. Before the game implementation starts, the team should approve a small visual asset pack and a one-page style guide.

### Visual direction

Decide and document:

- Art style: illustrated 2D, painterly, semi-realistic, or another consistent direction.
- Temple mood: lighting, time of day, atmosphere, mystery level, and color palette.
- Material language: stone, metal, painted canvas, dust, gold, cloth, and magical effects.
- Camera and composition: fixed room view, slight perspective, or layered interactive scene.
- Typography for objectives, weapon names, score, lives, and feedback.
- UI treatment: inventory frame, buttons, panels, focus states, and result overlays.

### Required approved asset pack

Before coding interactions, prepare and review:

- One finished sanctum composition with the Moongod idol, four inscription locations, gates, and pedestal clue surface.
- One Moongod idol body asset with clearly separable arm/palm layers.
- Four arm/palm layers, each with five finished posture states, for twenty hand-state visuals total.
- Four inscription/tablet assets with distinct mythological scenes and readable weapon placement.
- Four weapon assets: lotus, mace, Sudarshan Chakra, and conch.
- Inventory versions of all four weapons at a consistent scale.
- Placed-in-hand versions or attachment points for all four weapons.
- Hover, selected, inspected, collected, disabled, incorrect, and completed states.
- Weapon acquisition, Reveal halo, item placement, wrong-posture penalty, idol activation, petal, clue, collapse, and success effects.
- A responsive mobile composition or approved crop rules for the room.

### Asset specifications

Every asset should have:

- A stable filename matching its content ID.
- Transparent PNG/WebP or another approved format for layered objects.
- A source file retained by the team so art can be revised.
- Desktop and mobile behavior documented where cropping or repositioning is needed.
- Alt text and accessibility labels for every interactive visual.

The implementation may use temporary wireframes in a separate prototype branch while assets are being produced, but unfinished wireframes must not be treated as the final game experience or connected to Ehome.

### Approval gate

Start the actual game build only after the team has approved:

1. One complete room composition.
2. One finished inscription and weapon as the visual quality reference.
3. One finished idol palm with all five posture states.
4. The color, typography, UI, and animation direction.
5. The asset naming and export conventions.

Once this gate is passed, build the first playable slice using the approved assets rather than replacing them later.

## 10. Testing Plan

### 10.1 Unit or component checks

Test that:

- The registry entry resolves the game lazily.
- Four inscriptions render with the correct mythological references.
- Inspecting an inscription reveals the correct weapon data.
- Acquiring a weapon adds exactly one inventory entry and awards 10 points.
- Reopening an acquired inscription does not duplicate the weapon or score.
- Inspecting the pedestal reveals the final order clue.
- Four idol palms render with the neutral, Lotus, Conch, Mace, and Chakra postures.
- Clicking a palm cycles through the posture states consistently.
- Dragging or selecting a weapon onto a palm removes it from the available inventory only after valid placement.
- A wrong-posture placement deducts 3 points and leaves the weapon in the inventory.
- Removing or replacing a placed weapon updates the inventory and palm state correctly.
- Reveal highlights undiscovered weapons, costs 15 points, and does not acquire or solve them.
- Reset returns all palms and weapon placements to the defined initial state.
- The submit action is disabled or blocked according to the final content rule.
- The submitted payload contains stable IDs, selected postures, weapon-to-palm placements, and final order.
- An incomplete or incorrect final submission deducts 10 points and removes one life.
- The fifth incorrect final submission sets lives to zero, enters the collapsed state, and blocks submission.
- Submitting cannot happen twice while a request is pending.
- Success renders the falling lotus petal, next clue, and Kapu transition state.
- Incorrect responses render the appropriate state without revealing the full solution.

### 10.2 Integration checks

Verify the complete flow:

```text
Ehome -> launch sanctuary game -> receive temple-gate instructions
-> inspect sanctum -> inspect four inscriptions in any order
-> acquire four weapons -> inspect pedestal order clue
-> cycle four idol palms -> drag weapons into matching postures
-> submit clue-defined arrangement -> petal falls -> next clue -> Kapu
```

Also verify:

- The frontend prototype can restart cleanly without a backend or database.
- Mobile and keyboard flows remain playable.

### 10.3 Manual QA scenarios

- Acquire weapons in different exploration orders.
- Inspect inscriptions without acquiring immediately.
- Use Reveal and verify the white halos, score cost, and non-solving behavior.
- Toggle each palm through all posture states.
- Place a weapon with the wrong posture and verify the immediate penalty/rejection.
- Submit an incorrect configuration, then correct it.
- Verify the score after acquiring weapons, using Reveal, attempting a wrong-posture placement, and making an incorrect submission.
- Verify that a wrong-posture placement does not remove the weapon from inventory.
- Verify the pedestal clue controls final order and is not shown before its intended discovery.
- Complete the arrangement and verify the lotus petal reveals the next clue toward Kapu.
- Make five incorrect submissions, verify five life losses, and verify that the temple collapses.
- Attempt to submit repeatedly.
- Pause and resume during inspection and statue interaction.
- Lose connection while submitting.
- Reload at each major state if session restoration supports it.
- Test reduced motion and a screen reader.

## 11. Implementation Milestones

### Milestone 1: Content and contract

- Approve the visual direction and asset quality bar before frontend implementation.
- Produce and review the preproduction asset pack.
- Confirm game ID and story placement.
- Name the four inscriptions and finalize their mythological references.
- Write the temple-gate instructions and pedestal order clue/poem.
- Define the four weapon-to-palm posture mappings.
- Finalize the neutral-to-Chakra posture cycle behavior.
- Choose the correct final order.
- Freeze the score rules: +10 per unique weapon, -3 per wrong posture placement, -10 per incorrect final submission, -15 for Reveal, and collapse after five lives are lost.
- Define the petal-to-next-clue-to-Kapu transition.
- Decide timer and retry behavior.
- Freeze the provisional content schema.

### Milestone 2: Frontend game foundation

- Implement the route table and temporary frontend game entry point.
- Implement the minigame registry or temporary local game entry point.
- Establish the game shell, local state model, score display, lives display, and result-screen patterns.
- Build the visual room before connecting any API.

### Milestone 3: Game implementation

- Build the room composition.
- Add inscription inspection and weapon acquisition.
- Add the four-slot inventory.
- Add pedestal order-clue inspection.
- Add Moongod idol palm posture controls.
- Add weapon-to-palm drag/drop placement, removal, and replacement.
- Add Inspect and Reveal controls.
- Build the submit, incorrect, success, retry, pause, and exit states.
- Build the falling petal and next-clue transition.
- Keep score, lives, inventory, and puzzle state local for this phase.

### Milestone 4: Verification and polish

- Add focused component and integration tests.
- Add final assets, animations, and audio.
- Verify responsive, keyboard, screen-reader, and reduced-motion behavior.
- Verify the frontend scoring rules and collapse state.
- Add the game to Ehome once the standalone frontend experience is polished.
- Defer server-side solution checking, rewards, and API documentation until backend work begins.

## 12. Open Decisions

These decisions must be resolved before implementation begins:

- What are the final visual compositions of the four inscription tablets?
- What exact text accompanies each mythological reference?
- What is the exact pedestal clue/poem and final weapon order?
- Which physical palm corresponds to each final order position?
- Should the fourth palm click cycle to neutral or remain on Chakra?
- Is there one correct configuration or more than one?
- Does order of exploration or acquisition matter? The default is no.
- Is the final order clue direct or interpretive?
- What exact clue is revealed by the lotus petal?
- How does the Kapu transition connect to the next story node?
- What happens after the five-life collapse?
- Is there a timer or score multiplier in addition to the defined penalties?
- What reward or story transition follows completion?
- What is the final game ID and where does it appear in the story?
- Which assets are required for desktop and mobile layouts?

## 13. Frontend Prototype Completion Criteria

The game is ready to connect to Ehome when:

- Its registry metadata and lazy route exist.
- The sanctum, four inscription tablets, four weapons, inventory, and Moongod idol controls are complete.
- The player can solve the puzzle without hidden implementation knowledge.
- The four custom weapon assets and their matching postures are clearly represented.
- Inspect and Reveal work without bypassing exploration.
- Drag/drop and touch selection support valid and invalid placements.
- The score is updated according to weapon acquisition, wrong posture, Reveal, and incorrect submission rules.
- The fifth incorrect final submission produces the temple-collapse state.
- A correct arrangement triggers the lotus petal, next clue, and Kapu progression state.
- Success, incorrect, error, pause, retry, and exit states are handled.
- The game works on keyboard, touch, desktop, and mobile layouts.
- The frontend can be played and restarted without a backend or database.
- Focused frontend tests and the required client lint/build commands pass.

Backend integration is a later milestone. When it begins, the client will submit a complete solution payload rather than a success flag, and the server will own verification, scoring, progress, and rewards.
