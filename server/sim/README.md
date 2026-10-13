# Simulation / Stress-Test Scripts

Stand-alone Node.js scripts that stress-test the running server. These are
**not** part of the app or the test suite — they're load-testing tools you run
manually against a live (usually local) instance while it's up.

> Full docs for each script → [`server/docs/sim/`](../docs/sim/README.md).

## Layout

Scripts are organized by game phase, matching the event structure:

| Phase | Behaviour | Folder |
|---|---|---|
| Phase 1 | No elimination, everybody proceeds | [`phase1/`](./phase1/) |
| Phase 2 | Elimination — only 15% advance | [`phase2/`](./phase2/) |
| Phase 3 | Finale | not tested — scope dropped, see below |

`utils/` holds helpers shared across scripts: `randomTeam.js` (test-data
generation, prefix-scoped per script), `stats.js` (latency percentiles),
`targetConfig.js` (`--base-url`/TLS/Netdata resolution — handles bare-IP
TLS bypass and redirect-related gotchas once, for every script), and
`apiClient.js` (a thin axios wrapper for scripts that make many sequential
authenticated calls per simulated team).

## Phase 1 scripts

| Script | What it tests |
|---|---|
| `phase1/register-load-test.js` | N teams registering simultaneously |
| `phase1/minigames-load-test.js` | N teams registering, then playing through the full Phase 1 story + minigames 1-7 simultaneously, with randomized win/lose and branch choices |

Each has a matching `cleanup-*.js` script and its own doc under
[`server/docs/sim/`](../docs/sim/README.md).

## Phase 2 scripts

| Script | What it tests |
|---|---|
| `phase2/login-load-test.js` | N teams registering (setup), then logging in simultaneously — Phase 2 has no registration step of its own, so login is its equivalent "everyone hits auth at once" moment |
| `phase2/minigames-load-test.js` | N teams registering, seeded to Phase 2's start directly in MongoDB (setup), then playing through minigames 8-13 simultaneously, with randomized win/lose and branch choices |

`phase2/minigames-load-test.js` needs DB write access (`MONGO_URI`), not
just HTTP access to the server — see its doc for why.

Phase 2's minigames script also sets `phaseAccess.2=true` per test team
during seeding, since the server now gates every story/minigame call
behind `assertPhaseAccess()` (requires both admin "selection" and the
phase being globally open). It relies on Phase 2 already being open in
production rather than touching global state; pass
`--open-phase-globally=true` for local testing if it isn't yet.

Phase 3 scripts are **not currently maintained** — an earlier
`entry-load-test.js` was built, then dropped; Phase 3 testing is out of
scope for now.

## Running a script

1. Start the server normally (`npm run dev` from `server/`).
2. From the repo root or `server/`, run the script with Node directly, e.g.:
   ```
   node server/sim/phase1/register-load-test.js --users=500 --base-url=http://localhost:8000
   node server/sim/phase1/minigames-load-test.js --users=500 --base-url=http://localhost:8000
   node server/sim/phase2/login-load-test.js --users=500 --base-url=http://localhost:8000
   ```
3. Scripts that hit the DB directly (cleanup scripts) read `MONGO_URI` from
   `server/.env`, same as the app.

## Test data convention

Every record a sim script creates is tagged with a unique, recognizable
prefix (e.g. `teamId: "LOADTEST-<runId>-<index>"`) so it can never collide
with real registrations and can always be found and deleted afterward. Each
load-test script that writes data ships with a matching `cleanup-*.js`
script — run it once you're done inspecting results.

## Output

Scripts print a console summary and also write a full JSON report to a
`results/` folder next to the script (gitignored — these are local run
artifacts, not something to commit).

## Watching live server metrics (Netdata)

If Netdata is installed on the target host, scripts print its dashboard URL
at the start of the run (default: target host, port `19999`; override with
`--netdata-url`) so you can watch CPU/RAM/network live while requests fire.
Setup instructions → [`server/docs/sim/netdata-monitoring.md`](../docs/sim/netdata-monitoring.md).
