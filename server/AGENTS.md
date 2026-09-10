> **Claude Code:** stop — read [`CLAUDE.md`](./CLAUDE.md) first, then come back here.
> Every other agent: this file is the guide, keep reading.

# Hopeless Opus 2026 — Server Agent Guide

> Navigation and working-style guide for AI agents working in `server/`.
> Full setup + phase plan → [`../docs/SETUP-AND-PLAN.md`](../docs/SETUP-AND-PLAN.md).
> New doc? Copy [`../docs/DOC-TEMPLATE.md`](../docs/DOC-TEMPLATE.md).

---

## Project at a Glance

Express REST API for a story-driven visual novel game (~20 embedded minigames +
leaderboard, one session per team). Consumed only by `client/`.
Stack: **Node 20 · Express 5 · MongoDB / Mongoose · JWT · JavaScript (ESM, no TS)**
Architecture: `route → controller → service → model`. Controllers do
request/response only; **all game logic lives in `services/`**.

**Status: scaffold.** Only `server.js` + `/api/health` exist. The layout below is
the target from `docs/SETUP-AND-PLAN.md` §1.5 — build into it, don't invent a
different one.

---

## Code Navigation

| Layer | Path | Key rule |
|---|---|---|
| App wiring | `server.js` | Listen only |
| Express app | `app.js` | Exported so tests can `supertest` it |
| Validated env | `config/env.js` | Read + validate once at boot; `exit(1)` if `JWT_SECRET` missing |
| DB connect | `config/db.config.js` | Fail fast — `exit(1)` on connect error, never serve without a DB |
| Routes | `routes/<module>Routes.js` | Thin: path → middleware → controller. No logic |
| Controllers | `controllers/<module>Controller.js` | Parse request, call service, send response |
| Services | `services/<module>Service.js` | **All** game logic: story advance, scoring, rewards |
| Models | `models/<Name>.js` | Mongoose schemas, one per file |
| Middleware | `middlewares/` | `auth.js`, `errorHandler.js`, `notFound.js`, `rateLimit.js`, `validate.js` |
| Utils | `utils/` | `AppError.js`, `asyncHandler.js`, pure helpers |
| Story seed data | `story/*.json` | Single source of truth for story + minigame content |
| Scripts | `scripts/seed.js` | One entrypoint for all seeding |
| Tests | `tests/` | Vitest + supertest + mongodb-memory-server |

---

## Non-Negotiables

These come from a security review of the previous build. They are the reason this
repo exists. Do not regress on any of them.

### 1. The server is authoritative for anything that affects score

`points`, `money`, `health`, `role`, `currentStoryId`, `inventory` are **never**
read from a request body — not on create, not on update, not "just for the dev
route". Any endpoint that writes them computes them server-side.

`PUT /api/users/:id` takes an explicit **allow-list** of safe fields (display
name and similar) plus `requireSelfOrAdmin`. Never `protect`-only, never a bare
`{ ...req.body }` spread into a model.

### 2. Minigame completion must be verifiable

`/session/complete` requires a solution payload the server can check (final board
state, move sequence, hash). Where that is impractical, enforce
`elapsed >= plausibleMinSeconds` plus a monotonic per-attempt nonce. A bare
`{ success: true }` from the client is never sufficient. `/session/complete` and
`/session/claim-reward` are idempotent.

### 3. Errors go through `AppError` + the global handler

Controllers are wrapped in `asyncHandler`; they `throw new AppError(status, msg)`
and never build their own error responses. `errorHandler` maps operational errors
to their status and returns a **generic** message for 500s — log the detail
server-side, never `res.json({ message: err.message })` on an unexpected error.

### 4. One auth bypass, env-gated, non-existent in prod

`POST /api/auth/dev-login` is registered **only when `ALLOW_GUEST === 'true'`**,
so the route does not exist in production. No hardcoded credentials in source,
no second bypass, no "temporary" skip. Everyone gets a real server-issued JWT.

### 5. Roles are one enum, everywhere

`role` has a single canonical representation shared by the schema and
`requireRole`. A schema storing a string while the guard compares a number makes
every admin route silently dead. Verify a guard actually passes for the intended
role before considering it done.

---

## Conventions

- **ESM only** (`"type": "module"`) — `import`, never `require`.
- **Every async controller is wrapped in `asyncHandler`.** No bare `try/catch`
  that swallows and returns 500.
- **Validate at the boundary**: zod schema via `validate.js` middleware on any
  route taking a body or params. Do not hand-roll checks inside controllers.
- **Rate-limit** `/auth/*`, `/otp/*`, and `/session/*`. OTP additionally needs an
  attempt lockout and short expiry.
- `helmet()`, explicit `cors({ origin: CORS_ORIGINS.split(',') })`,
  `express.json({ limit: '100kb' })`, `express-mongo-sanitize` — all in `app.js`.
- **New env var → add it to `.env.example` with a comment in the same commit.**
  Real `.env` files stay gitignored.
- **New dependency needs a one-line justification in the PR.** Stdlib and
  already-installed packages first.

---

## Doc–Code Sync Rule

Update the doc that describes the behaviour you changed, in the **same task / PR**.
Do not touch unrelated docs. If a change makes a doc wrong, the change is not
done. Server documentation lives in [`server/docs/`](./docs/) — start at
[`server/docs/README.md`](./docs/README.md).

| Code changed | Doc to update |
|---|---|
| `models/` — **new model** | new `server/docs/models/<name>.md` (from [`../docs/DOC-TEMPLATE.md`](../docs/DOC-TEMPLATE.md)) + a row in [`server/docs/models/README.md`](./docs/models/README.md) |
| `models/` — new/renamed/removed field, index, or constraint on an existing model | that model's doc in `server/docs/models/` (body **and** its `Date modified` / change log) + `docs/api.md` schema section |
| `routes/` or `controllers/` (endpoint added, removed, or shape changed) | `docs/api.md` |
| `services/` (game rules, scoring, story advance) | `docs/api.md` + the module doc if one exists |
| New backend module / subsystem | a `server/docs/<area>/` doc (models, then api, then a developer guide as needed) |
| `config/env.js` (new var) | `server/.env.example` + README env table |

## Documenting a New Model or Feature

A model, module, or feature is **not finished until it is documented** under
`server/docs/`, in the same PR as the code:

- **New model** → `server/docs/models/<name>.md` from
  [`../docs/DOC-TEMPLATE.md`](../docs/DOC-TEMPLATE.md), keeping the same front
  matter and sections as the existing model docs. Document **every field** (type,
  required, unique, default, constraints), **every index**, the model's
  relationships, and which fields are server-authoritative. Add it to the models
  index table.
- **New module** (auth, session lifecycle, leaderboard, …) → a doc under the
  matching `server/docs/` folder at the same depth (overview, how it works,
  files, data, gotchas), linked from `server/docs/README.md`.
- **Behaviour change to anything already documented** → update that doc's body
  and bump its `Date modified` / add a change-log line in the same PR.
- **Author** each doc / change-log line with the name (or GitHub handle) of the
  person making the change — not a generic team name.

---

## Working Style Rules

Derived from explicit corrections during development. Follow without being asked.

### 1. No legacy or backward-compatibility shims

When a field or concept is removed, remove it from every layer in the same task —
model, service, controller, route, seed data, tests, docs, **and the client**. No
runtime adapters mapping old values to new. If stale data exists in Mongo, note
it in a migration/seed comment, don't handle it in application code.

### 2. Audit an enumerated set before exposing it

Before adding a status, filter, or query param, confirm each value is actually
written somewhere, is reachable, and is not a duplicate of another member. Flag
failures before implementing, not after.

### 3. Explain scope before multi-file changes

If a task touches more than two route/controller/service files, state which files
change and how, then wait for confirmation. Large changes in the wrong direction
are the expensive kind.

### 4. Match the established pattern

Auth guard, paginated list, session lifecycle, seed script entry — replicate the
nearest existing implementation. Do not invent a second approach to a solved
problem. Once Phase 1's vertical slice lands, its module is the pattern source.

### 5. Leave one runnable check behind

Non-trivial logic (scoring, story advance, session lifecycle, auth middleware)
ships with a test. No coverage mandate, no fixture frameworks — the smallest test
that fails if the logic breaks.
