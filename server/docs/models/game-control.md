# GameControl Model

> **Author**: sashamakam
> **Date modified**: 2026-10-12
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Server-owned admin operational records.
>
> **References — files this doc documents or depends on:**
> - Model: `server/models/gameControl.js`
> - Service: `server/services/adminService.js`
> - [Feature](../admin.md)
>
> **Change log:**
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — add a persisted all-phase testing override and read global controls fresh for Atlas/admin changes.
> - 2026-10-08 sashamakam — add manual phase release, per-team qualification and saved phase-ending gates.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Overview

All operational state is written through admin-authorized services.

## 2. Fields

| Field | Type/default/constraints | Purpose |
|---|---|---|
| _id | String, default global | Unique singleton |
| testingAllPhasesOpen | Boolean, false | Effective access to all bundled phases for every player team; preserves individual gates/selections |
| paused | Boolean, false | Progression gate |
| notice | String, empty, max240 | Player-facing pause message |
| phases.1.open | Boolean, true | Phase 1 progression availability |
| phases.2.open | Boolean, false | Phase 2 manual release for selected teams |
| phases.3.open | Boolean, false | Phase 3 gate, opened by confirmed leaderboard shift or admin release |
| revision | Number, 0, minimum0 | Integer boundary; compare/increment atomically |
| createdAt,updatedAt | Date | Mongoose timestamps |

## 3. Indexes, relationships and rules

Only the implicit unique _id index. Reads use defaults before the first write. Stale revision writes return 409. Admin changes are authorized and audited through the availability APIs. Direct Atlas edits to the Boolean testing flag are also read on the next backend request; external database edits do not create an application audit entry. Story nodes stay in the bundled graph; a team’s editable checkpoint lives in User.currentStoryId. No content overrides are stored by this version. Old first-version preview overrides are obsolete and can be unset manually.

Collection: `gamecontrols`, singleton `_id: "global"`. `testingAllPhasesOpen: true` opens all installed phases for all player teams, including newly registered teams. False or an absent field uses normal phase gates. This override does not modify User.phaseAccess or phaseCompletion, phase opening flags, scores, inventory, sessions or checkpoints. Pause, blacklist and password-change/auth restrictions continue to apply.
