# Minigame Model

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (schema only — no controllers/services yet)
> **Classification**: backend data model reference
> **Summary**: Per-minigame configuration row — the canonical timer and try
> budget for one minigame, keyed by `minigameId`.
>
> **References — files this doc documents or depends on:**
> - Model: [`server/models/minigameSchema.js`](../../models/minigameSchema.js)
> - Per-attempt state: [MinigameSession](./minigame-session.md) (same `minigameId`)
> - Client registry (planned): `client/src/minigames/index.js`
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version, documents `minigameSchema.js` as written.

---

## 1. Overview

One document per minigame, holding its configuration. When a team starts a
minigame the server reads this row to seed a per-team
[`MinigameSession`](./minigame-session.md).

`mongoose.model("Minigame", MinigameSchema)` → collection `minigames`. No
`timestamps`.

## 2. Fields

| Field | Type | Required | Unique | Default | Constraints | Notes |
|---|---|---|---|---|---|---|
| `minigameId` | String | yes | yes | — | — | Stable ID, matches the client registry ID (`M1`, `M2`, …) and `MinigameSession.minigameId` |
| `timer` | Number | no | — | `null` | — | Allowed seconds for the minigame; `null` = no per-game limit |
| `startedAt` | Date | no | — | `null` | — | See 3.1 — likely vestigial on this model |
| `tries` | Number | no | — | `null` | `min: 0` | Configured attempt budget; `null` = unset |

## 3. Rules and gotchas

### 3.1 `startedAt` looks misplaced

A config row should not carry a single `startedAt` — that is per-team, per-attempt
state and already exists on [`MinigameSession`](./minigame-session.md). Treat this
field as unused; remove it (and update this doc) unless a concrete need appears.

### 3.2 Field-name drift with `MinigameSession`

This model uses `timer` / `tries`; the session model uses `timerSeconds` /
`triesLeft`. `AGENTS.md` → *Match the established pattern* — align the names when
the session lifecycle service is built (config `timer` → session `timerSeconds`,
config `tries` → session `triesLeft`).

### 3.3 Authoritative for limits

`timer` and `tries` are server-owned. The client is told the values to render a
countdown; it never sends them back and never decides when time is up — the
server does, from `MinigameSession.startedAt` + this `timer`.

### 3.4 Seeding

Expected to be populated by the seed script from story/minigame content, not
created via an API in normal operation.
