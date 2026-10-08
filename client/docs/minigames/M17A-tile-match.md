# M17A - Tile Match

## Description

A 3×3 edge-matching puzzle where the player must arrange nine tiles so that every pair of touching edges has the same colour and number.

The tiles are provided in a separate tile area and must be dragged onto the board to form the correct arrangement.

## Controls

- **Drag & Drop:** Drag tiles from the tile area onto the board.
- **Swap:** Dropping a tile onto an occupied cell swaps the two tiles.
- **Reset:** Reshuffles the tiles and restarts the timer.
- **Instructions:** Opens the game instructions.
- Tiles cannot be rotated.

## Working Principle

### Board & Tiles

The game uses a 3×3 board with nine unique tiles. Each tile has four edges:

- Top
- Right
- Bottom
- Left

Each edge contains a colour and a number.

Two adjacent tiles are considered connected correctly only when the touching edges have both the **same colour and same number**.

### State

The game maintains:

- Current tile positions
- Game status: `idle`, `running`, `won`, or `lost`
- Remaining time
- Instructions modal state
- Currently dragged tile

### Drag & Drop

Tiles use pointer-based drag and drop, supporting both mouse and touch input.

Dropping a tile onto another occupied cell swaps their positions.

### Timer

The default timer is **10 minutes**.

The timer starts when the player closes the instructions using **Got it**. It pauses while the instructions modal is open.

If the timer reaches zero before the puzzle is solved, the game enters the `lost` state.

### Win Condition

The board is checked whenever the tile arrangement changes.

The game is won when:

1. All 9 board cells are occupied.
2. Every horizontal connection has matching colour and number.
3. Every vertical connection has matching colour and number.

On success, the `onWin` callback is called with the remaining time.

### Lose Condition

The player loses when the timer reaches `00:00` before completing the puzzle. The `onLose` callback is then triggered.



## Source

`client/src/minigames/M17A/TileMatchGame.jsx`