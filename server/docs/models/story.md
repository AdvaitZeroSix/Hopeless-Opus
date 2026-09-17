# Story Model

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: Implemented (schema only — no controllers/services yet)
> **Classification**: backend data model reference
> **Summary**: One node of the branching visual-novel graph: the text to show,
> its background/music, whether it ends a level, and which node(s) come next.
>
> **References — files this doc documents or depends on:**
> - Model: [`server/models/storySchema.js`](../../models/storySchema.js)
> - Referenced by: [User](./user.md) (`currentStoryId` → `Story.storyID`)
> - Seed data (planned): `server/story/*.json` — see [`../../../docs/SETUP-AND-PLAN.md`](../../../docs/SETUP-AND-PLAN.md) §1.5
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version, documents `storySchema.js` as written.
> - 2026-09-17 sparrow7559 — documents the `MG*` minigame nodes now present in
>   `storyreal.json`, the terminal node `55`, and `check-story.mjs`.

---

## 1. Overview

The story is a directed graph of `Story` documents. A team sits on one node at a
time (`User.currentStoryId`); advancing means the server reads the current node,
validates the chosen edge, and writes the next `storyID` back to the team.

`mongoose.model("Story", StorySchema)` → collection `stories`. No `timestamps`.

## 2. Fields

| Field | Type | Required | Unique | Notes |
|---|---|---|---|---|
| `storyID` | String | yes | yes | Stable node ID (e.g. `"0001"`, the `User` default). The graph key |
| `text` | [String] | yes | — | Ordered lines/paragraphs shown at this node (typewriter render on the client) |
| `backgroundImg` | String | no | — | Asset URL/key for the node background |
| `backgroundMusic` | String | no | — | Asset URL/key for the node music |
| `nextID` | [String] | yes | — | IDs of the node(s) reachable from here. One entry = linear; many = a branch |
| `levelEnd` | Boolean | yes | — | `true` marks the node as the end of a level (triggers `/story/level-end` handling — scoring, minigame gating) |
| `choice` | [String] | no | — | Player-facing choice labels, index-aligned with `nextID`. Empty/absent when `nextID` has one entry |

## 3. Rules and gotchas

- **`choice` and `nextID` are parallel arrays.** `choice[i]` is the button label
  that leads to `nextID[i]`. A future validator should enforce
  `choice.length === 0 || choice.length === nextID.length`.
- **The client never picks the next `storyID` directly.** It sends the chosen
  index/label; the server maps it through `nextID` and writes
  `User.currentStoryId`. A request body must never set `currentStoryId`.
- **The graph ends with `nextID: []`.** `55` is the only such node; every other
  node must lead somewhere.
- **`MG*` nodes are minigame hand-offs, not scenes.** `nextID` is
  `[winBranch, loseBranch]` (one entry when the game has a single outcome), and
  `POST /api/story/level-end` picks between them on `success`. Their `text` is a
  placeholder — the client mounts the game instead of rendering them. The node
  leading into one has a single `nextID` and no `choice`: the game decides the
  branch, not the player. Node-to-game mapping lives in
  `client/src/minigames/registry.js` — see
  [`client/docs/pages/play-page.md`](../../../client/docs/pages/play-page.md).
- **`node server/story/check-story.mjs`** validates all of the above against
  `storyreal.json`; run it after editing the graph.
- `text`, `backgroundImg`, `backgroundMusic` are content — expected to come from
  `server/story/*.json` via the seed script, not hand-inserted in prod.
- No index on `nextID`; graph traversal is by `storyID` lookups (which are
  unique-indexed).
