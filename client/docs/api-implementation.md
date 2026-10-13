# Minigame Backend API & Score Tracking Implementation Guide

> **Author**: Hopeless Opus Engineering Team
> **Date modified**: 2026-10-10
> **Status**: Implemented / Developer Standard
> **Classification**: Client & Backend API Implementation Manual
> **Summary**: Definitive guide for integrating server-authoritative scoring, session state persistence, retries, hints, skips, and MongoDB `user.minigames[]` array tracking across all frontend minigames.
>
> **References:**
>
> - HTTP Client: [`client/src/lib/api.js`](../src/lib/api.js)
> - Story Handoff Hook: [`client/src/useMinigameOutcome.js`](../src/useMinigameOutcome.js)
> - Story Component: [`client/src/components/GameSlide.jsx`](../src/components/GameSlide.jsx)
> - Minigame Loader: [`client/src/components/MinigameLoader.jsx`](../src/components/MinigameLoader.jsx)
> - Minigame Registry: [`client/src/minigames/registry.js`](../src/minigames/registry.js)
> - Server Routes: [`server/routes/minigameRoutes.js`](../../server/routes/minigameRoutes.js)
> - Server Controller: [`server/controllers/minigameController.js`](../../server/controllers/minigameController.js)
> - Server Rules: [`server/config/minigameRules.js`](../../server/config/minigameRules.js)
> - Scoring Engine: [`server/utils/scoringService.js`](../../server/utils/scoringService.js)
> - User Schema: [`server/models/user.js`](../../server/models/user.js)
> - Reference Implementations:
>   - [`client/src/minigames/M1A.jsx`](../src/minigames/M1A.jsx) (Locked Volume: hints, lives, retries, symbols)
>   - [`client/src/minigames/M1b.jsx`](../src/minigames/M1b.jsx) (Restricted Archive: doors, multi-stage, lives, scare)
>   - [`client/src/minigames/M2.jsx`](../src/minigames/M2.jsx) (Buried Verse: ciphers, drag-and-drop, skip, retry)
>   - [`client/src/minigames/M3.jsx`](../src/minigames/M3.jsx) (Chess Knight: moves, retries, board state)
>
> **Change log:**
>
> - 2026-10-10: Created comprehensive implementation documentation standardizing MongoDB `user.minigames[]` array tracking, anti-wipe session pattern, blackboard scoring formula, and React lifecycle synchronization.

---

## 1. Overview & Architecture

In **Hopeless Opus**, every minigame operates as a critical puzzle gate between narrative nodes. To ensure fair competition on the leaderboard, prevent cheating, and protect the user against lost progress, all scoring and session metrics are **server-authoritative**.

### Why Client-Only State Fails

Relying strictly on component state (`useState`) or standalone `localStorage` introduces critical bugs:

1. **Refresh Exploit / Wipe**: Reloading the page can wipe out recorded mistakes and retries, giving infinite attempts.
2. **Missing Leaderboard Points**: If `/api/minigames/complete` is not awaited or not invoked, `user.points` is never updated in MongoDB.
3. **Duplicate Array Entries**: Under React 18 StrictMode in development, mount effects run twice. Without proper session synchronization, duplicate game records are created in `user.minigames[]`.
4. **Desynchronized Countdown**: Client timer drift leads to penalties or premature termination compared to the server countdown.
5. **403 Forbidden Race Condition**: If the frontend advances the story before `/complete` finishes, the backend rejects the completion because the user's `currentStoryId` has already shifted past the minigame node.

---

## 2. MongoDB Schema: `user.minigames[]`

Every user document in MongoDB contains a `minigames` subdocument array defined in [`server/models/user.js`](../../server/models/user.js):

```javascript
minigames: [
  {
    minigameId: { type: String, required: true }, // e.g. "MG1A", "MG1B", "MG2", "MG3"
    startedAt: { type: Date, default: null }, // Server timestamp when player pressed start
    completedAt: { type: Date, default: null }, // Server timestamp when puzzle was resolved
    timerSeconds: { type: Number, default: 300 }, // Authoritative game duration in seconds
    timeTakenSeconds: { type: Number, default: 0 }, // Elapsed seconds used to solve the puzzle
    hintsUsed: { type: Number, default: 0 }, // Count of hints unlocked
    retries: { type: Number, default: 0 }, // Count of mistakes, board resets, or lives lost
    livesLeft: { type: Number, default: 3 }, // Remaining lives (if game is life-based)
    completed: { type: Boolean, default: false }, // True if session has finalized
    skipped: { type: Boolean, default: false }, // True if player used the skip button
    won: { type: Boolean, default: false }, // True if solved successfully
    score: { type: Number, default: 0 }, // Points earned (added to user.points)
  },
];
```

### Minigame Identifier Normalization

The server normalizes minigame IDs automatically (`server/controllers/minigameController.js`).

- Prefixes like `m1b`, `oneb`, `MG1B`, and `MG1BD` map to canonical rules.
- `MG1B` and `MG1BD` share normalized parity so story branch alternates resolve cleanly.

---

## 3. The Blackboard Scoring Engine

Points are awarded by [`server/utils/scoringService.js`](../../server/utils/scoringService.js) using the official blackboard mathematical formula:

$$\text{Score} = \text{round}\left(\max\left(0, \frac{\text{baseScore} \times \text{timeFactor}}{\text{hintDivisor} \times \text{retryDivisor}}\right)\right)$$

### Formula Components:

1. **Base Score (`baseScore`)**:
   Set in `server/config/minigameRules.js` (standard is `100` points).

2. **Time Factor & 60-Second Grace Period (`timeFactor`)**:
   Players have a 60-second grace window where **zero time penalty** is applied:
   $$\text{timeFactor} = \begin{cases} 1.0 & \text{if } t_{\text{used}} \le 60 \\ \max\left(0, 1 - \frac{t_{\text{used}} - 60}{t_{\text{limit}} - 60}\right) & \text{if } t_{\text{limit}} > 60 \text{ and } t_{\text{used}} > 60 \end{cases}$$

3. **Hint Divisor (`hintDivisor`)**:
   $$\text{hintDivisor} = 1 + \frac{\text{hintsUsed}}{3}$$
   _(Using 3 hints cuts the final score in half)._

4. **Retry Divisor (`retryDivisor`)**:
   $$\text{retryDivisor} = 1 + \frac{\text{retries}}{2}$$
   _(Each wrong move or board reset reduces the score multiplier)._

5. **Special Outcome Conditions**:
   - **Puzzle Solved (`won: true`)**: Formula score awarded (0 to 100).
   - **Loss / Out of Time / Out of Lives (`won: false`)**: Exactly **0 points**.
   - **Skipped (`skipped: true`)**: Exactly **-5 points** (deducted from `user.points`).

---

## 4. Backend API Endpoints Reference

All endpoints are authenticated using the Bearer JWT token attached automatically by `client/src/lib/api.js`.

| Endpoint                            | Method | Payload                      | Purpose                                                             |
| ----------------------------------- | ------ | ---------------------------- | ------------------------------------------------------------------- |
| `/api/minigames/status/:minigameId` | `GET`  | _(URL parameter)_            | Reads current session and rules without database mutation.          |
| `/api/minigames/start`              | `POST` | `{ minigameId }`             | Initializes or resumes session, records `startedAt`.                |
| `/api/minigames/begin`              | `POST` | `{ minigameId }`             | Once per session: resets `startedAt` to now and sets `begunAt`.     |
| `/api/minigames/retry-reset`        | `POST` | `{ minigameId, deductLife }` | Increments `retries` count and optionally decrements `livesLeft`.   |
| `/api/minigames/hint`               | `POST` | `{ minigameId }`             | Unlocks hint up to `maxHints`, increments `hintsUsed`.              |
| `/api/minigames/skip`               | `POST` | `{ minigameId }`             | Skips challenge (if permitted), applies -5 penalty, completes game. |
| `/api/minigames/complete`           | `POST` | `{ minigameId, won, ... }`   | Computes final score, awards points to team, marks completed.       |

---

### Detailed Endpoint Specifications

#### 1. Get Status: `GET /api/minigames/status/:minigameId`

Retrieves existing session data from `user.minigames[]` and rule definitions.

- **Request URL**: `/api/minigames/status/MG1B`
- **Response `200 OK`**:

```json
{
  "game": {
    "minigameId": "MG1B",
    "startedAt": "2026-10-10T12:00:00.000Z",
    "completedAt": null,
    "timerSeconds": 300,
    "hintsUsed": 0,
    "retries": 1,
    "livesLeft": 2,
    "completed": false,
    "won": false,
    "score": 0
  },
  "rules": {
    "baseScore": 100,
    "timerSeconds": 300,
    "maxLives": 3,
    "maxHints": 0,
    "allowSkip": false,
    "trackResets": false
  }
}
```

#### 2. Start Session: `POST /api/minigames/start`

Idempotent endpoint. If the user already has a game record for this ID, returns the active record. Otherwise pushes a new game object to `user.minigames[]`.

- **Request Body**:

```json
{
  "minigameId": "MG1B"
}
```

- **Response `200 OK`**:

```json
{
  "message": "Minigame session active",
  "game": { ... },
  "rules": { ... }
}
```

#### Begin Playing: `POST /api/minigames/begin`

Optional, for games with an instructions screen. `MinigameLoader` calls `start`
before the game mounts, so `startedAt` would otherwise include the time spent
reading instructions. Call `begin` when the player presses Start: the first call
moves `startedAt` to now and records `begunAt`; later calls change nothing and
return the session as-is. Elapsed-time scoring is still measured from `startedAt`.

- **Request Body**: `{ "minigameId": "MG2" }`
- **Response `200 OK`**: `{ "message": "Minigame begun" | "Minigame already begun", "game": { ... }, "rules": { ... } }`
- **`400`** if no session exists yet (call `start` first).

#### 3. Record Retry or Reset: `POST /api/minigames/retry-reset`

Called whenever the player makes a wrong choice, resets the board, or loses a life.

- **Request Body**:

```json
{
  "minigameId": "MG1B",
  "deductLife": true
}
```

- **Response `200 OK`**:

```json
{
  "message": "Retry/reset recorded",
  "retries": 2,
  "livesLeft": 1
}
```

#### 4. Unlock Hint: `POST /api/minigames/hint`

Validates against `rules.maxHints` and increments `hintsUsed`.

- **Request Body**:

```json
{
  "minigameId": "MG1A"
}
```

- **Response `200 OK`**:

```json
{
  "message": "Hint unlocked successfully",
  "hintsUsed": 1,
  "maxHints": 3
}
```

#### 5. Skip Challenge: `POST /api/minigames/skip`

Only allowed if `rules.allowSkip: true`. Marks puzzle completed with -5 points.

- **Request Body**:

```json
{
  "minigameId": "MG2"
}
```

- **Response `200 OK`**:

```json
{
  "message": "Minigame skipped with -5 penalty",
  "score": -5,
  "totalPoints": 95,
  "game": { ... }
}
```

#### 6. Complete Session: `POST /api/minigames/complete`

Calculates final score, writes completion timestamps, and increases `user.points`.

- **Request Body**:

```json
{
  "minigameId": "MG1B",
  "won": true,
  "retries": 1,
  "hintsUsed": 0,
  "timeTakenSeconds": 85
}
```

- **Response `200 OK`**:

```json
{
  "message": "Minigame completed successfully!",
  "score": 93,
  "totalPoints": 193,
  "game": { ... }
}
```

---

## 5. Frontend Implementation Pattern

When building or updating a minigame component in `client/src/minigames/`, follow this step-by-step architecture.

```
       [ Component Mount ]
                │
                ▼
   GET /api/minigames/status/:id
                │
      ┌─────────┴─────────┐
      ▼                   ▼
 [Completed?]        [In Progress?]
   Yes: Show End       Yes: Sync timer with startedAt
   No: Wait Start           Restore sessionStorage state
                │
                ▼
      [ User Clicks Start ]
                │
                ▼
      POST /api/minigames/start
                │
      ┌─────────┴───────────────────────┐
      ▼                                 ▼
[Player Error / Reset]            [Hint Requested]
      │                                 │
      ▼                                 ▼
POST /retry-reset (deductLife)    POST /hint
      │                                 │
      └─────────┬───────────────────────┘
                │
       ┌────────┴────────┐
       ▼                 ▼
 [Puzzle Solved]   [Timer 0 / Lives 0]
       │                 │
       ▼                 ▼
 POST /complete    POST /complete
  (won: true)       (won: false)
       │                 │
       └────────┬────────┘
                │
                ▼
     useMinigameOutcome (3.5s delay)
                │
                ▼
       Story Branch Advances
```

---

### Step 1: Standard Imports

```javascript
import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
```

### Step 2: Component Props

Minigames can be rendered through `MinigameLoader.jsx`, `GameSlide.jsx`, or standalone test routes. Accept these props:

```javascript
export default function MyMinigame({
  onComplete,
  session,
  onSessionUpdate,
  globalTimer = null,
}) {
  const minigameId = session?.minigameId || "MG1B";
  // ...
}
```

### Step 3: Anti-Wipe Session Storage Helpers

Use `sessionStorage` so in-progress interaction (answers, tile placements, active stage) survives page reload without allowing cheating on the timer or retries:

```javascript
const STORAGE_KEY = "m1b_archive_session";

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in private browsing or quota limits
  }
}

function clearLocalSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return null;
}
```

> [!IMPORTANT]
> Always add a comment inside empty catch blocks (`// Ignore storage errors`). ESLint enforces `no-empty` and will fail the build otherwise.

---

### Step 4: StrictMode-Safe Mount Synchronization

React 18 StrictMode invokes mount effects twice in development. Use a `sessionInitRef` guard to avoid duplicate network calls:

```javascript
const [started, setStarted] = useState(false);
const [timerDurationSeconds, setTimerDurationSeconds] = useState(300);
const [seconds, setSeconds] = useState(300);
const [lives, setLives] = useState(3);
const [retries, setRetries] = useState(0);
const [complete, setComplete] = useState(false);
const [gameOver, setGameOver] = useState(false);

const sessionInitRef = useRef(false);
const handleLoseRef = useRef(false);

useEffect(() => {
  if (sessionInitRef.current) return;
  sessionInitRef.current = true;

  async function syncSession() {
    try {
      const { data } = await api.get(`/minigames/status/${minigameId}`);
      if (data?.game) {
        const game = data.game;
        const rules = data.rules;
        const duration = game.timerSeconds || rules?.timerSeconds || 300;
        setTimerDurationSeconds(duration);
        if (game.retries !== undefined) setRetries(game.retries);
        if (game.livesLeft !== undefined) setLives(game.livesLeft);

        // Session was previously completed
        if (game.completed) {
          clearLocalSession();
          setStarted(true);
          if (game.won) {
            setComplete(true);
          } else {
            handleLoseRef.current = true;
            setGameOver(true);
          }
          return;
        }

        // Session is in progress
        if (game.startedAt) {
          const elapsed = Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(game.startedAt).getTime()) / 1000,
            ),
          );
          const remaining = Math.max(0, duration - elapsed);
          setSeconds(remaining);

          if (remaining <= 0) {
            clearLocalSession();
            setStarted(true);
            setGameOver(true);
          } else {
            // Restore local puzzle state only if user previously clicked start
            const saved = loadLocalSession();
            if (saved) {
              if (typeof saved.stage === "number") setStage(saved.stage);
              if (typeof saved.lives === "number") setLives(saved.lives);
              setStarted(true);
            }
          }
        }
      }
    } catch (err) {
      console.warn("Could not sync minigame status from server:", err);
    }
  }

  syncSession();
}, [minigameId]);
```

---

### Step 5: Starting the Game

Triggered when player clicks "Start Game" on the briefing/instructions screen:

```javascript
const handleStart = async () => {
  let duration = timerDurationSeconds;
  try {
    const { data } = await api.post("/minigames/start", { minigameId });
    if (data?.game) {
      if (data.game.retries !== undefined) setRetries(data.game.retries);
      if (data.game.livesLeft !== undefined) setLives(data.game.livesLeft);
      if (data.game.timerSeconds) {
        duration = data.game.timerSeconds;
        setTimerDurationSeconds(duration);
      }
      onSessionUpdate?.(data.game);
    }
  } catch (err) {
    console.warn("Could not start minigame on server:", err);
  }

  setSeconds(duration);
  setStarted(true);
  saveLocalSession({ stage: 0, lives });
};
```

---

### Step 6: Recording Retries, Resets, or Lost Lives

Invoke whenever a player commits an error or resets a puzzle:

```javascript
const handleWrongAttempt = async () => {
  const nextLives = Math.max(0, lives - 1);
  const nextRetries = retries + 1;
  setLives(nextLives);
  setRetries(nextRetries);
  saveLocalSession({ stage, lives: nextLives });

  try {
    const { data } = await api.post("/minigames/retry-reset", {
      minigameId,
      deductLife: true, // true if puzzle tracks lives; false if simple reset
    });
    if (data?.retries !== undefined) setRetries(data.retries);
    if (data?.livesLeft !== undefined) {
      setLives(data.livesLeft);
      saveLocalSession({ stage, lives: data.livesLeft });
    }
    onSessionUpdate?.({
      retries: data?.retries ?? nextRetries,
      livesLeft: data?.livesLeft ?? nextLives,
    });
  } catch (err) {
    console.warn("Could not record retry on server:", err);
  }
};
```

---

### Step 7: Puzzle Victory (`POST /complete`, `won: true`)

When all conditions are met:

1. Clear local `sessionStorage`.
2. **Await** `api.post('/minigames/complete', { minigameId, won: true })`.
3. Set `complete = true`.
4. Trigger `onSolved?.({ ... })` if provided.

```javascript
const handleWin = async () => {
  clearLocalSession();
  try {
    await api.post("/minigames/complete", {
      minigameId,
      won: true,
    });
  } catch (err) {
    console.warn("Could not record win on server:", err);
  }
  setComplete(true);
  onSolved?.({ stages: 3 });
};
```

---

### Step 8: Loss / Game Over (`POST /complete`, `won: false`)

When lives reach 0 or time runs out, record loss immediately on the server:

```javascript
const timeUp = started && seconds === 0;
const isLoss = started && !complete && (lives === 0 || timeUp || gameOver);

useEffect(() => {
  if (!isLoss || handleLoseRef.current) return;
  handleLoseRef.current = true;
  clearLocalSession();
  api
    .post("/minigames/complete", {
      minigameId,
      won: false,
    })
    .catch((err) => {
      console.warn("Could not record loss on server:", err);
    });
}, [isLoss, minigameId]);
```

---

### Step 9: Story Outcome Handoff (`useMinigameOutcome`)

Connect the outcome state to the story engine:

```javascript
useMinigameOutcome(complete ? true : isLoss ? false : null, onComplete);
```

- While game is active, passes `null` (no transition).
- When `complete` is true, displays the victory screen for 3.5 seconds, then calls `onComplete({ success: true, ... })`.
- When `isLoss` is true, displays the game over / time's up screen for 3.5 seconds, then calls `onComplete({ success: false, ... })`.

---

## 6. Full Reusable Component Template

Copy and adapt this template when creating any new minigame:

```javascript
import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

const DEFAULT_DURATION = 300;
const STORAGE_KEY = "mg_example_session";

function saveLocalSession(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

function clearLocalSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return null;
}

export default function ExampleMinigame({
  onComplete,
  session,
  onSessionUpdate,
  globalTimer = null,
}) {
  const minigameId = session?.minigameId || "MG_EXAMPLE";
  const [started, setStarted] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(DEFAULT_DURATION);
  const [seconds, setSeconds] = useState(DEFAULT_DURATION);
  const [lives, setLives] = useState(3);
  const [retries, setRetries] = useState(0);
  const [complete, setComplete] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const sessionInitRef = useRef(false);
  const handleLoseRef = useRef(false);

  const timeUp = started && seconds === 0;
  const isLoss = started && !complete && (lives === 0 || timeUp || gameOver);

  useMinigameOutcome(complete ? true : isLoss ? false : null, onComplete);

  // 1. Sync session on mount
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function sync() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const duration =
            game.timerSeconds || data.rules?.timerSeconds || DEFAULT_DURATION;
          setTimerSeconds(duration);
          if (game.retries !== undefined) setRetries(game.retries);
          if (game.livesLeft !== undefined) setLives(game.livesLeft);

          if (game.completed) {
            clearLocalSession();
            setStarted(true);
            if (game.won) setComplete(true);
            else {
              handleLoseRef.current = true;
              setGameOver(true);
            }
            return;
          }

          if (game.startedAt) {
            const elapsed = Math.max(
              0,
              Math.floor(
                (Date.now() - new Date(game.startedAt).getTime()) / 1000,
              ),
            );
            const rem = Math.max(0, duration - elapsed);
            setSeconds(rem);

            if (rem <= 0) {
              clearLocalSession();
              setStarted(true);
              setGameOver(true);
            } else {
              const saved = loadLocalSession();
              if (saved) {
                // Restore in-progress fields here
                setStarted(true);
              }
            }
          }
        }
      } catch (err) {
        console.warn("Status sync failed:", err);
      }
    }

    sync();
  }, [minigameId]);

  // 2. Countdown timer
  useEffect(() => {
    if (!started || complete || isLoss) return undefined;
    const interval = window.setInterval(() => {
      setSeconds((rem) => {
        if (rem <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return rem - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, complete, isLoss]);

  // 3. Loss handler
  useEffect(() => {
    if (!isLoss || handleLoseRef.current) return;
    handleLoseRef.current = true;
    clearLocalSession();
    api.post("/minigames/complete", { minigameId, won: false }).catch((err) => {
      console.warn("Loss record failed:", err);
    });
  }, [isLoss, minigameId]);

  // 4. Start handler
  const handleStart = async () => {
    let duration = timerSeconds;
    try {
      const { data } = await api.post("/minigames/start", { minigameId });
      if (data?.game) {
        if (data.game.timerSeconds) duration = data.game.timerSeconds;
        if (data.game.retries !== undefined) setRetries(data.game.retries);
        if (data.game.livesLeft !== undefined) setLives(data.game.livesLeft);
        onSessionUpdate?.(data.game);
      }
    } catch (err) {
      console.warn("Start failed:", err);
    }
    setSeconds(duration);
    setStarted(true);
    saveLocalSession({ started: true });
  };

  // 5. Wrong move / reset handler
  const handleMistake = async () => {
    const nextLives = Math.max(0, lives - 1);
    const nextRetries = retries + 1;
    setLives(nextLives);
    setRetries(nextRetries);
    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: true,
      });
      if (data?.retries !== undefined) setRetries(data.retries);
      if (data?.livesLeft !== undefined) setLives(data.livesLeft);
      onSessionUpdate?.({ retries: data?.retries, livesLeft: data?.livesLeft });
    } catch (err) {
      console.warn("Retry record failed:", err);
    }
  };

  // 6. Win handler
  const handleWin = async () => {
    clearLocalSession();
    try {
      await api.post("/minigames/complete", { minigameId, won: true });
    } catch (err) {
      console.warn("Win record failed:", err);
    }
    setComplete(true);
  };

  return (
    <div className="relative min-h-screen bg-black text-[#e8dfc8] p-6">
      {/* Render Briefing or Game Canvas based on started */}
    </div>
  );
}
```

---

## 7. Common Pitfalls Checklist

| Pitfall                             | Cause                                                                                                        | Solution                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | --- | -------------------- |
| **Duplicate `/start` calls in Dev** | React 18 StrictMode runs `useEffect` twice on mount.                                                         | Guard the mount effect with `const sessionInitRef = useRef(false)`.                                             |
| **`403 Forbidden` on `/complete`**  | Story advanced before `/complete` finished; user is no longer at the minigame node in `user.currentStoryId`. | `await api.post('/minigames/complete', ...)` **before** triggering story outcome or setting `complete = true`.  |
| **ESLint `no-empty` Build Failure** | Empty `catch {}` blocks in storage helpers.                                                                  | Always include a comment inside the catch block: `// Ignore storage errors`.                                    |
| **Hardcoded Timer Mismatches**      | Setting client countdown to `900` when backend rule is `300`.                                                | Read countdown dynamically from `game.timerSeconds                                                              |     | rules.timerSeconds`. |
| **Timer Reset on Reload**           | Client resets `seconds` to full duration on refresh.                                                         | Calculate remaining time using `Date.now() - new Date(game.startedAt).getTime()`.                               |
| **Loss Not Saved on Timeout**       | Player lets the timer expire and exits or reloads.                                                           | Use a dedicated `useEffect` listening to `isLoss` that calls `api.post('/minigames/complete', { won: false })`. |
