# Phase 2 Minigames Load Test — Runbook

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-13
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: Registers N (default 250) teams, seeds each directly to
> Phase 2's start node in MongoDB, then plays every team through the
> Phase 2 story (`server/story/storyphase2.json`) and its minigames
> (`2_MG8`, `2_MG9A`-`2_MG9F`, `2_MG10`, `2_MG11`, `2_MG12`, `2_MG13`)
> simultaneously, with randomized win/lose outcomes and branch choices.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase2/minigames-load-test.js`](../../sim/phase2/minigames-load-test.js)
> - Cleanup script: [`server/sim/phase2/cleanup-minigame-test-data.js`](../../sim/phase2/cleanup-minigame-test-data.js)
> - Shared helpers: [`server/sim/utils/randomTeam.js`](../../sim/utils/randomTeam.js), [`server/sim/utils/stats.js`](../../sim/utils/stats.js), [`server/sim/utils/targetConfig.js`](../../sim/utils/targetConfig.js), [`server/sim/utils/apiClient.js`](../../sim/utils/apiClient.js), [`server/sim/utils/storyHelpers.js`](../../sim/utils/storyHelpers.js)
> - Routes: `server/routes/storyRoutes.js`, `server/routes/minigameRoutes.js`
> - Controllers: `server/controllers/storyController.js`, `server/controllers/minigameController.js`
> - Services: `server/services/storyContent.js`, `server/services/phaseAccess.js`
> - Story data: `server/story/storyphase2.json`
> - Related docs: [`server/docs/sim/README.md`](./README.md), [`server/docs/sim/phase1-minigames-load-test.md`](./phase1-minigames-load-test.md)
>
> **Change log:**
> - 2026-10-13 Prasang Motwani — initial script and doc.
> - 2026-10-13 Prasang Motwani — merged in `staging`, which added a real
>   phase-gating system (`GameControl`, `phaseAccess.N` flags,
>   `assertPhaseAccess()`) and, with it, the actual top-30-by-points
>   Phase 3 admission logic. Every story/minigame call is now gated behind
>   `assertPhaseAccess()`, so the seeding step now also sets
>   `phaseAccess.2=true` per test team (scoped, safe in production); added
>   `--open-phase-globally=true` as an explicit opt-in for local testing
>   when no admin has opened Phase 2 in the dev DB yet (global, so never
>   use it against production). Also switched the "reached an end" check
>   to the server's own `isPhaseEnding()` (from `services/storyContent.js`)
>   instead of a client-side heuristic — the old heuristic missed that
>   Phase 2's real end node (`"2_519a"`) still has a non-empty `nextID`
>   (it bridges to Phase 3), which would have made the script try to
>   advance past it and hit a Phase-3 access error it has no business
>   needing.

---

## 1. Overview

Phase 2 is a 6-minigame sequence (MG8-MG13) with a meaningfully more
complex branch structure than Phase 1:

- **MG9 is a 6-way family, not a single ID.** Node `2_1004c` forks every
  team into playing either `{2_MG9A, 2_MG9B, 2_MG9C}` or
  `{2_MG9D, 2_MG9E, 2_MG9F}` — one whole family, never both, never a mix.
- **MG10/MG11/MG12 sit behind a "pillar" system.** After the MG9 fork
  reconverges, node `2_1013j` lets a team tackle the materials /
  knowledge / power pillars in any order; each pillar's sub-quest contains
  exactly one of MG10/MG11/MG12. The server dynamically filters the
  choices offered at `2_2011a` / `2_3G` / `2_3G_2` / `2_4m` based on
  `user.inventory.pillars` (removing already-completed options), so every
  team ends up playing all three, just in a randomized order.
- **MG13 is optional.** A story choice at node `2_513` lets a team bypass
  it entirely (`2_514a` → skip) or attempt it (`2_514b` → `2_MG13`).
- **Phase 2 doesn't always end inside Phase 2.** One of 4 endings
  (`2_519a`) bridges into Phase 3's `"3_1"` node; the other 3 terminate
  with an empty `nextID`. This script stops at either point — it does not
  continue into Phase 3 content.

Like the Phase 1 script, none of this is hardcoded — the traversal only
knows "a node whose ID matches the server's minigame pattern is a
minigame" (via the shared `isMinigameId()` helper, which also covers
Phase 1's bare `MG1A`-style IDs and Phase 3's expected `3_MG14`-style
ones) and "when a node offers more than one `nextID`, pick randomly."
Verified directly: in a 50-team local smoke test, teams following the
`2_MG9A/B/C` path summed to exactly the complement of teams following
`2_MG9D/E/F` (18 + 32 = 50), and `2_MG8`/`2_MG10`/`2_MG11`/`2_MG12` were
each played by all 50 teams while `2_MG13` was played by only the ~half
who happened to choose to attempt it.

## 2. The Phase 2 entry problem — and how this script solves it

A freshly registered team's `currentStoryId` defaults to `"01a"` —
**Phase 1's start**, not Phase 2's. Reaching Phase 2 for real requires
actually finishing all of Phase 1. Replaying that for every simulated team
just to reach Phase 2 was considered and rejected: at the cross-region DB
latency Phase 1 testing already surfaced, a *single* Phase 1 playthrough at
250 concurrent teams took ~880 seconds — within 2% of the 15-minute JWT
token window — before even starting Phase 2. Chaining Phase 2 on top would
almost certainly fail on token expiry before the thing actually being
tested (Phase 2) ran at all.

Instead, this script registers teams normally via the API, then **writes
`currentStoryId = "2_1001"` (Phase 2's start node) directly to MongoDB**
for each one — the same direct-DB-access pattern the cleanup scripts
already use. This isolates the test to Phase 2 specifically, the same way
Phase 1's own script doesn't need to simulate signup-form UX to test
registration.

**Consequence: this script needs DB write access**, not just HTTP access
to the server. `MONGO_URI` comes from `server/.env`, same as the app and
the cleanup scripts:
- Run locally against a local MongoDB → works as-is.
- Run against production → must run **on the deployment host itself**
  (SSH in), where `server/.env` has the real `MONGO_URI`. Running it from
  a machine whose `.env` points elsewhere will fail the seeding step with
  a clear error, not silently test the wrong database.

## 3. Running it

Start the server, then from the repo root (or the deployment host, for a
production run):

```
node server/sim/phase2/minigames-load-test.js
```

Options (flags or env vars, flags win):

| Flag | Env var | Default | Meaning |
|---|---|---|---|
| `--users=<n>` | `LOAD_TEST_USERS` | `250` | Number of simultaneous teams |
| `--base-url=<url>` | `LOAD_TEST_BASE_URL` | `http://localhost:${PORT\|\|8000}` | Server base URL, must include a scheme |
| `--win-rate=<0..1>` | — | `0.5` | Probability a team wins any given minigame (rolled independently per minigame per team) |
| `--timeout-ms=<n>` | `LOAD_TEST_TIMEOUT_MS` | `30000` | Per-HTTP-call client timeout |
| `--max-steps=<n>` | — | `300` | Safety cap on story-node hops per team |
| `--open-phase-globally=true` | — | off | Forces `GameControl.phases.2.open=true`. **Global** — affects every team, not just test ones. Only use locally; never against production, where Phase 2 is presumably already open for real teams. |
| `--netdata-url=<url>` | `NETDATA_URL` | target host, port `19999` | See [netdata-monitoring.md](./netdata-monitoring.md) |
| `--insecure-tls=<true\|false>` | — | auto (on for bare-IP targets) | Disable/force TLS certificate hostname validation |
| `--out=<path>` | — | `sim/phase2/results/minigames-load-test.json` | Where to append the run's JSON report |

Example:

```
node server/sim/phase2/minigames-load-test.js --users=250 --base-url=https://13.55.30.233
```

### Cleanup

Every simulated team has `teamId` of the form `P2MGTEST-<runId>-<index>`
(distinct from every other sim script's prefix, so test data never
collides):

```
node server/sim/phase2/cleanup-minigame-test-data.js
```

## 4. What gets reported

Same shape as `phase1/minigames-load-test.js`'s report, plus two extra
setup-timing fields (`regDurationMs`, `seedDurationMs`) since this script
has a DB-seeding step Phase 1's doesn't:

- **Summary** — teams registered+seeded vs completed vs failed, total
  burst wall-clock time.
- **Failure reasons**, grouped with counts. A team whose `currentStoryId`
  wasn't actually `"2_"`-prefixed when the burst started fails
  immediately with an explicit message naming the seeding step as the
  likely cause — check that first if you see this.
- **Per-minigame results** for all 11 Phase 2 minigame IDs — a minigame
  showing 0 played at low `--users` just means nobody happened to roll
  that branch (expected for `2_MG13` especially, since it's optional).
- **Success criteria**: a team counts as successful only if it reached an
  end (left the `2_` namespace or hit a dead-end node) **and** played all
  of `2_MG8`/`2_MG10`/`2_MG11`/`2_MG12` plus exactly 3 of the 6 `2_MG9`
  variants. Reaching an end without the full mandatory set is reported as
  a failure (`"reached an end but mandatory minigames incomplete..."`) —
  that's a traversal-bug signal, not noise.
- **Latency** — time for a team's entire Phase 2 minigame playthrough
  (not per-request), same percentile breakdown as Phase 1's script.

All runs accumulate in `sim/phase2/results/minigames-load-test.json` —
never overwritten, each run appended.

## 5. Notes / Gotchas

- `2_MG13` being "not reached by any team" at a small `--users` count is
  expected, not a bug — about half of all teams choose to skip it at
  node `2_513`. Only worth investigating at a reasonably large `--users`.
- This script will never show a team reaching Phase 3 content — the one
  ending that bridges there (`"3_1"`) is treated as a successful stop
  point, same as the Phase-2-only endings. A future Phase 3 script should
  seed `currentStoryId` directly, same pattern as this one does for
  Phase 2, rather than chaining off this script's endings.
- Shares the same keep-alive / TLS / redirect-handling HTTP client as the
  Phase 1 minigames script — see that doc's notes section for why those
  matter.
- Results write to `sim/phase2/results/`, which is gitignored.
