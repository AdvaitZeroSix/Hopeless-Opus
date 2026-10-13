# Simulation / Stress-Test Scripts

One doc per sim script — what it does, how to run it, and what the results
mean. The scripts themselves live in [`server/sim/`](../../sim/README.md).

## Phase 1

| Doc | Script |
|---|---|
| [register-load-test.md](./phase1-register-load-test.md) | `sim/phase1/register-load-test.js` |
| [minigames-load-test.md](./phase1-minigames-load-test.md) | `sim/phase1/minigames-load-test.js` |

Phase 1 has no elimination — every registered team proceeds to Phase 2 — so
its stress-testing concern is purely **can the server absorb registration
load and a full concurrent playthrough of minigames 1-7**, not game-logic
correctness under contention (that's covered by the scripts verifying every
team's branching matched the actual win/lose rules).

## Phase 2

| Doc | Script |
|---|---|
| [login-load-test.md](./phase2-login-load-test.md) | `sim/phase2/login-load-test.js` |
| [minigames-load-test.md](./phase2-minigames-load-test.md) | `sim/phase2/minigames-load-test.js` |

Phase 2 has elimination — only 15% of Phase 1 teams advance — and no
registration step of its own, so its load-test concern mirrors Phase 1's
but for **login** instead of registration: can the server absorb every
surviving team logging back in at once when Phase 2 opens. The minigames
script covers MG8-MG13 the same way Phase 1's covers MG1-MG7, with one
extra wrinkle: since a fresh team starts at Phase 1, not Phase 2, it seeds
`currentStoryId` directly in MongoDB to isolate the test to Phase 2 —
see that doc for why.

## Phase 3

| Doc | Script |
|---|---|
| [entry-load-test.md](./phase3-entry-load-test.md) | `sim/phase3/entry-load-test.js` |

Phase 3 is the finale, with no registration or login step of its own —
teams carry over from Phase 2 already authenticated. Its load-test concern
is every surviving team's client requesting the Phase 3 opening node
simultaneously the instant it unlocks. Like Phase 2's minigames script, it
seeds `currentStoryId` directly in MongoDB to isolate the test from Phase
1/2's own latency rather than chaining behind them.

## Cross-cutting

| Doc | Covers |
|---|---|
| [netdata-monitoring.md](./netdata-monitoring.md) | Watching live server metrics (CPU/RAM/network) on the deployment host while any sim script runs |
