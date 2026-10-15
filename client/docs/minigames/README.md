# Minigames

> One doc per minigame. Each covers a brief description, the controls, the full
> working principle (state, timers, win/lose, scoring), and a reference to the
> source file.
> New minigame? Copy [`../../../docs/DOC-TEMPLATE.md`](../../../docs/DOC-TEMPLATE.md),
> add a doc here, and add a row below — see
> [`../../AGENTS.md`](../../AGENTS.md) → **Documenting a New Game or Feature**.

---

## Index

| ID | Title | Source | `?game=` | Doc |
|---|---|---|---|---|
| M1A | The Locked Volume | [`M1A.jsx`](../../src/minigames/M1A.jsx) | `M1A` | [M1A-locked-volume.md](./M1A-locked-volume.md) |
| M1b | Restricted Archive | [`M1b.jsx`](../../src/minigames/M1b.jsx) | *(not wired)* | [M1b-restricted-archive.md](./M1b-restricted-archive.md) |
| M2 | The Buried Verse | [`M2.jsx`](../../src/minigames/M2.jsx) | `/m2` and `/poem` | [M2-poem-encryption.md](./M2-poem-encryption.md) |
| M4c | Temple Shape Grid | [`M4c.jsx`](../../src/minigames/M4c.jsx) | *(not wired)* | [M4c-temple-shape-grid.md](./M4c-temple-shape-grid.md) |
| M5 | The Lighthouse Signal | [`M5.jsx`](../../src/minigames/M5.jsx) | `M5` | [M5-lighthouse-signal.md](./M5-lighthouse-signal.md) |
| M12 | The Stepwell Maze | [`M12.jsx`](../../src/minigames/M12.jsx) | `M12` | [M12-stepwell-maze.md](./M12-stepwell-maze.md) |
| M9a | The Six Teachings | [`M9a.jsx`](../../src/minigames/M9a.jsx) | `/m9a` | [M9a-six-teachings.md](./M9a-six-teachings.md) |
| M9b | The Gathering Path | [`M9b.jsx`](../../src/minigames/M9b.jsx) | `/m9b` | [M9b-gathering-path.md](./M9b-gathering-path.md) |
| M11 | Little Alchemy: The Celestial Compass | [`M11.jsx`](../../src/minigames/M11.jsx) | `/m11` | [M11-little-alchemy.md](./M11-little-alchemy.md) |
| M9C | The Merchant's Web | [`M9C.jsx`](../../src/minigames/M9C.jsx) | `/m9c` | [M9C-merchant-web.md](./M9C-merchant-web.md) |
| M9E | The Missing Relic | [`M9E.jsx`](../../src/minigames/M9E.jsx) | `/m9e` | [M9E-the-missing-relic.md](./M9E-the-missing-relic.md) |
| M4B | The Drowned Bloom (Whirlpool) | [`M4B.jsx`](../../src/minigames/M4B.jsx) | `/whirlpool` | [M4B-whirlpool.md](./M4B-whirlpool.md) |
| M4A | Moongod Sanctuary | [`M4A.jsx`](../../src/minigames/M4A.jsx) | `/m4a` | [M4A-moongod-sanctuary.md](./M4A-moongod-sanctuary.md) |
| M19 | The Keeper's Study | [`M19.jsx`](../../src/minigames/M19.jsx) | `/m19` | [M19-keepers-study.md](./M19-keepers-study.md) |
| M14 | Flask Flex: The Alchemist's Duel | [`M14.jsx`](../../src/minigames/M14.jsx) | `/m14` | [M14-flask-flex.md](./M14-flask-flex.md) |
| M3 | Knight's Passage | [`M3.jsx`](../../src/minigames/M3.jsx) | `/m3` | [M3-chess-game.md](./M3-chess-game.md) |
| M6 | The Five Fragments | [`M6.jsx`](../../src/minigames/M6.jsx) | `/m6` | [M6-five-fragments.md](./M6-five-fragments.md) |
| M7 | Labyrinth of Lights | [`M7.jsx`](../../src/minigames/M7.jsx) | `/m7` | [M7-labyrinth-of-lights.md](./M7-labyrinth-of-lights.md) |
| M8 | The Cipher Wheel | [`M8.jsx`](../../src/minigames/M8.jsx) | `/m8` | [M8-cipher-wheel.md](./M8-cipher-wheel.md) |
| M9D | River Crossing | [`M9D.jsx`](../../src/minigames/M9D.jsx) | `/m9d` | [M9D-river-crossing.md](./M9D-river-crossing.md) |
| M9F | Tower of Hanoi (Colour Twist) | [`M9F.jsx`](../../src/minigames/M9F.jsx) | `/m9f` | [M9F-Tower-of-hanoi.md](./M9F-Tower-of-hanoi.md) |
| M10 | The Beam Balance | [`M10.jsx`](../../src/minigames/M10.jsx) | `/m10` | [M10-achary-test.md](./M10-achary-test.md) |
| M13 | The Astral Mechanism | [`M13.jsx`](../../src/minigames/M13.jsx) | `/m13` | [M13-astral-mechanism.md](./M13-astral-mechanism.md) |
| M15 | Sliding Puzzle | [`M15.jsx`](../../src/minigames/M15.jsx) | `/m15` | [M15-sliding-puzzle.md](./M15-sliding-puzzle.md) |
| M16 | Trial of Shifting Walls | [`M16.jsx`](../../src/minigames/M16.jsx) | `/m16` | [M16-shifting-walls.md](./M16-shifting-walls.md) |
| M17A | Tile Match | [`M17A.jsx`](../../src/minigames/M17A.jsx) | `/m17b` (story node `MG17B`) | [M17A-tile-match.md](./M17A-tile-match.md) |
| M17B | The Lotus Trial | [`M17B.jsx`](../../src/minigames/M17B.jsx) | `/m17a` (story node `MG17A`) | [M17B-lotus-trial.md](./M17B-lotus-trial.md) |
| M18 | Summation Wheel | [`M18.jsx`](../../src/minigames/M18.jsx) | `/m18` | [M18-summation-wheel.md](./M18-summation-wheel.md) |

IDs like `M1A` / `M4c` are working names. Direct-play routes and story minigame
components are registered in `src/minigames/registry.js`; M9a is currently a
direct-play-only prototype.

## Solutions

[`SOLUTIONS.md`](./SOLUTIONS.md) — how to beat every minigame, in story order
(answers, move lists, or the method where the puzzle is random). Spoilers; for
QA and playtesting only.

## Design plans

Longer-form design docs — a full intended design, ahead of (or beyond) what is
built:

- [`./statue-temple-game-plan.md`](./statue-temple-game-plan.md)
  — full design for the Moongod sanctuary puzzle. `M4A.jsx` is the
  frontend-only prototype of that plan; [`M4A-moongod-sanctuary.md`](./M4A-moongod-sanctuary.md)
  documents the prototype as built.
