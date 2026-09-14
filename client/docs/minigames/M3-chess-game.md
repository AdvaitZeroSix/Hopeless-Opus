
# M3 — Knight's Passage

> **Author**: Abhiraj
> 
> **Date modified**: 2026-09-13
> 
> **Status**: Implemented (frontend prototype)
> 
> **Classification**: minigame reference
> 
> **Summary**: A chess based game. In this game the goal is to navigate the knight from the bottom left of the board to the top right where the lotus image is kept. The player has to dodge the enemy pieces in its current position as well as the next position. The grid shows the positions the pieces will move to in order to plan where the move the knight next. 
>
> **References — files this doc documents or depends on:**
> - Minigame: `client/src/minigames/M3.jsx` 
> - Assets: `../assets/M3/` (knight, rook, bishop, lotus, background, chessboard)
> 
> **Change log:**
> - 2026-09-13 developer — first version.
>     
>       
>     

## 1. Overview

A single self-contained component (`M3.jsx`) with an inline `<style>` block (which overrides global `body`, `html`, and `#root` defaults). It renders a styled chess board overlaying a custom background image.

  

- **Board Area** — A static chessboard image with a CSS Grid overlay for interactive squares, displaying the player's knight, moving enemy pieces, and a goal (lotus).
    
- **Sidebars** — The left sidebar houses a turn counter and a CSS-animated sand dial (hourglass) tied to the game timer. The right sidebar tracks total attempts and houses a reset button.
    
      
    

The fantasy: Guide the "Swan" (knight) from the bottom-left corner to the top-right corner, avoiding the gaze of moving enemy pieces or capturing them to clear a path.

  

## 2. Working principle

### 2.1 Content

- `PIECE_ASSETS` — Image references for the Knight, Rooks (A and B), Bishop, and the Goal (Lotus).
    
      
    
- `PATHS` — Hardcoded coordinate arrays defining the cyclical patrol routes for the three enemy pieces (`Ra`, `Rb`, `B`).
    
      
    
- `GAME_DURATION_SECONDS = 900` (15 minutes).
    
      
    

### 2.2 State (all local, in the `KnightPuzzleGame` component)

|**State**|**Purpose**|
|---|---|
|`knight`|`[x, y]` → current coordinates of the player's knight|
|`turn`|tracks the player's completed moves|
|`enemyTurn`|tracks the current phase of the enemy patrol paths|
|`captured`|`{ Ra: bool, Rb: bool, B: bool }` — tracks which enemy pieces have been removed|
|`attempts`|counts how many times the player has reset/restarted|
|`timeLeft`|counts down from 900 (15 minutes)|
|`gameOver` / `gameWon`|booleans triggering the end-state text and halting input|
|`isKnightSelected`|boolean to toggle showing valid move dots (`highlightDot`)|
|`isAnimating`|locks board interaction while move resolutions occur|
|`showInstructions`|toggles the initial "How to play" modal overlay|
|`pendingAnimation`|orchestrates state-handoff for move timing (`turn`, `isGoalSquare`, `willBecomeUnderAttack`)|

### 2.3 Interaction

- **Select Knight**: Clicking the knight's current square toggles `isKnightSelected`, highlighting valid `L-shaped` move targets.
    
      
    
- **Move Knight**: Clicking a highlighted valid square updates `knight` coordinates, increments `turn`, updates captured pieces (if landing on an enemy), and triggers the animation sequence.
    
      
    
- **Enemy Patrols & Attacks**: `getAttackedSquares` calculates all squares currently under threat by active rooks (horizontal/vertical lines of sight) and bishops (diagonal lines of sight). If the knight moves to a square that _will_ be attacked on the next enemy turn, it results in a loss.
    
      
    
- **Animation Sequence**: Moving triggers `pendingAnimation`. A `useEffect` orchestrates a 400ms delay before updating `enemyTurn`, and another 400ms delay before resolving win/loss conditions and re-enabling input.
    
      
    

### 2.4 Timer

A 1-second `setInterval` decrements `timeLeft` while the game is active (not won, not lost, time > 0). The timer is visualized both as a numerical clock (MM:SS) and as a dynamic CSS sand dial where the height of the "sand" maps directly to `(timeLeft / 900) * 100`.

  

### 2.5 End states

A message replaces the title area space when the game concludes:

  

- **won** — "You Win! Knight reached h8." Triggered when the knight lands on `[7, 7]` and survives the animation resolution.
    
      
    
- **lost** — "Game Over! Illegal Move." Triggered if the knight lands on a square actively under attack.
    
      
    
- **timed-out** — "Time's Up!" Triggered when `timeLeft` hits 0.
    
      
    

`resetGame()` resets knight position, turns, captured pieces, and end-state booleans, while incrementing the `attempts` counter. It does _not_ reset the timer—the timer continues from where it left off (unless the parent component unmounts this view).

  

### 2.6 Scoring

None. Like M1A, this prototype predates the session contract. When wired into the registry, it will need to report the sequence of moves or the total elapsed time/attempts to the server.

  

## 3. Notes / gotchas

- The inline `<style>` block aggressively sets `margin: 0 !important; padding: 0 !important; max-width: none !important;` on `body, html, #root`. This will leak outside the component and severely break the layout of a shared app shell. It must be scoped or removed when integrated.
    
      
    
- The `resetGame` function prevents spamming by checking `if (turn === 0 && !gameOver && !gameWon) return;`, but it currently does _not_ reset `timeLeft`. If the player hits "Reset Game" after timing out, the timer remains at 0 and the game instantly re-triggers a game-over state.
    
      
    
- Hardcoded string parsing for coordinates (`${cx},${cy}`) is used heavily in `Set` lookups within `getAttackedSquares`.