# Minigame 9E — Case Investigation

## 1. Overview

Minigame 9E is a detective-style investigation puzzle that takes place as part of the larger event storyline.

The player takes the role of a Temple Guard investigating the disappearance of a valuable temple relic.

The player is presented with:

* 3 suspects
* A collection of evidence/information cards
* Timeline information
* Location information
* Contradictory statements
* Method clues
* Several unused/red-herring cards

The player must analyze the available information and drag the relevant cards into the correct fixed positions on an investigation board.

The investigation is divided into four logical stages:

1. Timeline
2. Who Was Where?
3. Find the Contradiction
4. How Was It Done?

Once these sections are correctly completed, the player can make the final accusation.

The player then identifies:

1. Who stole the relic?
2. How did the culprit enter the sanctum?

The correct final deduction allows the main storyline to continue.

---

## 2. Current Case

Case: The Missing Relic

The exact broader storyline surrounding the case may be expanded later by the story team.

The current documented solution is:

* Culprit: Varda
* Method of entry: Hidden Passage

The case is solved by establishing Varda's contradictory alibi and discovering that the sanctum could be entered without the sanctum key.

---

## 3. Player Role

The player is the Temple Guard.

The Temple Guard acts as the player's guide throughout the investigation.

The Guard should:

* Explain the investigation
* Give basic guidance
* React to incorrect placements
* Confirm correct progress
* Help the player understand when something needs to be reconsidered
* Introduce the final accusation stage
* React when the case is solved

The Guard should not directly solve the case for the player.

The player must perform the deductions themselves.

---

## 4. Core Gameplay Loop

The gameplay loop is:

```text
Read information
      ↓
Examine available cards
      ↓
Compare statements and evidence
      ↓
Drag relevant card onto board
      ↓
Continue investigating
      ↓
Complete all four sections
      ↓
Final accusation
      ↓
Identify culprit
      ↓
Identify method
      ↓
Case solved
      ↓
Continue main storyline
```

There is no permanent failure state.

If the player makes an incorrect placement, they can continue trying until the correct solution is reached.

---

# 5. Screen Layout

The prototype renders one framed wall board (`BoardOutline.png`) with no top
title header: Suspects (top left) and the paged evidence tray (bottom left),
and a cork investigation board (right) laid out like the reference mockup —
Timeline row of pinned paper notes, Soma/Devan/Varda location notes, the
Final Deduction card pinned in the centre, Suspect's Claim / Contradicting
Evidence boxes and a Methods box. Guard feedback appears in a dialogue popup
at the bottom right. Solved sections keep their cards visible but frozen.

## Left Side — Evidence Tray

The left side contains the available cards.

Cards are displayed in an evidence tray.

The evidence tray contains:

* Suspect information
* Timeline cards
* Location cards
* Contradiction/evidence cards
* Method cards
* Red herrings
* Unused evidence

The 3 suspect cards remain permanently visible as reference cards.

The remaining cards are shuffled in the evidence tray on load (Fisher-Yates, so they never start in solution order).

The player can drag cards from the evidence tray onto valid board slots.

---

## Right Side — Investigation Board

The right side contains a detective-style investigation board.

The board should visually resemble a physical case board containing:

* Cards
* Photos/placeholders
* Sections
* Connections
* Red-thread-style connections between related information

For the prototype, actual final artwork is not required.

Use:

* Placeholder cards
* Placeholder images
* CSS-based board
* Simple borders
* Basic labels
* Temporary thread/connection visuals

The design team will provide the final graphical assets later.

---

# 6. Investigation Board Sections

The board contains four main sections.

```text
┌──────────────────────────────────────────┐
│              INVESTIGATION BOARD         │
│                                          │
│  1. TIMELINE                             │
│  [ 1 ] → [ 2 ] → [ 3 ] → [ 4 ]          │
│                                          │
│  2. WHO WAS WHERE?                       │
│  SOMA   → [ LOCATION ]                   │
│  VARDA  → [ LOCATION ]                   │
│  DEVAN  → [ LOCATION ]                   │
│                                          │
│  3. FIND THE CONTRADICTION               │
│  [ SUSPECT CLAIM ]                       │
│          ↓                               │
│  [ CONTRADICTING EVIDENCE ]              │
│                                          │
│  4. HOW WAS IT DONE?                     │
│  [ METHOD CLUE 1 ] + [ METHOD CLUE 2 ]   │
│                                          │
└──────────────────────────────────────────┘
```

The exact visual design can change later.

The logical structure should remain unchanged.

---

# 7. Suspect Cards

There are three suspects.

## S1 — Soma

Role: Temple Keeper

Statement:

> "I sealed the sanctum after the evening rites and went to tend the lamps in the courtyard."

Claimed location:

Temple Courtyard

Known information:

* Possesses the sanctum key.

---

## S2 — Varda

Role: Travelling Merchant

Statement:

> "I departed before the seventh bell and went directly to the market."

Claimed location:

City Market

Known information:

* Had visited the temple earlier that afternoon.
* The relic is extremely valuable to him.

---

## S3 — Devan

Role: Temple Sculptor

Statement:

> "I remained at the eastern shrine until the seventh bell, finishing my work."

Claimed location:

Eastern Shrine

The suspect cards remain permanently visible and act as reference information during the investigation.

---

# 8. Evidence Cards

The player receives 17 cards in total.

The 3 suspect cards remain permanently visible.

The remaining investigation cards are placed in the evidence tray in shuffled order.

The cards are divided into four categories.

---

## 8.1 Timeline Cards

### T1 — The Evening Rites

The final temple rites concluded shortly before the sixth hour.

### T2 — The Sanctum Sealed

At the sixth hour, the Temple Keeper sealed the sanctum.

The relic was still within.

### T3 — The Seventh Bell

At the seventh hour, the great temple bell sounded across the city.

### T4 — The Merchant Arrives

The marketkeeper recalls Varda arriving at his stall only after the seventh bell.

### T5 — The Evening Procession

A ceremonial procession passed through the eastern quarter that evening.

Status:

Unused.

### T6 — The Courtyard Lamps

The temple courtyard was illuminated with lamps after the evening rites.

Status:

Unused.

---

# 9. Location / Where-Was-Who Cards

### L1 — Soma in the Courtyard

Soma was seen tending the courtyard lamps after sealing the sanctum.

Correct placement:

Soma → Temple Courtyard

### L2 — Devan at the Shrine

Devan's unfinished tools remained beside his work at the eastern shrine.

Correct placement:

Devan → Eastern Shrine

### L3 — Varda at the Market

The merchant was seen at the market after the seventh bell.

Correct placement:

Varda → City Market

---

# 10. Contradiction / Evidence Cards

### E1 — Varda's Claim

Statement:

> "I left before the seventh bell and went directly to the market."

### E2 — The Marketkeeper

Statement:

> "The merchant reached my stall only after the seventh bell."

These two cards create the central contradiction.

Correct relationship:

```text
Varda's Claim
      ↓
"I left before the seventh bell..."
      ↓
Marketkeeper
      ↓
Varda arrived after the seventh bell
      ↓
ALIBI CONTRADICTION — VARDA
```

---

## 10.1 Red Herring — E3

### E3 — Red Stone Dust

Fine red stone dust was found around the relic pedestal.

The same dust was found around the eastern shrine.

Status:

Unused / Red Herring.

The player should not need this card to solve the case.

---

## 10.2 Red Herring — E4

### E4 — Torn Cloth

A fragment of dark fabric matching Varda's cloak was found near the sanctum.

Status:

Unused / Red Herring.

The player should not need this card to solve the case.

---

## 10.3 Red Herring — L4

### L4 — Shrine Attendant

> "Devan remained at the eastern shrine when the seventh bell rang."

Supporting evidence for Devan → Eastern Shrine → Seventh Bell. It appears in the Contradictions tray tab.

Status:

Unused / Red Herring.

The player should not need this card to solve the case.

---

## 10.4 Red Herring — L5

### L5 — Potter's Testimony

> "I noticed Varda near the temple earlier that afternoon."

Establishes that Varda was at the temple earlier that afternoon. It appears in the Contradictions tray tab.

Status:

Unused / Red Herring.

The player should not need this card to solve the case.

---

# 11. Method Cards

### M1 — The Locked Sanctum

The sanctum door showed no signs of forced entry.

### M2 — The Hidden Passage

Behind the eastern shrine lies an old passage leading toward the rear of the sanctum.

It allows entry without the sanctum key.

Correct relationship:

```text
Locked Sanctum
      +
Hidden Passage
      ↓
THE THIEF DID NOT NEED THE KEY
```

---

# 12. Timeline Mechanics

The timeline section contains four fixed slots.

```text
[ SLOT 1 ] → [ SLOT 2 ] → [ SLOT 3 ] → [ SLOT 4 ]
```

Correct placement:

```text
SLOT 1 → T1 — Evening Rites

SLOT 2 → T2 — Sanctum Sealed

SLOT 3 → T3 — Seventh Bell

SLOT 4 → T4 — Merchant Arrives
```

Final timeline:

```text
Evening Rites
      ↓
Sanctum Sealed
      ↓
Seventh Bell
      ↓
Varda reaches Market
```

T5 and T6 remain in the evidence tray.

The player does not need to place them.

---

# 13. Who Was Where? Mechanics

This section contains three fixed location slots.

```text
SOMA  → [ LOCATION ]
VARDA → [ LOCATION ]
DEVAN → [ LOCATION ]
```

Correct placements:

```text
SOMA  → L1 — Temple Courtyard

VARDA → L3 — City Market

DEVAN → L2 — Eastern Shrine
```

L4 (now in the Contradictions tray tab) can still be read as supporting evidence for Devan's location and timeline.

L5 remains unused.

---

# 14. Contradiction Mechanics

The contradiction section contains two fixed slots.

```text
SUSPECT'S CLAIM
      ↓
CONTRADICTING EVIDENCE
```

Correct placement:

```text
SLOT 1 → E1 — Varda's Claim

SLOT 2 → E2 — Marketkeeper
```

When both cards are correctly placed, the board should reveal:

```text
ALIBI CONTRADICTION — VARDA
```

This is the key deduction of the case.

The player should understand that Varda claimed to have already gone to the market before the seventh bell, while the Marketkeeper states that Varda only arrived after the seventh bell.

---

# 15. Method Mechanics

The method section contains two fixed slots.

```text
[ METHOD CLUE 1 ] + [ METHOD CLUE 2 ]
```

Correct placement:

```text
M1 — Locked Sanctum
+
M2 — Hidden Passage
```

After both are placed, reveal:

```text
THE THIEF DID NOT NEED THE KEY
```

Supporting explanation:

The sanctum had no signs of forced entry, while the hidden passage provided an alternative entrance that did not require the sanctum key.

---

# 16. Drag and Drop Rules

All board slots are fixed.

The player cannot freely rearrange cards anywhere on the board.

Cards should be draggable from the evidence tray.

When dragging a card:

* Valid board slots should visually indicate that they can receive a card.
* The card should follow the cursor.
* Dropping onto a valid slot should place the card in that slot.
* Dropping elsewhere should return the card to the evidence tray.

Cards already placed correctly should remain on the board.

The player should be able to reconsider and move cards if required by the prototype logic.

---

# 17. Validation System

The prototype should maintain a simple case-state system.

Example:

```javascript
caseState = {
  timelineComplete: false,
  locationsComplete: false,
  contradictionComplete: false,
  methodComplete: false,
  accusationUnlocked: false,
  culprit: null,
  entryMethod: null,
  solved: false
}
```

Each board section should have its own validation logic.

---

## 17.1 Timeline Validation

Expected:

```text
T1 → T2 → T3 → T4
```

If the correct cards are placed in the correct slots:

```text
timelineComplete = true
```

Otherwise:

```text
timelineComplete = false
```

---

## 17.2 Location Validation

Expected:

```text
Soma → L1
Varda → L3
Devan → L2
```

When all three are correct:

```text
locationsComplete = true
```

---

## 17.3 Contradiction Validation

Expected:

```text
E1 → E2
```

When both are correctly placed:

```text
contradictionComplete = true
```

The board reveals:

```text
ALIBI CONTRADICTION — VARDA
```

---

## 17.4 Method Validation

Expected:

```text
M1 + M2
```

When both are correctly placed:

```text
methodComplete = true
```

The board reveals:

```text
THE THIEF DID NOT NEED THE KEY
```

---

# 18. Guard Feedback

The Guard is the primary feedback mechanism.

The player should not receive a game-over screen for incorrect deductions.

Instead, incorrect actions trigger Guard feedback.

Example incorrect feedback:

> "Something doesn't add up here. Check the statements again."

Example correct feedback:

> "That fits. Keep going."

The exact final dialogue can be replaced by the narrative/design team later.

The Guard should not explicitly reveal the correct card unless required by the final narrative.

The purpose of the Guard is to guide, not solve.

---

# 19. Progression

The four investigation sections should become progressively available.

Recommended flow:

```text
Start
 ↓
Timeline
 ↓
Who Was Where?
 ↓
Find the Contradiction
 ↓
How Was It Done?
 ↓
Final Deduction
```

However, the implementation may allow the player to inspect cards and work between sections where appropriate.

The player cannot progress to the final accusation until all four investigation sections have been correctly completed.

---

# 20. Final Deduction

Once all four investigation sections are complete, unlock:

```text
WHO STOLE THE RELIC?
```

Provide three choices:

```text
[ SOMA ]   [ VARDA ]   [ DEVAN ]
```

Correct answer:

```text
VARDA
```

Incorrect answers should not end the game.

The player can try again.

---

# 21. Entry Method Deduction

After correctly identifying Varda, unlock:

```text
HOW DID HE ENTER?
```

Provide three choices:

```text
[ KEY ]
[ FORCED ENTRY ]
[ HIDDEN PASSAGE ]
```

Correct answer:

```text
HIDDEN PASSAGE
```

Incorrect answers allow the player to try again.

---

# 22. Case Solved State

When both final answers are correct:

```text
CULPRIT → VARDA

ENTRY → HIDDEN PASSAGE
```

Display a case-solved state.

The Guard reacts to the successful deduction.

The case then hands control back to the main storyline.

The documented story continuation is:

```text
Case solved
    ↓
Guard trusts Player
    ↓
Acharya lead is revealed
```

The exact presentation of this transition can be replaced or expanded by the story team.

---

# 23. Red Herrings

Red herrings are intentionally included to make the investigation feel authentic without making the puzzle excessively difficult.

The current documented distractions are:

```text
T5 — Evening Procession
T6 — Courtyard Lamps
L4 — Shrine Attendant
L5 — Potter's Testimony
E3 — Red Stone Dust
E4 — Torn Cloth
```

The player receives these cards but does not need to place them to solve the case.

The prototype must therefore support unused cards.

Do not force every card into a board slot.

The evidence tray should continue to contain unused cards throughout the investigation.

---

# 24. UX Requirements

The prototype should prioritize clarity and ease of use.

Requirements:

* Clear distinction between evidence tray and investigation board.
* Cards should be visually recognizable.
* Evidence cards, suspect cards, and board slots are the visual focus and are
  sized large; both columns scroll internally so everything stays reachable.
* Guard feedback appears as a bottom-right dialogue popup with
  live-region semantics, never as a top bar.
* Dragging should feel responsive.
* Drop zones should be obvious.
* Correct placements should be visually acknowledged.
* Incorrect placements should not punish the player permanently.
* Completed sections should have a clear visual state.
* Final accusation should only unlock after completing the investigation.
* The player should always understand what they are currently investigating.

The game is intended to be relatively easy.

The challenge should come from connecting the information rather than difficult controls.

---

# 25. Prototype Visual Direction

Final graphics are not required at this stage.

Use placeholders for:

* Suspect portraits
* Evidence images
* Locations
* Documents
* Board background
* Red threads
* Icons
* Guard character

The prototype should establish:

* Layout
* Interaction
* Game logic
* State transitions
* Drag-and-drop behavior
* Feedback
* Progression

The design team will later replace the placeholders with final graphical assets.

---

# 26. Red Thread System

The final visual design should use a detective-board style red thread system.

For the prototype, this can be implemented simply.

Possible implementation:

```text
Card A ───────── Card B
```

using:

* CSS lines
* SVG lines
* absolutely positioned connection elements

The exact visual implementation can be changed later.

The logical relationship between cards is more important than the visual thread during prototyping.

Important connections include:

```text
Timeline cards → Timeline sequence

Suspect → Location

Varda's Claim → Marketkeeper

Locked Sanctum → Hidden Passage
```

---

# 27. Suggested Component Structure

The prototype should be built in React using JSX.

Suggested structure:

```text
src/
│
├── minigames/
│   └── M9E/
│       ├── M9E.jsx
│       ├── M9E.css
│       │
│       ├── components/
│       │   ├── EvidenceTray.jsx
│       │   ├── EvidenceCard.jsx
│       │   ├── InvestigationBoard.jsx
│       │   ├── TimelineSection.jsx
│       │   ├── LocationSection.jsx
│       │   ├── ContradictionSection.jsx
│       │   ├── MethodSection.jsx
│       │   ├── SuspectCard.jsx
│       │   ├── Guard.jsx
│       │   └── AccusationPanel.jsx
│       │
│       └── data/
│           └── caseData.js
```

This is a suggested structure and may be adjusted to match the existing Hopeless Opus codebase.

---

# 28. Case Data Structure

Case information should be separated from UI logic as much as possible.

Example:

```javascript
const suspects = [
  {
    id: "S1",
    name: "Soma",
    role: "Temple Keeper",
    statement: "...",
    claimedLocation: "Temple Courtyard"
  },
  {
    id: "S2",
    name: "Varda",
    role: "Travelling Merchant",
    statement: "...",
    claimedLocation: "City Market"
  },
  {
    id: "S3",
    name: "Devan",
    role: "Temple Sculptor",
    statement: "...",
    claimedLocation: "Eastern Shrine"
  }
];
```

Evidence should similarly use IDs.

Example:

```javascript
const evidence = [
  {
    id: "T1",
    category: "timeline",
    title: "The Evening Rites",
    description: "..."
  }
];
```

This allows the story team to change the case content without rewriting the main UI.

---

# 29. Game State

The game should track at minimum:

```text
Current investigation stage
Cards currently placed
Cards remaining in evidence tray
Completed sections
Guard feedback state
Accusation state
Selected culprit
Selected entry method
Case solved state
```

The game should not require a backend for the prototype unless the larger project requires one.

Local React state should be sufficient for the minigame.

---

# 30. Completion Logic

Overall completion condition:

```javascript
if (
  timelineComplete &&
  locationsComplete &&
  contradictionComplete &&
  methodComplete
) {
  unlockAccusation();
}
```

Then:

```javascript
if (culprit === "VARDA") {
  unlockEntryMethod();
}
```

Finally:

```javascript
if (
  culprit === "VARDA" &&
  entryMethod === "HIDDEN_PASSAGE"
) {
  caseSolved = true;
}
```

---

# 31. Important Implementation Constraints

The prototype should:

* Use React.
* Use JSX.
* Follow the existing project's coding conventions.
* Avoid introducing TypeScript unless the existing project requires it.
* Keep case data separate from visual components where practical.
* Avoid hardcoding visual assets that will later be replaced.
* Make the board sections reusable.
* Keep the final design flexible enough for the design team's assets.
* Avoid implementing unnecessary backend functionality.
* Keep the game self-contained within Minigame 9E.

---

# 32. Asset Placeholders

The following assets will eventually be supplied by the design team:

```text
Temple Guard character
Soma portrait
Varda portrait
Devan portrait

Evidence card graphics
Timeline graphics
Location graphics
Method graphics

Investigation board background
Red thread graphics
UI icons
Buttons
Final case-solved screen
```

Until those assets are available, use simple placeholder elements.

---

# 33. Future Design Integration

The implementation should be designed so that the following can be changed without rewriting the core game logic:

* Card artwork
* Suspect portraits
* Board background
* Fonts
* Colors
* Button styles
* Guard artwork
* Animations
* Red thread appearance
* Evidence card appearance
* Section styling

The design team should be able to replace placeholder assets independently from the underlying case logic.

---

# 34. Complete Solution Reference

The intended solution is:

## Timeline

```text
T1 → T2 → T3 → T4
```

```text
Evening Rites
→ Sanctum Sealed
→ Seventh Bell
→ Varda reaches Market
```

## Locations

```text
Soma → Temple Courtyard
Varda → City Market
Devan → Eastern Shrine
```

## Contradiction

```text
E1 → E2

Varda's Claim
→ Marketkeeper's Evidence
→ Alibi Contradiction — Varda
```

## Method

```text
M1 + M2

Locked Sanctum
+
Hidden Passage
→ Thief did not need the key
```

## Final Deduction

```text
Culprit:
VARDA

Entry Method:
HIDDEN PASSAGE
```

## Story Continuation

```text
Case Solved
→ Guard trusts Player
→ Acharya lead is revealed
```

---

# 35. Prototype Definition of Done

The prototype is considered complete when a player can:

1. Enter Minigame 9E.
2. See the evidence tray.
3. See the three permanent suspect cards.
4. Inspect the available evidence.
5. Drag cards onto fixed board slots.
6. Complete the timeline.
7. Complete the location section.
8. Establish Varda's contradiction.
9. Establish the hidden-passage method.
10. Receive Guard feedback.
11. Make the final accusation.
12. Select Varda as the culprit.
13. Select Hidden Passage as the entry method.
14. Reach the case-solved state.
15. Continue to the next part of the main storyline.

The prototype does not require final graphics.

The primary objective of this development stage is to prove that the investigation logic, interaction model, progression, and player experience work correctly.
