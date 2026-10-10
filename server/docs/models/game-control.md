# GameControl Model

> **Author**: sashamakam
> **Date modified**: 2026-10-08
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
| paused | Boolean, false | Progression gate |
| notice | String, empty, max240 | Player-facing pause message |
| phases.1.open | Boolean, true | Phase 1 progression availability |
| phases.2.open | Boolean, false | Phase 2 manual release for selected teams |
| phases.3.open | Boolean, false | Reserved Phase 3 gate; cannot open without content |
| revision | Number, 0, minimum0 | Integer boundary; compare/increment atomically |
| createdAt,updatedAt | Date | Mongoose timestamps |

## 3. Indexes, relationships and rules

Only the implicit unique _id index. Reads use defaults before the first write. Stale revision writes return 409. All fields are server-managed through the admin availability API. Story nodes stay in the bundled graph; a team’s editable checkpoint lives in User.currentStoryId. No content overrides are stored by this version. Old first-version preview overrides are obsolete and can be unset manually.
