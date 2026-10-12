# Phase 2 Login Load Test — Runbook

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-13
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: Registers N (default 500) teams as setup, then fires N
> simultaneous `POST /api/users/login` calls and reports latency
> percentiles and a status-code breakdown — the Phase 2 analog of Phase 1's
> registration load test, since Phase 2 has no registration step of its
> own and login is the equivalent "everyone hits one auth endpoint at once"
> moment.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase2/login-load-test.js`](../../sim/phase2/login-load-test.js)
> - Cleanup script: [`server/sim/phase2/cleanup-login-test-data.js`](../../sim/phase2/cleanup-login-test-data.js)
> - Shared helpers: [`server/sim/utils/randomTeam.js`](../../sim/utils/randomTeam.js), [`server/sim/utils/stats.js`](../../sim/utils/stats.js), [`server/sim/utils/targetConfig.js`](../../sim/utils/targetConfig.js), [`server/sim/utils/apiClient.js`](../../sim/utils/apiClient.js)
> - Route: `server/routes/userRoutes.js` → `POST /login`
> - Controller: `server/controllers/userController.js` → `loginUser`
> - Model: [`server/docs/models/user.md`](../models/user.md)
> - Related docs: [`server/docs/sim/README.md`](./README.md), [`server/docs/sim/phase1-register-load-test.md`](./phase1-register-load-test.md)
>
> **Change log:**
> - 2026-10-13 Prasang Motwani — initial script and doc. Removed
>   `authLimiter` from `POST /login` (`server/routes/userRoutes.js`) for the
>   same reason it was removed from `/register`: a synchronized login burst
>   when a later phase opens is a legitimate scenario the 20-req/15-min/IP
>   limit would have blocked for real teams, not just this test. Kept on
>   `/forgot-password` and `/reset-password`, which have no equivalent
>   "everyone does this at once" legitimate case.

---

## 1. Overview

Phase 2 doesn't have a registration moment of its own — teams already
registered in Phase 1, and the ~15% who survive elimination carry that
account forward. So the Phase 2 equivalent of "500 teams hit the server at
once at the start" isn't registration, it's **logging back in** when
Phase 2 opens. `loginUser` goes through the same `bcrypt.compare` + JWT
issuance code path that registration's `bcrypt.hash` made the actual
bottleneck in the Phase 1 test (see
[phase1-register-load-test.md](./phase1-register-load-test.md)), so it's
worth testing the same way.

This script is self-contained — it doesn't depend on Phase 1 test data
existing — and runs in two phases:

1. **Setup** (not part of the measured results): register `--users` teams
   sequentially-in-parallel via `POST /api/users/register`, keeping each
   team's real `teamId`/password in memory.
2. **Measured burst**: fire all of those teams' `POST /api/users/login`
   calls at once via `Promise.all`, exactly like
   `register-load-test.js` fires simultaneous registrations — this is
   what the console summary and JSON report describe.

## 2. Running it

Start the server, then from the repo root:

```
node server/sim/phase2/login-load-test.js
```

Options (flags or env vars, flags win) — same as
`register-load-test.js`:

| Flag | Env var | Default | Meaning |
|---|---|---|---|
| `--users=<n>` | `LOAD_TEST_USERS` | `500` | Number of teams to register, then log in simultaneously |
| `--base-url=<url>` | `LOAD_TEST_BASE_URL` | `http://localhost:${PORT\|\|8000}` | Server base URL, must include a scheme |
| `--timeout-ms=<n>` | `LOAD_TEST_TIMEOUT_MS` | `30000` | Per-request client timeout |
| `--netdata-url=<url>` | `NETDATA_URL` | target host, port `19999` | See [netdata-monitoring.md](./netdata-monitoring.md) |
| `--insecure-tls=<true\|false>` | — | auto (on for bare-IP targets) | Disable/force TLS certificate hostname validation |
| `--out=<path>` | — | `sim/phase2/results/login-load-test.json` | Where to append the run's JSON report |

Example:

```
node server/sim/phase2/login-load-test.js --users=500 --base-url=https://13.55.30.233
```

### Cleanup

Every simulated team has `teamId` of the form `P2LOGIN-<runId>-<index>`
(distinct from Phase 1's `LOADTEST-`/`MGTEST-` prefixes, so test data from
different scripts never collides):

```
node server/sim/phase2/cleanup-login-test-data.js
```

Connects to `MONGO_URI` from `server/.env` and deletes every user whose
`teamId` starts with `P2LOGIN-`. Not scoped to a single run.

## 3. What gets reported

The console summary and saved JSON report describe **only the login
burst** — registration is setup, shown separately as a one-line
success-count + duration, not folded into the main latency/status stats
(a slow or failed registration would otherwise skew what's supposed to be
a pure login measurement).

- **Status code breakdown** — `200` (success) vs `400` (bad credentials —
  shouldn't happen here since the script uses the real password it just
  registered with, so any `400`s indicate a real bug) vs `0` (no response
  — refused connection, timeout).
- **Failure reasons** — distinct error/response messages and counts.
- **Latency** — min/avg/p50/p95/p99/max for the login call specifically,
  both over all attempts and successful logins only.
- **Throughput** — logins / total wall-clock seconds.
- **Per-request detail** — every login's status, latency, and message, in
  `results[]` of the saved JSON report.

All runs accumulate as separate objects in a single file,
`sim/phase2/results/login-load-test.json` — never overwritten, each run
appended.

## 4. Notes / Gotchas

- If registration (setup) partially fails, the login burst only covers the
  teams that registered successfully — the console prints a warning with a
  sample of failure reasons. A `0` here means something is wrong with
  `/register` itself, not with this script's login logic; check that
  separately with `register-load-test.js` first.
- Uses the same hardened target-resolution and keep-alive HTTP client as
  `phase1/minigames-load-test.js` (`server/sim/utils/targetConfig.js` /
  `apiClient.js`): bare-IP targets auto-disable TLS hostname validation,
  redirects are surfaced as real `3xx` results instead of being silently
  followed (which can turn a `POST` into a `GET` against a different
  route), and connections are kept alive so repeated calls to the same
  host don't pay a fresh TLS handshake every time.
- Results write to `sim/phase2/results/`, which is gitignored — treat them
  as local run artifacts, not something to commit.
