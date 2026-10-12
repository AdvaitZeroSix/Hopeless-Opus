# Data Models

One doc per Mongoose model in `server/models/`. Each covers every field (type,
default, constraints), the model's indexes, its relationships, and the rules that
apply to it.

> New model? Copy [`../../../docs/DOC-TEMPLATE.md`](../../../docs/DOC-TEMPLATE.md),
> add `models/<name>.md`, and add a row below — see
> [`../../AGENTS.md`](../../AGENTS.md) → **Doc–Code Sync Rule**.

---

## Index

| Model | Collection | Source | Doc | Purpose |
|---|---|---|---|---|
| `User` | `users` | [`models/user.js`](../../models/user.js) | [user.md](./user.md) | One team (1–2 players) + auth + story progress |
| `Story` | `stories` | [`models/storySchema.js`](../../models/storySchema.js) | [story.md](./story.md) | One node of the branching visual-novel graph |
| `Minigame` | `minigames` | [`models/minigameSchema.js`](../../models/minigameSchema.js) | [minigame.md](./minigame.md) | Per-minigame config (timer, tries) |
| `MinigameSession` | `minigamesessions` | [`models/minigameSession.js`](../../models/minigameSession.js) | [minigame-session.md](./minigame-session.md) | One team's attempt at one minigame + its score |
| `AdminAudit` | `adminaudits` | [`adminAudit.js`](../../models/adminAudit.js) | [admin-audit.md](./admin-audit.md) | Admin operational state |
| `ModerationFlag` | `moderationflags` | [`moderationFlag.js`](../../models/moderationFlag.js) | [moderation-flag.md](./moderation-flag.md) | Admin operational state |
| `GameControl` | `gamecontrols` | [`gameControl.js`](../../models/gameControl.js) | [game-control.md](./game-control.md) | Admin operational state |

## Conventions across all models

- **ESM, one model per file**, `export default mongoose.model(...)`.
- **Server-authoritative fields are never accepted from a request body** —
  `password`, `role`, `currentStoryId`, `score`, `completed`, timing fields. See
  [`../../AGENTS.md`](../../AGENTS.md) → Non-Negotiables §1.
- Mongoose casts and default types differ from the planning docs in places; these
  docs describe the **code as written**, and call out where it diverges from
  [`../../../docs/SETUP-AND-PLAN.md`](../../../docs/SETUP-AND-PLAN.md).
