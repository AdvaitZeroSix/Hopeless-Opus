# Open Registration — Migration Note

> **Author**: sparrow7559
> **Date modified**: 2026-10-19
> **Status**: Implemented
> **Classification**: architecture / migration note
> **Summary**: Documents what changed to move team registration from a private,
> pre-approved event signup to an open-to-everyone signup, and why — so future
> readers can tell "open registration" logic apart from the original private
> event logic instead of assuming it's a bug or dead code.
>
> **References — files this doc documents or depends on:**
> - Controller: [`server/controllers/userController.js`](../server/controllers/userController.js)
> - Model: [`server/models/user.js`](../server/models/user.js)
> - Client form: [`client/src/pages/AuthPage.jsx`](../client/src/pages/AuthPage.jsx)
> - API client: [`client/src/lib/api.js`](../client/src/lib/api.js)
> - Related docs: [User model](../server/docs/models/user.md), [Auth pages](../client/docs/auth.md)
>
> **Change log:**
> - 2026-10-19 sparrow7559 — fix `registration.test.js`'s three stale assertions left over from the migration below (see §4 "Tests"): (1) it asserted a client-supplied `teamId` round-tripped unchanged, which is false since §2.1 made `teamId` server-generated; (2) it asserted `teamLeader`/`player2` round-tripped `delegateId`/`registrationNumber`/`institute`, which §2.2–2.4 made optional-and-dropped; (3) unrelated to this migration but found while fixing the above, two story-graph nodes the same test walked through (`2_4L`, `2_4m`, `2_4n`) no longer exist in `storyphase2new.json` — the test was repointed at the current equivalent nodes. No application code changed; `registerUser`'s behavior was already correct, only the test was stale.
> - 2026-10-19 sparrow7559 — first version, documents the open-registration migration.

---

## 1. Overview

The game originally shipped as a **private, invite-gated event**: a team could
only register if its `teamId` appeared on a pre-approved allowlist
(`server/data/teamID_check.json`), and every player had to supply a real-world
`registrationNumber`, `institute`, and event `delegateId` issued ahead of time.

The event is now **open to the public** ("open to world game"). Anyone can
register without a pre-approved Team ID or any event-issued credentials. This
doc exists because the old private-event fields and checks are still visible
in parts of the codebase (schema fields, admin search, CSV export) even though
registration no longer populates or enforces them — a future reader diffing
the model or controller should be able to tell "this is intentionally
disconnected for open signup" from "this is broken."

## 2. What changed, and why

### 2.1 Team ID: pre-approved allowlist → server-generated

**Before:** the client submitted a `teamId`; the server rejected it unless it
matched an entry in `teamID_check.json` (case-insensitive). This file has been
**deleted** — nothing references it anymore.

**Now:** the server generates `teamId` itself (`generateUniqueTeamId()` in
`userController.js`), pattern `TEAM` + 5 random digits (e.g. `TEAM30723`),
retrying up to 10 times against the DB for uniqueness. The client **never
sends** a `teamId` — any value in the request body is ignored. The generated
ID is returned in the registration response and shown once on the signup
success screen, since it's now the only way a team learns their ID.

**Why:** a private event only has as many teams as were pre-approved, so a
fixed allowlist made sense. An open signup has no such list — anyone can show
up — so the allowlist became a hard block on all registration and had to go.
Server-side generation also closes off a minor trust issue: the client could
no longer pick an arbitrary/colliding ID.

### 2.2 Delegate ID: required event credential → disconnected, kept dormant

**Before:** `teamLeader.delegateId` (and `player2.delegateId`) were
client-supplied, `required: true`, unique fields — the event's own delegate
ID, checked at registration and used as a secondary dedupe key alongside
email.

**Now:** `teamLeader.delegateId` is `required` **removed** (now optional,
`unique + sparse` like `player2.delegateId` already was). `registerUser` no
longer asks for it, generates it, or dedupes on it — email alone is the
identity/dedupe key, since email is already unique and required, which made
`delegateId`-based dedupe redundant once there's no event-issued ID to key on.

A generator function, `generateUniqueDelegateId()` (pattern `DEL-` + 6 random
digits), **still exists** in `userController.js` but is **not called** from
`registerUser` or `updateUser`. It's deliberately left in place, marked with a
comment, in case delegate IDs are reintroduced later (e.g. if the event ever
needs per-player credentials again) — it is not dead code left behind by
accident.

Admin-facing code that reads `delegateId` (team search filters in
`adminService.js`, `leaderboardService.js`, `adminAnalytics.js`, and the CSV
export) was **left as-is**. It's read-only and backward-compatible: legacy
teams that still have a `delegateId` remain searchable/exportable by it; new
teams simply have no value there, so it's one more empty column rather than a
broken one.

### 2.3 Registration number / institute: required → optional, no longer collected

**Before:** `registrationNumber` and `institute` were `required: true` on
`teamLeader` (and collected, though optional, on `player2`) — these were
event/institution-specific fields (e.g. a college roll number) that only make
sense when registrants are known to belong to a specific institution.

**Now:** both fields are optional in the schema. The registration form
(`AuthPage.jsx`) no longer renders inputs for them, and `registerUser` no
longer validates or requires them. They remain in the schema (unused by new
signups) so any legacy data already stored isn't orphaned or dropped.

**Why:** an open-to-world signup has no fixed institution to validate against
— requiring a registration number/institute would either reject legitimate
public players or force them to enter meaningless placeholder data.

### 2.4 Player 2 requirements loosened to match

**Before:** adding a second player required name, email, **and
registrationNumber**.

**Now:** only name and email are required for player 2 — consistent with
dropping `registrationNumber` as a concept for open signup.

## 3. How to tell "open" logic from "private event" logic at a glance

| Concern | Private-event behavior (pre-migration) | Open-registration behavior (current) |
|---|---|---|
| `teamId` | Client-supplied, must match `teamID_check.json` allowlist | Server-generated (`TEAM#####`), never trusted from client |
| `teamLeader.delegateId` | Client-supplied, required, unique, used in dedupe | Optional, unused by registration; generator kept but disconnected |
| `player2.delegateId` | Client-supplied, unique (sparse) | Unchanged in schema, but never written (no generator call) |
| `registrationNumber` | Required on `teamLeader` | Optional, not collected by the client form |
| `institute` | Required on `teamLeader` | Optional, not collected by the client form |
| Dedupe key for a person | Email **or** delegateId | Email only |
| `teamID_check.json` | Source of truth for valid team IDs | Deleted |

If you're reading `userController.js` or `user.js` and see a field that's
optional-but-unused, or a generator function with no call site, check this
table and §2 before assuming it's a bug — it's very likely one of the above.

## 4. Notes / gotchas for future work

- **Legacy data**: any team registered before this migration may still have a
  real `delegateId`, `registrationNumber`, and `institute` populated. Those
  values are preserved; nothing was backfilled or stripped. Don't assume these
  fields are always empty.
- **Admin manual edit**: `updateUser` (`PUT /api/users/:id`) still accepts and
  dedupes `delegateId` if an admin explicitly sets one via the allow-listed
  `teamLeader`/`player2` patch fields — this path was intentionally left alone
  since it's an admin action, not part of open registration.
- **Re-enabling delegate IDs**: if a future event needs per-player credentials
  again, `generateUniqueDelegateId()` is ready to call from `registerUser`
  (see commented call sites removed in this migration — reintroduce the call
  plus the `required: true` constraint in `user.js` if strict enforcement is
  wanted again).
- **Tests**: `server/tests/registration.test.js` now matches this migration —
  see the 2026-10-19 changelog entry above for what was fixed and why. It now
  asserts the response's `teamId` matches the server-generated `TEAM#####`
  pattern and differs from the client-supplied value, and that
  `teamLeader`/`player2` round-trip only `name`/`email`/`phone`.
