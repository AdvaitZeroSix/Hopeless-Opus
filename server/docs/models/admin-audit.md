# AdminAudit Model

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Server-owned admin operational records.
>
> **References — files this doc documents or depends on:**
> - Model: `server/models/adminAudit.js`
> - Service: `server/services/adminService.js`
> - [Feature](../admin.md)
>
> **Change log:**
> - 2026-10-07 sashamakam — store actorEmail from the authenticated admin for each new audit record.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Overview

All operational state is written through admin-authorized services.

## 2. Fields

| Field | Type/default/constraints | Purpose |
|---|---|---|
| actor | Required ObjectId → User | Authenticated staff account |
| actorName | Required String | Signed-in member name snapshot; leader fallback |
| actorEmail | Required String on new writes | Signed-in admin member email snapshot; leader fallback for Team ID sign-in |
| action | Required String | Server-chosen operation |
| target | Required String | Team/member,flag,global or section ID |
| reason | Required String, max1000 | Boundary min3 |
| status | String, default pending | pending/completed/failed |
| before,after | Mixed, absent | Safe server-built state only |
| createdAt,updatedAt | Date | Mongoose timestamps |

## 3. Indexes, relationships and rules

Implicit unique _id and {createdAt:-1}. Referenced independent history, no TTL. Created before mutations; pending may mean interrupted work. No passwords/hashes/tokens. Public users cannot read it.

Historical records predating actorEmail retain their original data. The UI labels the missing email Not recorded; no email is inferred or backfilled from a potentially changed profile. New audit writes always include an authenticated email snapshot, including password.set.
