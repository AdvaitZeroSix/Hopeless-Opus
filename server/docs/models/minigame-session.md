# MinigameSession Model

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (schema only — no controllers/services yet)
> **Classification**: backend data model reference
> **Summary**: One team's attempt at one minigame — the server-authoritative
> record of when it started, tries left, completion, and the awarded score.
> Unique per `(user, minigameId)`.
>
> **References — files this doc documents or depends on:**
> - Model: [`server/models/minigameSession.js`](../../models/minigameSession.js)
> - Config source: [Minigame](./minigame.md) (same `minigameId`)
> - Owning team: [User](./user.md) (`user` → `User._id`)
> - Anti-cheat rules: [`../../../docs/SETUP-AND-PLAN.md`](../../../docs/SETUP-AND-PLAN.md) §1.7
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version, documents `minigameSession.js` as written.

---

## 1. Overview

The record that makes minigame scoring **server-authoritative**. Created when a
team starts a minigame; updated on completion with a score the server computed
from a verified solution payload — never from a client `success` flag.

`mongoose.model("MinigameSession", MinigameSessionSchema)` → collection
`minigamesessions`. `{ timestamps: true }` adds `createdAt` / `updatedAt`.

## 2. Fields

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `user` | ObjectId → `User` | yes | — | Owning team. Indexed |
| `minigameId` | String | yes | — | Matches [`Minigame.minigameId`](./minigame.md). Indexed |
| `timerSeconds` | Number | no | `300` | Seconds allowed for this attempt (seeded from `Minigame.timer`) |
| `startedAt` | Date | no | `null` | Set server-side when the attempt begins; the clock's origin |
| `triesLeft` | Number | no | `0` | Remaining attempts (seeded from `Minigame.tries`) |
| `completed` | Boolean | no | `false` | `true` once solved. **Server-only** |
| `completedAt` | Date | no | — | When it was completed |
| `score` | Number | no | `0` | Server-computed score for this minigame. **Server-only** |
| `createdAt` / `updatedAt` | Date | auto | — | From `timestamps: true` |

## 3. Indexes

| Index | Type | Purpose |
|---|---|---|
| `{ user: 1 }` | single | list a team's sessions |
| `{ minigameId: 1 }` | single | per-minigame queries / leaderboards |
| `{ user: 1, minigameId: 1 }` | **unique** | one session per team per minigame — a team cannot open a second attempt row for the same game |

## 4. Rules and gotchas

### 4.1 Server-authoritative fields

`startedAt`, `triesLeft`, `completed`, `completedAt`, `score` are **never**
accepted from a request body. `/session/complete` computes `score` from a
solution payload the server can verify (final board/sequence/hash) or, where that
is impractical, from `elapsed >= plausibleMinSeconds` plus a per-attempt nonce.
`/session/complete` and `/session/claim-reward` must be **idempotent** — the
unique index plus a `completed` guard is the backstop.

### 4.2 `triesLeft` default of 0

Defaulting to `0` means a session created without explicitly seeding `triesLeft`
starts with **no attempts**. The start handler must set it from
[`Minigame.tries`](./minigame.md) (falling back to a sane constant) — don't rely
on the schema default.

### 4.3 Timer is derived, not trusted

Time remaining = `timerSeconds - (now - startedAt)`, computed server-side on every
`/session/*` call. The client's displayed countdown is cosmetic.

### 4.4 Name alignment

`timerSeconds` / `triesLeft` here vs `timer` / `tries` on
[`Minigame`](./minigame.md) — reconcile when the session service lands.

### 4.5 Retry / reset

Because the `(user, minigameId)` index is unique, "play again" reuses the same
document (reset `startedAt`, `completed`, decrement `triesLeft`) rather than
inserting a new one. A hard reset must not silently drop a completed, scored
session.
