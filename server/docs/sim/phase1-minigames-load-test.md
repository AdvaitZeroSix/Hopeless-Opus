# Phase 1 Minigames Load Test — Runbook

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-12
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: Registers N (default 500) teams and plays each one through
> the full Phase 1 story (`server/story/storyreal.json`) and its minigames
> (MG1A, MG1B, MG1Bd, MG2, MG3, MG4A, MG4B, MG4C, MG5, MG6, MG7)
> simultaneously, with randomized win/lose outcomes and branch choices so
> different teams take different paths — the way 500 real concurrent
> players would.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase1/minigames-load-test.js`](../../sim/phase1/minigames-load-test.js)
> - Cleanup script: [`server/sim/phase1/cleanup-minigame-test-data.js`](../../sim/phase1/cleanup-minigame-test-data.js)
> - Shared helpers: [`server/sim/utils/randomTeam.js`](../../sim/utils/randomTeam.js), [`server/sim/utils/stats.js`](../../sim/utils/stats.js), [`server/sim/utils/targetConfig.js`](../../sim/utils/targetConfig.js), [`server/sim/utils/apiClient.js`](../../sim/utils/apiClient.js)
> - Routes: `server/routes/storyRoutes.js`, `server/routes/minigameRoutes.js`
> - Controllers: `server/controllers/storyController.js`, `server/controllers/minigameController.js`
> - Story data: `server/story/storyreal.json`
> - Related docs: [`server/docs/sim/README.md`](./README.md), [`server/docs/sim/phase1-register-load-test.md`](./phase1-register-load-test.md)
>
> **Change log:**
> - 2026-10-12 Prasang Motwani — initial script and doc.

---

## 1. Overview

Phase 1 of Hopeless Opus 2026 is a story-driven sequence of 7 minigames
(MG1 through MG7). Several of those "minigames" are actually small families
of story IDs — MG1 can be `MG1A`, `MG1B`, or `MG1Bd` depending on an earlier
choice and a win/lose outcome, and MG4 can be `MG4A` or `MG4B`+`MG4C` —
so a full exercise of Phase 1 needs many teams taking *different* paths at
once, not just one linear playthrough repeated 500 times.

This script does **not** hardcode the story graph. It drives the real API
exactly like a real client would:
1. Fetch the team's current story node (`GET /api/story/current/me`).
2. If it's a regular node, pick a (random) `choiceIndex` among its
   `nextID` options and advance (`POST /api/story/current/choice`).
3. If the server reports the next node is a minigame, play it —
   `POST /api/minigames/start` → `POST /api/minigames/complete` (with a
   randomized win/lose outcome) → `POST /api/story/level-end` (which is
   what actually moves `currentStoryId` off the minigame node, onto
   whichever branch the win/lose outcome leads to).
4. Repeat until `MG7` has been completed and level-ended.

Because win/lose is randomized per minigame per team, and the one real
story branch point (node `0802`: "take the key" vs "back corridor", which
sends a team toward either the `MG1A` family or `MG1Bd`, never both) is
also randomized, different simulated teams naturally exercise different
combinations — verified in testing: e.g. teams who lose `MG1A` are
correctly routed into `MG1B` by the server, and the number of teams
reaching `MG1B` always matches the number who lost `MG1A`, with zero
special-casing in the script itself.

## 2. Running it

Start the server, then from the repo root:

```
node server/sim/phase1/minigames-load-test.js
```

Options (flags or env vars, flags win):

| Flag | Env var | Default | Meaning |
|---|---|---|---|
| `--users=<n>` | `LOAD_TEST_USERS` | `500` | Number of simultaneous teams |
| `--base-url=<url>` | `LOAD_TEST_BASE_URL` | `http://localhost:${PORT\|\|8000}` | Server base URL, must include a scheme |
| `--win-rate=<0..1>` | — | `0.5` | Probability a team wins any given minigame (rolled independently per minigame per team) |
| `--timeout-ms=<n>` | `LOAD_TEST_TIMEOUT_MS` | `30000` | Per-HTTP-call client timeout |
| `--max-steps=<n>` | — | `300` | Safety cap on story-node hops per team, guards against a traversal bug becoming an infinite loop (Phase 1 has 223 story nodes total) |
| `--netdata-url=<url>` | `NETDATA_URL` | target host, port `19999` | See [netdata-monitoring.md](./netdata-monitoring.md) |
| `--insecure-tls=<true\|false>` | — | auto (on for bare-IP targets) | Disable/force TLS certificate hostname validation |
| `--out=<path>` | — | `sim/phase1/results/minigames-load-test.json` | Where to append the run's JSON report |

Example:

```
node server/sim/phase1/minigames-load-test.js --users=500 --base-url=https://13.55.30.233 --win-rate=0.6
```

### Cleanup

Every simulated team has `teamId` of the form `MGTEST-<runId>-<index>`
(distinct from `register-load-test.js`'s `LOADTEST-` prefix, so the two
scripts' test data never collide and can be cleaned independently):

```
node server/sim/phase1/cleanup-minigame-test-data.js
```

Connects to `MONGO_URI` from `server/.env` and deletes every user whose
`teamId` starts with `MGTEST-`. Not scoped to a single run.

## 3. What gets reported

Console output + a saved JSON report contain:

- **Summary** — how many of the N teams completed the full MG1→MG7
  sequence vs failed partway through, and total wall-clock time for the
  batch.
- **Failure reasons** — grouped by the exact point of failure (e.g.
  `"minigame start failed (MG3): Forbidden: ..."`, `"did not reach MG7
  within 300 steps"`), with counts.
- **Per-minigame results** — for each of the 11 story IDs, how many teams
  reached it, win rate, and average score. A minigame showing "not reached
  by any team" at a low `--users` count usually just means nobody rolled
  that branch (e.g. `MG1B` needs both the `MG1A` branch *and* a loss) —
  only worth treating as a bug at reasonably large `--users`.
- **Latency** — time for a team to complete its *entire* MG1→MG7
  playthrough (not per-request), min/avg/p50/p95/p99/max, both overall and
  for successful teams only.
- **Per-request detail for failed teams only** — the full list of API
  calls that team made, with status/latency/message, under `results[].steps`
  (omitted for successful teams to keep the report file size reasonable —
  500 teams × ~100+ story-node hops each adds up fast).

All runs accumulate as separate objects in a single file,
`sim/phase1/results/minigames-load-test.json` — never overwritten, each
run appended.

## 4. Notes / Gotchas

- This is a much heavier test than `register-load-test.js`: Phase 1 has
  223 story nodes, and a full MG1→MG7 playthrough advances through a large
  fraction of them one HTTP call at a time (`GET`/`POST /api/story/...`
  per node, plus 3 calls per minigame). Expect the per-team completion
  time and total request volume to be far higher than pure registration —
  that's intentional, it's testing the same thing a real client does
  (one request per story screen), under full concurrency.
- `findStoryNode()` in `storyController.js` looks nodes up by **exact,
  case-sensitive** `storyID` string (e.g. the JSON key is `"MG1Bd"`, mixed
  case) — the script never re-cases an ID itself, it always reuses the
  exact string the server last returned (from `nextStory.storyID` or
  `minigame.id`). Re-casing an ID (e.g. uppercasing it) before sending it
  back to `/api/story/level-end` would cause a spurious 404, even though
  the minigame endpoints (`/api/minigames/*`) normalize case internally and
  wouldn't show the same problem — this mismatch is easy to reintroduce if
  the script is modified carelessly.
- The traversal is fully generic — it does not hardcode which story IDs
  are minigames, how `MG1`/`MG4` branch, or the path between them. It only
  knows "a node whose ID starts with `MG` is a minigame" (matching the
  server's own `isMinigameId` check closely enough for Phase 1's ID
  scheme) and "when a node has more than one `nextID`, pick randomly." This
  means it needs no changes if the story content changes, and the same
  pattern can be copied for Phase 2/3 scripts.
- Verified by direct smoke test (50 concurrent local teams) that the
  server's branch counts are internally consistent: e.g. teams reaching
  `MG1B` exactly equals teams who lost `MG1A`, and teams reaching `MG4A`
  exactly equals teams who won `MG3` — this script can be used to catch a
  regression in that branching logic, not just raw load.
- Results write to `sim/phase1/results/`, which is gitignored — treat them
  as local run artifacts, not something to commit.
