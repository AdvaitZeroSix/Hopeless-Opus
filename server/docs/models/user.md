# User Model

> **Author**: sparrow7559
> **Date modified**: 2026-10-19
> **Status**: Implemented (auth, progress and moderation)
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
> - 2026-10-19 sparrow7559 — open registration: `teamId` and `delegateId` are now server-generated instead of client-supplied/pre-approved; `registrationNumber`/`institute` are optional and no longer collected.
> - 2026-10-12 sashamakam — align Phase 2 ending references with the latest staging graph.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — add manual phase release, per-team qualification and saved phase-ending gates.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — shared recovery, member identity and bounded blacklist entries.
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
| `teamId` | String | yes | yes | — | Stable team identifier. **Server-generated** on registration (`TEAMxxxxx`, 5 random digits) — never accepted from a request body |
| `teamLeader` | subdocument | yes (fields) | — | — | See 2.1 |
| `player2` | subdocument | no | — | — | See 2.2 — all fields optional |
| `password` | String | yes | — | — | **bcrypt hash** (cost 10), never plaintext — see 3.1 |
| `role` | String | no | — | `"user"` | Access level — see 3.2 |
| `currentStoryId` | String | no | — | `"01a"` | FK → `Story.storyID`; the team's current node. **Server-only** |
| `globalStartTime` | Number | no | — | `null` | Epoch ms when the team's run began; drives the global countdown. **Server-only** |
| `sessionId` | String | no | — | `""` | Opaque current-session marker (single active session per team) |
| `mustChangePassword` | Boolean | no | — | false | Require shared-password change before play |
| `blacklist` | Fixed subdocuments | no | — | inactive | team/teamLeader/player2; see 3.5 |
| `resetPasswordToken` | String | no | — | null | Hashed email recovery token; never returned |
| `resetPasswordExpires` | Date | no | — | null | Email recovery expiry |
| `phaseAccess.2`, `phaseAccess.3` | Boolean | no | no | false | Admin selection for each next phase; server-only |
| `phaseAccessRevision` | Number | no | no | 0 | Minimum 0, atomically compared/incremented on selection |
| `phaseCompletion.1`, `phaseCompletion.2` | Date | no | no | unset | Server records first reaching the phase ending; retained when checkpoint changes |
| `points` | Number | no | — | `0` | Team's score. **Server-only** — never accepted from a request body |
| `minigames` | Array of subdocuments | no | — | `[]` | Staging scoring history: minigameId, startedAt/completedAt, timer/time taken, hintsUsed, retries, livesLeft, completed/skipped/won and score; server-owned |
| `inventory` | Object | no | — | `{}` | Free-form collected items/flags. **Server-only** — never accepted from a request body |

### 2.1 `teamLeader` subdocument

`name`, `phone`, and `email` are required; `registrationNumber` and
`institute` are optional and no longer collected at registration.

| Field | Type | Unique | Notes |
|---|---|---|---|
| `delegateId` | String | yes | **Server-generated** (`DEL-xxxxxx`, 6 random digits) — never accepted from a request body |
| `name` | String | — | |
| `registrationNumber` | String | — | optional, unused by open registration |
| `phone` | String | — | |
| `institute` | String | — | optional, unused by open registration |
| `email` | String | yes | Login identifier for the team |

### 2.2 `player2` subdocument

All fields **optional** (a team may have one player). When a second player is
registered, only `name`, `email`, and `phone` are collected; `delegateId` is
server-generated the same way as the leader's.

| Field | Type | Unique | Notes |
|---|---|---|---|
| `delegateId` | String | yes, `sparse` | **Server-generated**; `sparse` so multiple one-player teams (no `player2.delegateId`) don't collide |
| `name` | String | — | |
| `registrationNumber` | String | — | optional, unused by open registration |
| `phone` | String | — | |
| `institute` | String | — | optional, unused by open registration |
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
server-side after verifying the move. Story milestone advancement updates inventory; minigame scoring updates points and embedded minigame records. These fields are not writable through profile updates (see 3.4).

### 3.4 Divergence from the plan

`SETUP-AND-PLAN.md` §1.7 lists `points`, `money`, `health`, `inventory` as
score-bearing user fields. The schema now has `points` and `inventory`
directly on `User` (server-only); `money` and `health` are still absent — add
them here only when the economy layer needs them, and document them in this
file in the same PR.

### 3.5 Shared credentials and blacklist

Both member emails use one team password. Tokens carry the signed-in member. One active session per team remains. Admin resets generate one shared temporary password for manual copying and sharing, store its bcrypt hash, revoke sessions/recovery tokens and require a password change. Admin checkpoint moves validate existing nodes and revoke sessions without changing points/inventory. Confirmed team deletion permanently removes this record and its flags/game sessions; audit entries remain. Verified password changes clear that requirement and revoke old sessions. These operational fields are not writable through profile updates.

blacklist.team, .teamLeader and .player2 each have no subdocument _id and contain: active Boolean default false; reason String default empty/max1000; updatedAt Date; updatedBy ObjectId→User. These fixed-size entries are server-owned; no new index is added. Missing old entries are unrestricted. Team active blocks both emails; member active blocks that email and ambiguous Team ID sign-in. Histories are in separate flag/audit collections.

## Phase admission

Both members share phase selection on the team document. Admission requires a selected team, an opened phase and installed story content. Selection requires a saved preceding-phase completion timestamp or the exact final checkpoint. Reaching or leaving Phase 1 node 55 records phaseCompletion.1; reaching Phase 2 endings 2_519a, 2_520c, 2_520d or 2_521b records phaseCompletion.2. Node 2_4n is intermediate and does not record completion. Admin node edits preserve the completion history and do not grant access to a closed/unselected phase. Clients cannot supply phase selection, completion or revision through profile/registration endpoints. No new index is added; phase lists are paginated and filtered on the existing team records.
