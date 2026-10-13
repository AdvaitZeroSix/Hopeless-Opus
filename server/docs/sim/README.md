# Simulation / Stress-Test Scripts

One doc per sim script — what it does, how to run it, and what the results
mean. The scripts themselves live in [`server/sim/`](../../sim/README.md).

## Phase 1

| Doc | Script |
|---|---|
| [register-load-test.md](./phase1-register-load-test.md) | `sim/phase1/register-load-test.js` |

Phase 1 has no elimination — every registered team proceeds to Phase 2 — so
its stress-testing concern is purely **can the server absorb registration
load**, not game-logic correctness under contention.

## Cross-cutting

| Doc | Covers |
|---|---|
| [netdata-monitoring.md](./netdata-monitoring.md) | Watching live server metrics (CPU/RAM/network) on the deployment host while any sim script runs |
