# Phase 1 Registration Load Test — Runbook

> **Author**: Prasang Motwani
> **Date modified**: 2026-10-11
> **Status**: Implemented
> **Classification**: stress-test runbook
> **Summary**: Fires N (default 500) simultaneous team registrations at the
> running server and reports latency percentiles and a status-code
> breakdown, to answer whether the server can absorb a simultaneous
> registration spike at Phase 1 scale.
>
> **References — files this doc documents or depends on:**
> - Script: [`server/sim/phase1/register-load-test.js`](../../sim/phase1/register-load-test.js)
> - Cleanup script: [`server/sim/phase1/cleanup-load-test-data.js`](../../sim/phase1/cleanup-load-test-data.js)
> - Shared helpers: [`server/sim/utils/randomTeam.js`](../../sim/utils/randomTeam.js), [`server/sim/utils/stats.js`](../../sim/utils/stats.js)
> - Route: `server/routes/userRoutes.js` → `POST /register`
> - Controller: `server/controllers/userController.js` → `registerUser`
> - Entry point: `server/server.js` (`UV_THREADPOOL_SIZE` set here)
> - Model: [`server/docs/models/user.md`](../models/user.md)
> - Related docs: [`server/docs/sim/README.md`](./README.md)
>
> **Change log:**
> - 2026-10-11 Prasang Motwani — initial script and doc.
> - 2026-10-12 Prasang Motwani — raised `UV_THREADPOOL_SIZE` in `server.js`
>   (bcrypt hashing was serializing behind libuv's default 4-thread pool
>   under concurrent load); added `--timeout-ms` flag and hardened `--base-url`
>   parsing to fail with a clear message instead of an unhandled exception.
> - 2026-10-12 Prasang Motwani — disabled redirect-following (`maxRedirects: 0`)
>   so an `http://` target that gets redirected to `https://` (e.g. by Nginx)
>   reports the real `301`, instead of axios silently re-sending as `GET`
>   (redirects downgrade POST to GET) and landing on an unrelated route.

---

## 1. Overview

Hopeless Opus 2026 runs in three phases: Phase 1 has no elimination (every
registered team moves on), Phase 2 eliminates down to 15% of teams, and
Phase 3 is the finale. Phase 1's only stress-test concern is registration
itself — many teams are expected to register in a short window, and the
server needs to stay correct and responsive under that load.

This script simulates that by sending `--users` (default 500) team
registration requests to `POST /api/users/register` **at the same time**
(fired together via `Promise.all`, not queued one after another) and
measuring how the server responds.

`POST /register` previously sat behind `authLimiter`
(20 requests / 15 min / IP), which would have throttled this exact scenario
in production — a single event registration page means many real teams
share the server's perceived "source," not 20 attackers. The limiter was
removed from `/register` (kept on `/login`, `/forgot-password`, and
`/reset-password`, where brute-forcing a specific account is the actual
threat). See `server/routes/userRoutes.js`.

## 2. Running it

Start the server (`npm run dev` from `server/`), then from the repo root:

```
node server/sim/phase1/register-load-test.js
```

Options (flags or env vars, flags win):

| Flag | Env var | Default | Meaning |
|---|---|---|---|
| `--users=<n>` | `LOAD_TEST_USERS` | `500` | Number of simultaneous registrations to send |
| `--base-url=<url>` | `LOAD_TEST_BASE_URL` | `http://localhost:${PORT\|\|8000}` | Server base URL, must include a scheme (`http://`/`https://`) |
| `--timeout-ms=<n>` | `LOAD_TEST_TIMEOUT_MS` | `30000` | Per-request client timeout; raise this if requests are timing out rather than being rejected (check latency stats first — a timeout counted as a failure may really be a slow success) |
| `--netdata-url=<url>` | `NETDATA_URL` | target host, port `19999` | See [netdata-monitoring.md](./netdata-monitoring.md) |
| `--insecure-tls=<true\|false>` | — | auto (on for bare-IP targets) | Disable/force TLS certificate hostname validation |
| `--out=<path>` | — | `sim/phase1/results/register-load-test.json` | Where to append the run's JSON report |

Example against a non-default port:

```
node server/sim/phase1/register-load-test.js --users=500 --base-url=http://localhost:8000
```

### Cleanup

Every simulated team has `teamId` of the form `LOADTEST-<runId>-<index>`.
Once you're done inspecting a run's results in the DB, remove the test data:

```
node server/sim/phase1/cleanup-load-test-data.js
```

This connects to `MONGO_URI` from `server/.env` (same as the app) and
deletes every user whose `teamId` starts with `LOADTEST-`. It is not scoped
to a single run — it clears all accumulated load-test data at once.

## 3. What gets reported

Console output + a saved JSON report contain:

- **Status code breakdown** — count of `201` (success) vs `4xx` (validation
  / duplicate-key rejections) vs `0` (request never got a response — refused
  connection, timeout).
- **Failure reasons** — the distinct error/response messages seen and how
  many requests hit each one.
- **Latency** — min / avg / p50 / p95 / p99 / max, computed both over *all*
  requests and over *successful registrations only* (a 400 returns fast and
  would otherwise make latency look artificially good).
- **Throughput** — `requests / total wall-clock seconds` for the whole
  batch.
- **Per-request detail** — every request's status, latency, and message, in
  the saved JSON report (`results` array) for deeper inspection.

All runs accumulate as separate objects in a single file,
`sim/phase1/results/register-load-test.json` (a JSON array, one entry per
run) — the file is never overwritten, each run is appended.

## 4. Notes / Gotchas

- Registration has no synchronous email/Cloudinary/OTP calls (verified by
  reading `registerUser`), so the measured latency is purely bcrypt hashing
  + MongoDB round-trips — this is representative of real registration cost,
  not an artifact of mocked dependencies.
- Registration is **not atomic**: there's a `findOne` duplicate check
  followed by a separate `User.create`, with no transaction between them.
  This script uses globally-unique generated IDs per request so it won't
  trigger that race itself, but a `201`-heavy run does not prove the race
  is safe under real concurrent *duplicate* submissions — that would need a
  separate, deliberately-colliding test.
- A high rate of `0` (no-response) results generally means connection/socket
  exhaustion or the server process falling over, not a rejected request —
  check server logs when that count is non-trivial.
- Results write to `sim/phase1/results/`, which is gitignored — treat them
  as local run artifacts, not something to commit.
- `bcrypt.hash()` runs on libuv's threadpool (default size 4), not the main
  event loop — under concurrent registration load this means only 4 hashes
  compute at once and the rest queue, producing multi-second latency that
  looks like a server-capacity problem but isn't. `server.js` raises
  `UV_THREADPOOL_SIZE` to 128 before anything else runs (see its top-of-file
  comment) specifically to fix this; if latency is still high after
  confirming that's deployed, the bottleneck is likely actual CPU/core count
  on the host rather than thread-pool starvation.
- Targeting a bare IP over HTTPS always needs `--insecure-tls` (applied
  automatically): a TLS certificate can only validate against a hostname,
  never a raw IP, so `ERR_TLS_CERT_ALTNAME_INVALID` on every request is a
  cert/target mismatch, not a sign the server is down.
- If `--base-url` points at plain `http://` and the deployment redirects to
  `https://` (e.g. an Nginx front door — confirm with `curl -i -X POST
  http://<host>/api/users/register`, look for a `301`/`302` with a
  `Location` header), the script reports it as a `301` with the redirect
  target in the message, not a pass-through success. It deliberately does
  **not** follow the redirect: redirect-following libraries turn a `POST`
  into a `GET` on a 301/302 (only 307/308 preserve the method), which would
  silently re-send the request as `GET /api/users/register` — a URL that
  doesn't match the register route at all, it matches
  `GET /:id` (`server/routes/userRoutes.js`) with `id="register"`, which
  requires auth and returns a confusing, unrelated `401`. If you see a 301
  here, just point `--base-url` at the `https://` origin directly.
