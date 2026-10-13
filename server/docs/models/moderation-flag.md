# ModerationFlag Model

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Server-owned admin operational records.
>
> **References — files this doc documents or depends on:**
> - Model: `server/models/moderationFlag.js`
> - Service: `server/services/adminService.js`
> - [Feature](../admin.md)
>
> **Change log:**
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Overview

All operational state is written through admin-authorized services.

## 2. Fields

| Field | Type/default/constraints | Purpose |
|---|---|---|
| user | Required ObjectId → User | Competing team |
| target | Required String | team/teamLeader/player2 |
| reason | Required String, max1000 | Incident detail; boundary min3 |
| status | String, default open | open/resolved |
| createdBy | Required ObjectId → User | Admin |
| resolvedBy | ObjectId → User, absent | Resolving admin |
| resolvedAt | Date, absent | Server resolution time |
| resolution | String, absent, max1000 | Required notes on resolve endpoint |
| createdAt,updatedAt | Date | Mongoose timestamps |

## 3. Indexes, relationships and rules

Implicit unique _id, {user:1,status:1} and {createdAt:-1}. Referenced unbounded history; no TTL. Selected member must be registered. Atomic open-status resolution rejects repeats. Flagging does not block access; resolution does not lift blacklists.

Confirmed team deletion removes flags referencing that team; the admin audit records remain.
