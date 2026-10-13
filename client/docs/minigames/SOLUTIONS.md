# Minigame Solutions — how to beat every game

> **Author**: AdvaitZeroSix
> **Date modified**: 2026-10-13
> **Status**: Reference (spoilers)
> **Classification**: QA / playtest cheat sheet
> **Summary**: The answer, or the method, for every minigame in
> `client/src/minigames/`, in story order. Use it to playtest fast, check that a
> puzzle can still be solved after a change, or help a stuck tester. Answers come
> from the game code on `staging` as of the date above. Routes that a script
> found were checked against the game's own logic.
>
> **References — files this doc documents or depends on:**
> - Games: [`client/src/minigames/`](../../src/minigames/)
> - Story order: `NEXT_MINIGAME_ROUTES` in [`registry.js`](../../src/minigames/registry.js)
> - Per-game docs: [Minigames index](./README.md)
> - Images: [`./solutions/`](./solutions/)
>
> **Change log:**
> - 2026-10-10 AdvaitZeroSix — first version, covering all 28 game files.
> - 2026-10-13 AdvaitZeroSix — re-checked every game against the code and
>   `server/config/minigameRules.js`. Corrected time limits (M1b, M6, M7, M8,
>   M9D, M9F, M12, M13, M16, M17A/B, M18, M19), added limits that were missing
>   (M9a, M9C, M11), and updated M2 (line 3 is now given), M9b (30 s attempt) and
>   M15 (timer starts when you continue to the puzzle), and added the M7 hints.
>   No answers changed.

**⚠ Spoilers. Keep this doc out of anything players can see.**

If you change a puzzle's answer data (`SOLUTION`, `answer`, `PATHS`, etc.),
update its section here in the same PR.

Conventions:

- "Click ×N" means click the control N times starting from its initial state.
- Where a full step list would be long or random, the section gives the
  **method** instead.

---

## Contents

| Story node | Game | Type |
|---|---|---|
| MG1A | [M1A The Locked Volume](#m1a--the-locked-volume) | answer |
| MG1B / MG1BD | [M1b Restricted Archive](#m1b--restricted-archive) | answer |
| MG2 | [M2 The Buried Verse](#m2--the-buried-verse) | answer |
| MG3 | [M3 Knight's Passage](#m3--knights-passage) | move list |
| MG4A | [M4A Moongod Sanctuary](#m4a--moongod-sanctuary) | answer |
| MG4B | [M4B The Drowned Bloom](#m4b--the-drowned-bloom-whirlpool) | method |
| MG4C | [M4c Temple Shape Grid](#m4c--temple-shape-grid) | answer grid |
| MG5 | [M5 The Lighthouse Signal](#m5--the-lighthouse-signal) | answer |
| MG6 | [M6 The Five Fragments](#m6--the-five-fragments) | method |
| MG7 | [M7 Labyrinth of Lights](#m7--labyrinth-of-lights) | method + routes |
| MG8 | [M8 The Cipher Wheel](#m8--the-cipher-wheel) | answer |
| MG9A | [M9a The Six Teachings](#m9a--the-six-teachings) | answer |
| MG9B | [M9b The Gathering Path](#m9b--the-gathering-path) | route |
| MG9C | [M9C The Merchant's Web](#m9c--the-merchants-web) | trade list |
| MG9D | [M9D River Crossing](#m9d--river-crossing) | crossing list |
| MG9E | [M9E The Missing Relic](#m9e--the-missing-relic) | answer |
| MG9F | [M9F Tower of Hanoi — Colour Twist](#m9f--tower-of-hanoi--colour-twist) | move list |
| MG10 | [M10 The Beam Balance](#m10--the-beam-balance) | answer |
| MG11 | [M11 Little Alchemy](#m11--little-alchemy-the-celestial-compass) | recipe list |
| MG12 | [M12 The Stepwell Maze](#m12--the-stepwell-maze) | picture |
| MG13 | [M13 The Astral Mechanism](#m13--the-astral-mechanism) | answer |
| MG14 | [M14 Flask Flex](#m14--flask-flex-the-alchemists-duel) | lookup table |
| MG15 | [M15 Sliding Puzzle](#m15--sliding-puzzle) | method |
| MG16 | [M16 Trial of Shifting Walls](#m16--trial-of-shifting-walls) | moves |
| MG17A | [M17B The Lotus Trial](#m17b--the-lotus-trial-story-node-mg17a) | answer grid |
| MG17B | [M17A Tile Match](#m17a--tile-match-story-node-mg17b) | picture |
| MG18 | [M18 Summation Wheel](#m18--summation-wheel) | answer |
| MG19 | [M19 The Keeper's Study](#m19--the-keepers-study) | answer |

---

## M1A — The Locked Volume

Source: [`M1A.jsx`](../../src/minigames/M1A.jsx) · 10 min · 3 lives

1. Use **← / →** to flip the book between the cover and the spine.
2. The cover shows three riddles; clicking the spot beside each one unlocks a
   hint for it (3 hints max). The riddles point to **Lotus**, **Moon** and **Ring**.
3. On the spine, set the three slots (top → bottom) to **Lotus, Moon, Ring** and
   press Confirm.

Each slot click cycles: empty → Moon → Diamond → Lotus → Ring → Star.

| Slot | Symbol | Clicks from empty |
|---|---|---|
| Top | Lotus | ×3 |
| Middle | Moon | ×1 |
| Bottom | Ring | ×4 |

Confirm stays disabled until all three slots have a symbol. A wrong Confirm costs a life.

## M1b — Restricted Archive

Source: [`M1b.jsx`](../../src/minigames/M1b.jsx) · 5 min · 3 lives

Three rounds, each with three doors. Pick the door with the right number:

| Round | Puzzle | Doors (L / M / R) | Answer |
|---|---|---|---|
| 1 | flowers | 8 / 9 / 10 | **9 — middle door** |
| 2 | Fibonacci | 7 / 8 / 9 | **8 — middle door** |
| 3 | squares | 32 / 40 / 36 | **36 — right door** |

A wrong door costs a life and plays a jump-scare.

## M2 — The Buried Verse

Source: [`M2.jsx`](../../src/minigames/M2.jsx) · 15 min (timer starts when you press Start)

**Stage 1 — decode four lines.** Only letters are checked, so you can skip
punctuation:

1. `WHEN KINGDOMS SLEPT BENEATH THE WEIGHT OF TIME`
2. `THE QUILL MAY PERISH AND THE WRITTEN WORD DECAY`
3. `SEEK WHERE STONE AND CRAFT PRESERVE THE PAST`
4. `BENEATH WHAT SILENT HANDS HAVE LEFT BEHIND`

**Stage 2 — order the poem.** Lines 1, 3 and 8 are already placed. Drag the
other five (lines 2, 4, 5, 6 and 7) into rhyme order (AABBCCDD):

1. When kingdoms slept beneath the weight of time, *(fixed)*
2. And sacred halls grew still in their decline,
3. The quill may perish, and the written word decay, *(given)*
4. Yet what ancient hands have wrought shall not fade away.
5. Seek where stone and craft preserve the past,
6. Where every carved form makes memory last.
7. Beneath what silent hands have left behind,
8. The next forgotten truth awaits to be divined *(fixed)*

Then press **Check order**.

## M3 — Knight's Passage

Source: [`M3.jsx`](../../src/minigames/M3.jsx) · 15 min (kept in `localStorage`)

The knight starts bottom-left (**a1**) and the lotus goal is top-right (**h8**).
Two rooks and a bishop patrol fixed loops, and they move after every knight move.
You lose the attempt (Reset to retry) if you land on a square that is attacked
before or after the enemies move. The goal square is safe even when attacked.

In the table below, files a–h run left → right and ranks 1–8 run bottom → top.
This is a shortest route (8 moves), found by a search over the enemy patrols:

| # | Move to | (column, row) |
|---|---|---|
| 1 | b3 | (2, 3) |
| 2 | d2 | (4, 2) |
| 3 | e4 | (5, 4) |
| 4 | f2 | (6, 2) |
| 5 | g4 | (7, 4) |
| 6 | h6 | (8, 6) |
| 7 | f7 | (6, 7) |
| 8 | **h8** | goal |

To move, click the knight, then click the target square. Wait for the enemy
animation to finish before the next move. Only running out of time ends the
minigame.

## M4A — Moongod Sanctuary

Source: [`M4A.jsx`](../../src/minigames/M4A.jsx) · 2 min

1. Click each of the four sculptures (Bow, Sword, Spear, Shield) and acquire
   its relic.
2. Place the relics on the palms **in this order**, because placement order is
   checked:

| Order | Relic | Palm |
|---|---|---|
| 1 | Bow | upper-left |
| 2 | Spear | lower-left |
| 3 | Shield | lower-right |
| 4 | Sword | upper-right |

3. Press Submit. If you get "Wrong offering", clear the palms and place them
   again in this order.

## M4B — The Drowned Bloom (Whirlpool)

Source: [`M4B.jsx`](../../src/minigames/M4B.jsx) · 7 min global · 10 s per dive · 3 lives

**Method:** the relic image is cut into 4 rings, each rotated by a random
amount. You win when every inner ring is within **4°** of the outer ring when
you let go.

- Press **IN** to dive. Leave the **outer ring** alone and use it as the
  reference.
- Drag each inner ring until its picture lines up with the outer ring's
  picture. Lines and edges should run straight across the ring borders. The
  check runs on pointer-up.
- Each dive lasts 10 seconds, and the view gets blurrier as time runs out.
  Press **OUT** before 0 to keep your lives; your rings stay where you left them.
  Running out of time reshuffles them, so work outside → in.
- Running out of time in a dive costs one life.

## M4c — Temple Shape Grid

Source: [`M4c.jsx`](../../src/minigames/M4c.jsx) · 4 min (from Start) · 3 lives · 2 hints

This is a 6 × 6 shape sudoku: each row, column and 2 × 3 box holds every shape
once. Clicking a cell cycles: empty → Sun → Moon → Star → Lotus → Diamond →
Bow (code ids CIRCLE, TRIANGLE, SQUARE, STAR, DIAMOND, HEXAGON). The full
answer (fixed cells are already filled in):

| | c1 | c2 | c3 | c4 | c5 | c6 |
|---|---|---|---|---|---|---|
| r1 | Sun | Moon | Star | Lotus | Diamond | Bow |
| r2 | Lotus | Diamond | Bow | Sun | Moon | Star |
| r3 | Moon | Star | Lotus | Diamond | Bow | Sun |
| r4 | Diamond | Bow | Sun | Moon | Star | Lotus |
| r5 | Star | Lotus | Diamond | Bow | Sun | Moon |
| r6 | Bow | Sun | Moon | Star | Lotus | Diamond |

A Submit with conflicts costs a life (clashing cells are outlined in red). The
puzzle has exactly one solution, so any complete valid grid is this one.

## M5 — The Lighthouse Signal

Source: [`M5.jsx`](../../src/minigames/M5.jsx) · 3 min (from Start) · **one guess only**

1. **Start Game** → telescope.
2. Bring the blur from **29 to exactly 0**. Knob I changes it by 7 per detent
   and Knob II by 3. Turning a knob anticlockwise lowers the blur.
   - Knob I: **2 detents anticlockwise** (29 → 15)
   - Knob II: **5 detents anticlockwise** (15 → 0)
3. The beam flashes `.-.. ..- -. .-` in Morse code.
4. Type **`LUNA`** and press Confirm. A wrong word loses the game immediately.

## M6 — The Five Fragments

Source: [`M6.jsx`](../../src/minigames/M6.jsx) · 4 min · no lives

**Method:** the target positions are worked out by an image-matching solver at
load time, so they aren't fixed coordinates. Wait for "Preparing the
fragments…" to finish. Each fragment is a piece of the lotus photo, and rotation
is automatic, so you only choose where it goes.

- Match the visible detail on each fragment (petal edge, centre, base) to the
  same area of the ghost outline. The two lower outer fragments (#1 left, #3
  right) belong in the bottom half of the flower.
- A drop counts if it lands within about a third of the fragment's size of its
  true centre. Aim for the middle of where the piece should sit.
- Wrong drops only add to the move counter, so try again as often as needed.

## M7 — Labyrinth of Lights

Source: [`M7.jsx`](../../src/minigames/M7.jsx) · 5 min · no lives · 10 hints

**Method:** treat it as a "connect the colours" puzzle. Each ray goes from its
source dot to the receiver dot of the same colour, and no two rays may use the
same cell. Every cell between them is a mirror. A ray stops at the first mirror
you haven't clicked yet, and that mirror pulses.

Clicking a mirror chooses **where the ray goes next**, whichever way it came in:

| Clicks on a fresh mirror | Ray leaves |
|---|---|
| 1 | clockwise (next sector) |
| 2 | outward (next ring out) |
| 3 | anticlockwise |
| 4 | inward (next ring in) |

(Innermost ring: 4 clicks also gives clockwise. Outermost ring: 2 clicks gives
anticlockwise.)

The **Hints** button (10 per run) reveals one step per colour, in the order red,
green, orange, yellow, cyan, blue, magenta, maroon.

Work one colour at a time. Click the pulsing mirror until the ray points at
the next cell you want, then move to the new pulsing mirror.

A working routing, checked against the game's own ray tracer (`ring.sector`,
ring 1 = innermost, sector 1 = first sector clockwise from 12 o'clock, source
first, receiver last):

| Colour | Route |
|---|---|
| Cyan | 6.12 → 6.13 → 6.14 → 6.1 → 6.2 → 6.3 → 6.4 → 6.5 → 6.6 → **6.7** (all mirrors: 1 click, clockwise) |
| Dark blue | 5.11 → 5.12 → 5.13 → 5.14 → 5.1 → **5.2** (all mirrors: 1 click) |
| Yellow | 6.11 → 6.10 → 5.10 → **4.10** (both mirrors: 4 clicks, inward) |
| Magenta | 1.14 → 1.1 → 1.2 → 2.2 → 2.3 → **3.3** |
| Maroon | 3.2 → 3.1 → 2.1 → 2.14 → 2.13 → 1.13 → 1.12 → 1.11 → 1.10 → **1.9** |
| Green | 1.3 → 1.4 → 2.4 → 3.4 → 4.4 → 4.5 → 5.5 → 5.6 → 5.7 → **5.8** |
| Red | 4.13 → 4.12 → 4.11 → 3.11 → 3.10 → 3.9 → 3.8 → 3.7 → 2.7 → **2.6** |
| Orange | 5.4 → 5.3 → 4.3 → 4.2 → 4.1 → 4.14 → 3.14 → 3.13 → 3.12 → 2.12 → 2.11 → 2.10 → 2.9 → 2.8 → 1.8 → 1.7 → 1.6 → 1.5 → 2.5 → 3.5 → 3.6 → 4.6 → 4.7 → 4.8 → 4.9 → 5.9 → 6.9 → **6.8** |

Route the short colours first (cyan, blue, yellow, magenta), then the rest.
Orange goes last and winds through the gaps the others leave.

## M8 — The Cipher Wheel

Source: [`M8.jsx`](../../src/minigames/M8.jsx) · 3 min · 3 lives

The rings are: **outer = binary codes, middle = letters, inner = symbols**. For
each inscription:

1. **Calibrate:** turn the three rings to the parchment clue and press the
   centre lock.
2. **Reveal:** the rings now turn together. Bring each code to the pointer and
   press Reveal.

| Inscription | Calibrate (outer / middle / inner) | Codes in order | Word |
|---|---|---|---|
| I | `101` / **U** / U-pictogram | `1011` `100` `1111` (I and A are given) | **VIJAY** |
| II | `10` / **O** / O-pictogram | `1101` `011` `1001` (both A's are given) | **NAGAR** |
| III | `11` / **T** | `1011` `1011` `111` (1 and 4 are given; V, then V + I = VI) | **1564** |

A wrong lock or reveal costs a life. The game is won once all three
inscriptions are decoded.

## M9a — The Six Teachings

Source: [`M9a.jsx`](../../src/minigames/M9a.jsx) · 5 min · 3 lives

**Answer: Knowledge, Power, Material.** Drag these three cards into the box,
flip all three (Check stays disabled until they're read), then press **Check**.

Why: with exactly four teachings true, the only consistent set is K, P, M true
and T, C, D false. Then the teachings of Time, Material, Power and Destiny are
true, and those of Knowledge and Chaos are false. This is the only assignment
that works.

## M9b — The Gathering Path

Source: [`M9b.jsx`](../../src/minigames/M9b.jsx) · 30 s per attempt · 3 hearts

Collect all 7 elders by clicking each one while standing directly next to them.
Clicking is free and doesn't use time. Then walk onto the shrine (bottom-right).
Shortest route, **41 steps** (arrow keys / WASD), with clicks in brackets:

> ↓, →×3, **[Asha]**, →×2, ↓, **[Meera]**, →, ↓×3, **[Narayan]**, ←×2, ↑,
> ←×3, **[Harish]**, ↓×2, **[David]**, ↑×2, →×2, ↓, →×3, ↓, →×2, ↑×2,
> **[Fatima]**, ↑×3, **[Joseph]**, ↓×5, →

Each "[name]" means: click that elder's glowing portrait before the next move.
You need about one step per 0.7 s, so keep a steady rhythm.

## M9C — The Merchant's Web

Source: [`M9C.jsx`](../../src/minigames/M9C.jsx) · 15 min · exactly 10 exchanges

Start with 2 coins. You must finish the **10th exchange with exactly 7 coins**.
Each stall's buy/trade can only be used once, but selling is always allowed. One
solution:

| # | Exchange | Coins after |
|---|---|---|
| 1 | Buy Rice | 0 |
| 2 | Trade Rice → Spoon | 0 |
| 3 | Sell Spoon | 4 |
| 4 | Buy Wood | 1 |
| 5 | Trade Wood → Salt | 1 |
| 6 | Sell Salt | 7 |
| 7 | Buy Mirror | 3 |
| 8 | Trade Mirror → Basket | 3 |
| 9 | Trade Basket → Bowl | 3 |
| 10 | Sell Bowl | **7** ✓ |

(Alternative ending for 7–10: Buy Basket (1), Trade Basket → Bowl, Trade Bowl →
Mug, Sell Mug (7).)

## M9D — River Crossing

Source: [`M9D.jsx`](../../src/minigames/M9D.jsx) · 5 min · 3 lives

All 3 priests (P) and 3 tribals (T) start on the **right** bank with the boat.
Get everyone to the left bank. The boat holds at most 2 people and can't cross
empty. When the boat leaves, the bank it leaves behind must not have priests
outnumbered by tribals. This is the classic 11-crossing solution, which keeps
both banks safe at every step:

| # | Cross | Who rows | Left bank after | Right bank after |
|---|---|---|---|---|
| 1 | R → L | 2 T | 0P 2T | 3P 1T |
| 2 | L → R | 1 T | 0P 1T | 3P 2T |
| 3 | R → L | 2 T | 0P 3T | 3P 0T |
| 4 | L → R | 1 T | 0P 2T | 3P 1T |
| 5 | R → L | 2 P | 2P 2T | 1P 1T |
| 6 | L → R | 1 P + 1 T | 1P 1T | 2P 2T |
| 7 | R → L | 2 P | 3P 1T | 0P 2T |
| 8 | L → R | 1 T | 3P 0T | 0P 3T |
| 9 | R → L | 2 T | 3P 2T | 0P 1T |
| 10 | L → R | 1 T | 3P 1T | 0P 2T |
| 11 | R → L | 2 T | **3P 3T** | — |

Tap villagers to board them, tap passengers to get them off, and press the
bank's arrow to sail. Passengers stay in the boat after a crossing until you tap
them off. You can leave whoever rows back next in the boat. The game is won the
moment the last passenger steps off on the left bank.

(The game only checks the bank being left, so a 9-crossing shortcut also works.
The table above is safe under the strict rule too.)

## M9E — The Missing Relic

Source: [`M9E.jsx`](../../src/minigames/M9E.jsx) · 15-minute countdown that starts on Start (wrong placements are counted)

Fill the board section by section. Each section unlocks the next.

| Section | Slot | Card |
|---|---|---|
| Timeline | 1 → 4 | T1 The Evening Rites, T2 The Sanctum Sealed, T3 The Seventh Bell, T4 The Merchant Arrives |
| Locations | Soma / Varda / Devan | L1 Soma in the Courtyard / L3 Varda at the Market / L2 Devan at the Shrine |
| Contradictions | 1, 2 | E1 Varda's Claim, E2 The Marketkeeper |
| Methods | either slot | M1 The Locked Sanctum, M2 The Hidden Passage |

Then accuse **Varda** and choose **Hidden Passage** as the entry method.

Red herrings: T5, T6, L4, L5, E3, E4.

## M9F — Tower of Hanoi — Colour Twist

Source: [`M9F.jsx`](../../src/minigames/M9F.jsx) · 5 min · 3 hints

All pots start blue on Tower 1. A pot may not go on a smaller pot or on a pot
showing the same colour. While holding a pot, press **Rotate** (bottom-left) to
flip its colour. The goal is all three pots on Tower 3 in alternating colours.
Shortest solution (7 placements):

| # | Pot | From → To | Rotate while holding? |
|---|---|---|---|
| 1 | Small | 1 → 3 | — |
| 2 | Medium | 1 → 2 | — |
| 3 | Small | 3 → 2 | **yes** (→ pink) |
| 4 | Large | 1 → 3 | — |
| 5 | Small | 2 → 1 | — |
| 6 | Medium | 2 → 3 | **yes** (→ pink) |
| 7 | Small | 1 → 3 | **yes** (→ blue) |

Result, bottom to top: blue / pink / blue ✓. To move a pot, click the source
tower to lift it, then click the target tower.

## M10 — The Beam Balance

Source: [`M10.jsx`](../../src/minigames/M10.jsx) · 3 attempts

Moon = 2, Diamond = 3, target = 7. Put **2 Moons + 1 Diamond** on the tray and
press Check. This is the only combination that makes 7. An empty tray doesn't
cost an attempt.

## M11 — Little Alchemy: The Celestial Compass

Source: [`M11.jsx`](../../src/minigames/M11.jsx) · 10 min · 3 hearts

Starters: Stone, Light, Energy, Star. Recipes must be made **in this order**. A
valid recipe made out of order still costs a heart.

| # | Combine | Makes |
|---|---|---|
| 1 | Light + Energy | Firefly |
| 2 | Stone + Star | Lantern |
| 3 | Light + Star | Telescope |
| 4 | Lantern + Star | Navigation |
| 5 | Star + Telescope | Constellation |
| 6 | **Telescope + Energy** | **Celestial Compass** ✓ |

## M12 — The Stepwell Maze

Source: [`M12.jsx`](../../src/minigames/M12.jsx) · 5 min

Press on the arrow at the top of the maze and keep holding. Drag along the red
route into the stepwell at the centre. Letting go resets the water, so do it in
one drag. Water can't cross walls, so if it stops, back up a little and follow
the channel.

![M12 maze route](./solutions/M12-maze-solution.jpg)

(The collision map only opens along the true route, so the water won't enter
the dead ends.)

## M13 — The Astral Mechanism

Source: [`M13.jsx`](../../src/minigames/M13.jsx) · 15 min · no lives

**Stage 1:** click **Blue Light**, then **Continue to Magnetic Testing**.

**Stage 2 — magnets** (strength = number of field rings shown once placed: 2 → 2
rings, 3 → 4, 5 → 5, 7 → 7):

| Petal | Strength |
|---|---|
| Top | **7** |
| Upper-left | **3** |
| Upper-right | **5** |
| Lower-left | **2** |
| Lower-right | **3** |

The table layout is: left column top → bottom = 2, 5, 3, 7; right column top →
bottom = 3, 7, 2, 5.

**Stage 3 — gears.** The tray's top row holds gears 1–6 (left → right) and the
bottom row holds gears 7–11.

| Node (on the box) | Gear |
|---|---|
| Top row, left (1) | Gear 1 — top row #1 |
| Top row, middle (2) | Gear 3 — top row #3 |
| Top row, right (3) | Gear 6 or 7 |
| Middle row, 1st (5) | Gear 6 or 7 (whichever is left) |
| Middle row, 2nd (6) | Gear 8 — bottom row #2 |
| Middle row, 3rd (7) | Gear 9 — bottom row #3 |
| Middle row, 4th (8) | Gear 10 — bottom row #4 |
| Bottom row, far left (4) | Gear 4 — top row #4 |
| Bottom row, 2nd (9) | Gear 2 — top row #2 |
| Bottom row, 3rd (10) | Gear 5 — top row #5 |
| Bottom row, right (11) | Gear 11 — bottom row #5 |

After the final video, press **Continue →** on the win card. M13 only reports
the win when that button is pressed.

## M14 — Flask Flex: The Alchemist's Duel

Source: [`M14.jsx`](../../src/minigames/M14.jsx) · first to 5 wins (up to 9 rounds) · 8 s to answer · rival answers in ~3.5–6.5 s

**Rule:** pick the shelf vessel that shares **neither shape nor colour** with
either workbench vessel. The shelf is always (keys 1–5): Amethyst Flask,
Saffron Alembic, Lapis Mortar, Verdigris Retort, Cinnabar Crucible.

Only 8 workbench pairs exist, so you can memorise them:

| Workbench pair | Answer | Key |
|---|---|---|
| Saffron Flask + Verdigris Mortar | Cinnabar Crucible | 5 |
| Lapis Alembic + Amethyst Retort | Cinnabar Crucible | 5 |
| Lapis Alembic + Amethyst Crucible | Verdigris Retort | 4 |
| Lapis Alembic + Cinnabar Flask | Verdigris Retort | 4 |
| Verdigris Mortar + Amethyst Crucible | Saffron Alembic | 2 |
| Verdigris Mortar + Cinnabar Flask | Saffron Alembic | 2 |
| Amethyst Crucible + Verdigris Alembic | Lapis Mortar | 3 |
| Cinnabar Flask + Verdigris Alembic | Lapis Mortar | 3 |

The answer is never the Flask (key 1). A wrong pick loses the round, so press
the number key as soon as you're sure.

## M15 — Sliding Puzzle

Source: [`M15.jsx`](../../src/minigames/M15.jsx) · 5 min (starts when you continue from the parchment to the puzzle)

**Method:** the board is shuffled randomly every time, so there's no fixed move
list.

- The drawer parchment shows each symbol with its number. Arrange tiles
  **1 2 3 / 4 5 6 / 7 8 _** with the gap bottom-right. The in-game
  **Instructions** panel also shows this goal layout, and
  [`final solution.png`](../../src/assets/M15/final%20solution.png) shows the
  finished board.
- The timer starts as soon as you continue from the drawer parchment to the
  puzzle, so read the parchment first.
- Standard 3 × 3 method:
  1. Solve the top row (1, 2, 3). Place 1 and 2, then bring 3 in below its
     corner and cycle it up.
  2. Solve the left column (4, 7) the same way. Place 7 under 4's spot, then
     rotate both in together.
  3. Cycle the last 2 × 2 (5, 6, 8) round until it falls into place.
- After it's solved (or time runs out), read the letter. **NEXT** on the last
  page continues the story.

## M16 — Trial of Shifting Walls

Source: [`M16.jsx`](../../src/minigames/M16.jsx) · 5 min for both chambers · 2 retries

Click a wall to lift it, then click the empty slot to drop it. You get exactly
as many moves as walls to move, so don't move a wall that's already right.

**Chamber 1 (3 × 2, 2 moves)** — goal: the top-middle square plus the
bottom-right square.

| Move this wall | To |
|---|---|
| Horizontal wall in the **left column, middle line** | **Right edge** of the bottom-right cell |
| Vertical wall on the **left side of the bottom-middle cell** | **Bottom edge** of the bottom-right cell |

**Chamber 2 (3 × 3, 3 moves)** — start: a `#` shape. Goal: three squares that
touch only at corners (top-middle, middle-right, bottom-middle).

| Move this wall | To |
|---|---|
| Horizontal wall in the **left column, upper line** | **Top edge** of the top-middle cell |
| Horizontal wall in the **left column, lower line** | **Bottom edge** of the bottom-middle cell |
| Vertical wall on the **left side of the centre cell** | **Right edge** of the middle-right cell |

(Which wall goes to which target doesn't matter. Only the final layout is
checked.)

## M17B — The Lotus Trial (story node MG17A)

Source: [`M17B.jsx`](../../src/minigames/M17B.jsx) · 5 min

> Note: `registry.js` maps **MG17A → M17B.jsx** (this game) and
> **MG17B → M17A.jsx** (tile match).

Place one lotus per row, column and realm, with no two touching. Click a cell
twice (swords → lotus) to place one. Answer (rows top → bottom, columns
left → right):

| Row | Column | Realm |
|---|---|---|
| 1 | 7 | orange |
| 2 | 1 | purple |
| 3 | 6 | blue |
| 4 | 4 | white (the single cell) |
| 5 | 2 | green |
| 6 | 5 | red |
| 7 | 3 | yellow |

Start from the forced cell: the white realm is one square (row 4, col 4).

## M17A — Tile Match (story node MG17B)

Source: [`M17A.jsx`](../../src/minigames/M17A.jsx) · 5 min

Drag the nine tiles onto the 3 × 3 board so touching edges show the same symbol
and colour. Tiles can't be rotated, and dropping one tile on another swaps them.
Finished board:

![M17A solved board](./solutions/M17A-tile-solution.jpg)

The win check compares exact positions. By file name the layout is
`tile1 tile5 tile6 / tile8 tile4 tile7 / tile2 tile3 tile9`.

## M18 — Summation Wheel

Source: [`M18.jsx`](../../src/minigames/M18.jsx) · 10 min (kept in `localStorage`)

Target sum = **15** (the hint lights up **XV** on the wall). Every radial
column of three numbers must add to 15. Only one position works:

- **Middle ring: ↻ ×2**
- **Inner ring: ↺ ×1**

You can drag the rings instead. The result is the middle ring two sectors
clockwise and the inner ring one sector anticlockwise from the start.

## M19 — The Keeper's Study

Source: [`M19.jsx`](../../src/minigames/M19.jsx) · 5 min

1. **Radio** → frequency **7139**.
2. **Clock** → its numbers are replaced by symbols. Positions 7, 1, 3, 9 are
   **Tree, Moon, Wave, Star**.
3. **Box** → set the four dials (left → right). Each dial starts on Moon, and
   each click moves it forward one symbol:

| Dial | Symbol | Clicks |
|---|---|---|
| 1 | Tree | ×6 |
| 2 | Moon | ×0 |
| 3 | Wave | ×2 |
| 4 | Star | ×8 |

4. The open lid shows **II, IV, I, III** and the words **Star, Semi, Moon,
   Drew**. Take the 2nd, 4th, 1st and 3rd letters: **T I M E**.
5. **Door panel** → type **`TIME`** to win.
