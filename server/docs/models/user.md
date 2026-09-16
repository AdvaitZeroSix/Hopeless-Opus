# User Model

> **Author**: sparrow7559
> **Date modified**: 2026-09-16
> **Status**: Implemented (schema only — no controllers/services yet)
> **Classification**: backend data model reference
> **Summary**: One document per competing **team** (one or two players). Holds
> registration details, the hashed password, the team's role, and its
> server-authoritative story progress and timing.
>
> **References — files this doc documents or depends on:**
> - Model: [`server/models/user.js`](../../models/user.js)
> - Password hashing: [`server/utils/password.js`](../../utils/password.js)
> - Anti-cheat rules: [`../../../docs/SETUP-AND-PLAN.md`](../../../docs/SETUP-AND-PLAN.md) §1.7
> - Related model: [Story](./story.md) (`currentStoryId` → `Story.storyID`)
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version, documents `user.js` as written.
> - 2026-09-16 sparrow7559 — documents `points`/`inventory` fields and the
>   `role` enum added to the schema; corrects `currentStoryId` default to
>   `"01a"`; documents the `selfOrAdmin` allow-list on `PUT /api/users/:id`.

---

## 1. Overview

A `User` **is a team**, not an individual. The game is single-player-per-team;
each team has a leader and an optional second player. Authentication, story
position, and the global run timer all hang off this one document.

`mongoose.model("User", UserSchema)` → collection `users`. No `timestamps`
option is set, so there are no `createdAt` / `updatedAt` fields.

## 2. Fields

| Field | Type | Required | Unique | Default | Notes |
|---|---|---|---|---|---|
| `teamId` | String | yes | yes | — | Stable team identifier |
| `teamLeader` | subdocument | yes (fields) | — | — | See 2.1 |
| `player2` | subdocument | no | — | — | See 2.2 — all fields optional |
| `password` | String | yes | — | — | **bcrypt hash** (cost 10), never plaintext — see 3.1 |
| `role` | String | no | — | `"user"` | Access level — see 3.2 |
| `currentStoryId` | String | no | — | `"01a"` | FK → `Story.storyID`; the team's current node. **Server-only** |
| `globalStartTime` | Number | no | — | `null` | Epoch ms when the team's run began; drives the global countdown. **Server-only** |
| `sessionId` | String | no | — | `""` | Opaque current-session marker (single active session per team) |
| `points` | Number | no | — | `0` | Team's score. **Server-only** — never accepted from a request body |
| `inventory` | Object | no | — | `{}` | Free-form collected items/flags. **Server-only** — never accepted from a request body |

### 2.1 `teamLeader` subdocument

All fields **required**.

| Field | Type | Unique | Notes |
|---|---|---|---|
| `delegateId` | String | yes | Event delegate ID of the leader |
| `name` | String | — | |
| `registrationNumber` | String | — | |
| `phone` | String | — | |
| `institute` | String | — | |
| `email` | String | yes | Login identifier for the team |

### 2.2 `player2` subdocument

All fields **optional** (a team may have one player).

| Field | Type | Unique | Notes |
|---|---|---|---|
| `delegateId` | String | yes, `sparse` | `sparse` so multiple one-player teams (no `player2.delegateId`) don't collide |
| `name` | String | — | |
| `registrationNumber` | String | — | |
| `phone` | String | — | |
| `institute` | String | — | |
| `email` | String | yes, `sparse` | |

## 3. Rules and gotchas

### 3.1 Password

Stored as a bcrypt hash produced by `hashPassword()` in
[`utils/password.js`](../../utils/password.js) (cost factor 10). Verify with
`comparePassword()`. The schema does **not** yet:

- hash automatically in a `pre('save')` hook — callers must hash before saving;
- set `select: false`, so queries return the hash unless explicitly excluded.
  Any future `findOne` for auth should `.select('+password')` only where needed
  and strip it everywhere else.

### 3.2 `role`

Plain string, `enum: ["user", "admin"]`, default `"user"`. `requireRole` /
`restrictTo` guards in [`middlewares/protect.js`](../../middlewares/protect.js)
compare against these exact string values.

### 3.3 Server-authoritative fields

`password`, `role`, `currentStoryId`, `globalStartTime`, `sessionId`, `points`,
and `inventory` are **never** accepted from a request body. `PUT
/api/users/:id` takes an explicit allow-list (`teamLeader`, `player2`) plus
`selfOrAdmin`; password changes go through `POST /change-password`, which
verifies the current password. Story advancement writes `currentStoryId`
server-side after verifying the move; `points`/`inventory` are not yet
written anywhere — no controller sets them (see 3.4).

### 3.4 Divergence from the plan

`SETUP-AND-PLAN.md` §1.7 lists `points`, `money`, `health`, `inventory` as
score-bearing user fields. The schema now has `points` and `inventory`
directly on `User` (server-only); `money` and `health` are still absent — add
them here only when the economy layer needs them, and document them in this
file in the same PR.
