# Phase 3 Entry Load Test — Runbook

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-13
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: Registers N (default 500) teams, seeds each directly to
> Phase 3's first story node (`"3_1"`, `server/story/storyphase3.json`) in
> MongoDB, then has all of them request that opening node simultaneously —
> the Phase 3 analog of Phase 1's registration burst and Phase 2's login
> burst.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase3/entry-load-test.js`](../../sim/phase3/entry-load-test.js)
> - Cleanup script: [`server/sim/phase3/cleanup-entry-test-data.js`](../../sim/phase3/cleanup-entry-test-data.js)
> - Shared helpers: [`server/sim/utils/randomTeam.js`](../../sim/utils/randomTeam.js), [`server/sim/utils/stats.js`](../../sim/utils/stats.js), [`server/sim/utils/targetConfig.js`](../../sim/utils/targetConfig.js), [`server/sim/utils/apiClient.js`](../../sim/utils/apiClient.js)
> - Route: `server/routes/storyRoutes.js` → `GET /current/me`
> - Controller: `server/controllers/storyController.js` → `getCurrentStory`
> - Story data: `server/story/storyphase3.json`
> - Related docs: [`server/docs/sim/README.md`](./README.md), [`server/docs/sim/phase2-login-load-test.md`](./phase2-login-load-test.md), [`server/docs/sim/phase2-minigames-load-test.md`](./phase2-minigames-load-test.md)
>
> **Change log:**
> - 2026-10-13 Prasang Motwani — initial script and doc.

---

## 1. Overview

Phase 3 has no entry action of its own worth stress-testing: no
registration (that's Phase 1), no login (that's Phase 2's equivalent
burst, since Phase 1→Phase 2 requires logging back in). Teams who survive
Phase 2's elimination continue straight into Phase 3 already
authenticated. So the Phase 3 equivalent of "everyone hits the server at
once" isn't an auth action at all — it's every surviving team's client
requesting the Phase 3 opening screen the instant it unlocks, i.e.
`GET /api/story/current/me` returning story node `"3_1"`
(`storyphase3.json`'s first node, 129 nodes total) for all of them
simultaneously.

## 2. The Phase 3 entry problem — same shape as Phase 2's

A freshly registered team's `currentStoryId` defaults to `"01a"` (Phase
1's start). Reaching Phase 3 for real means finishing all of Phase 1
*and* Phase 2. Simulating that full chain per test team was rejected for
the same reason it was for the Phase 2 minigames script: at the
cross-region DB latency Phase 1 testing surfaced, even Phase 1 alone at
250 concurrent teams took ~880 seconds — within 2% of the 15-minute JWT
token window — so chaining Phase 2 and then Phase 3 on top would fail on
token expiry long before reaching the thing actually being tested.

So this script uses the same pattern as
[phase2-minigames-load-test.md](./phase2-minigames-load-test.md): register
teams via the API (setup), then **write `currentStoryId = "3_1"` directly
to MongoDB** for each one (setup), then fire the real measured burst.

**Consequence: this script needs DB write access**, not just HTTP access
to the server. `MONGO_URI` comes from `server/.env`, same as the app and
every other sim script that seeds state:
- Run locally against a local MongoDB → works as-is.
- Run against production → must run **on the deployment host itself**
  (SSH in), where `server/.env` has the real `MONGO_URI`.

## 3. Running it

Start the server, then from the repo root (or the deployment host, for a
production run):

```
node server/sim/phase3/entry-load-test.js
```

Options (flags or env vars, flags win) — same shape as the other load
tests:

| Flag | Env var | Default | Meaning |
|---|---|---|---|
| `--users=<n>` | `LOAD_TEST_USERS` | `500` | Number of teams to register, seed, then have arrive simultaneously |
| `--base-url=<url>` | `LOAD_TEST_BASE_URL` | `http://localhost:${PORT\|\|8000}` | Server base URL, must include a scheme |
| `--timeout-ms=<n>` | `LOAD_TEST_TIMEOUT_MS` | `30000` | Per-request client timeout |
| `--netdata-url=<url>` | `NETDATA_URL` | target host, port `19999` | See [netdata-monitoring.md](./netdata-monitoring.md) |
| `--insecure-tls=<true\|false>` | — | auto (on for bare-IP targets) | Disable/force TLS certificate hostname validation |
| `--out=<path>` | — | `sim/phase3/results/entry-load-test.json` | Where to append the run's JSON report |

Example:

```
node server/sim/phase3/entry-load-test.js --users=500 --base-url=https://13.55.30.233
```

### Cleanup

Every simulated team has `teamId` of the form `P3LOAD-<runId>-<index>`
(distinct from every other sim script's prefix):

```
node server/sim/phase3/cleanup-entry-test-data.js
```

## 4. What gets reported

Same shape as `register-load-test.js`/`login-load-test.js`'s reports, plus
the registration/seeding setup timings since this script has a DB-seeding
step those two don't:

- **Summary** — teams registered+seeded vs how many successfully arrived
  at node `"3_1"` vs failed, total burst wall-clock time, throughput.
- **Status code breakdown** — `200` success vs `0` (no response).
- **Failure reasons** — a `200` response whose `story.storyID` isn't
  `"3_1"` is still counted as a failure with an explicit message naming
  what it got instead (catches a seeding mismatch, not just outright
  errors).
- **Latency** — min/avg/p50/p95/p99/max for the single
  `GET /api/story/current/me` call, over all attempts and successful
  arrivals only.

All runs accumulate in `sim/phase3/results/entry-load-test.json` — never
overwritten, each run appended.

## 5. Notes / Gotchas

- This is deliberately the lightest of the three phases' load tests —
  one GET call per team, no mutation, no minigame playthrough. If you want
  to stress-test actually *advancing* through Phase 3's story/minigames
  (14-19) under load, that's a separate, not-yet-built script, analogous
  to `phase1/minigames-load-test.js` and `phase2/minigames-load-test.js`.
- Shares the same keep-alive / TLS / redirect-handling HTTP client as
  every other sim script under `server/sim/utils/`.
- Results write to `sim/phase3/results/`, which is gitignored.
