# User Model

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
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
| `currentStoryId` | String | no | — | `"0001"` | FK → `Story.storyID`; the team's current node. **Server-only** |
| `globalStartTime` | Number | no | — | `null` | Epoch ms when the team's run began; drives the global countdown. **Server-only** |
| `sessionId` | String | no | — | `""` | Opaque current-session marker (single active session per team) |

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

Plain string, default `"user"`. There is **no enum**. `SETUP-AND-PLAN.md`
(Part 3) flags that last year's build compared `role` as a number while the
schema stored a string, making every admin guard dead code. When `requireRole`
is implemented it must compare against the exact string set used here — decide
and pin the canonical values (`"user"`, `"admin"`, …) as an `enum` on this field.

### 3.3 Server-authoritative fields

`password`, `role`, `currentStoryId`, `globalStartTime`, and `sessionId` are
**never** accepted from a request body. A future `PUT /api/users/:id` takes an
explicit allow-list (display-name-type fields only) plus `requireSelfOrAdmin`.
Story advancement writes `currentStoryId` server-side after verifying the move.

### 3.4 Divergence from the plan

`SETUP-AND-PLAN.md` §1.7 lists `points`, `money`, `health`, `inventory` as
score-bearing user fields. The current schema has **none of them** — score lives
on [`MinigameSession`](./minigame-session.md). Add them here (server-only) only
when the story/economy layer needs them, and document them in this file in the
same PR.
