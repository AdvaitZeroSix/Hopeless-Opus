# Admin API and Account Extensions

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Contract for the first admin workspace; this document covers additions rather than every existing endpoint.
>
> **References — files this doc documents or depends on:**
> - Routes: `server/routes/adminRoutes.js`
> - Services: `server/services/adminService.js`
> - Auth: `server/middlewares/protect.js`
> - [Runbook](../server/docs/admin.md)
>
> **Change log:**
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Common contract

/api/admin requires a current access token and database role admin. Missing/revoked auth: 401; wrong role: 403; invalid/unknown payload fields: 400; missing records: 404; concurrent/stale updates: 409; generic unexpected error: 500; rate limit: 429. Reads never include credentials. Competitor reads exclude admins. page defaults to 1, limit to 20 (maximum 100). Reasons are trimmed, 3–1000 characters.

## 2. Reads

| GET path (under /api/admin) | Query/response |
|---|---|
| /teams | page, limit, search up to 100 chars, status all/flagged/blacklisted → teams,total,page,limit; all member registration fields, checkpoint, blacklist, forced-password-change and open-flag count |
| /teams/export | Same filters → formula-safe CSV attachment, one row/member, maximum 50,000 teams |
| /teams/:id | ObjectId → team, latest 100 flags, stored sessions |
| /analytics | registration/progress/blacklist/flag counts, checkpoint snapshot, game session/completion/median-wall-time summaries, availability, generatedAt |
| /flags | page,limit,status open/resolved/all → flags with team/member names,total,page,limit |
| /audit | page,limit → entries(actorName,action,target,reason,status,createdAt),total,page,limit |
| /nodes | nodes(storyId,label) from the bundled graph and control(paused,notice,revision) |

Phase completion, verified score, hints, active time and independent attempts are explicitly unavailable. Missing completion/duration data is null, not zero.

## 3. Writes

Every body includes reason. Competitor actions cannot target an admin account.

| Method/path (under /api/admin) | Body besides reason | Effect |
|---|---|---|
| POST /teams/:id/password | confirmedTeamId | Generate a shared random password, store its bcrypt hash, email both members, revoke sessions/recovery and require change |
| DELETE /teams/:id | confirmedTeamId | Permanently delete both-member account and related flags/sessions; retain audit |
| PATCH /teams/:id/story | storyId,expectedStoryId,confirmedTeamId | Move selected team to a valid bundled node; preserve points/inventory; revoke sessions; reject stale checkpoint/session |
| POST /teams/:id/flags | target team/teamLeader/player2 | Create open incident; 201; no penalty/access restriction |
| PATCH /flags/:id/resolve | — | Resolve open flag; reason becomes resolution; repeated resolve 409 |
| PATCH /teams/:id/blacklist | target,active boolean,confirmedTeamId | Apply/lift access restriction; revoke shared session; retain account/progress |
| PATCH /event | paused boolean,notice up to 240 chars,revision integer | Global availability; optimistic concurrency |

Confirmations must exactly match the Team ID. Checkpoint IDs are 1–50 characters and must exist in the bundled story graph. All writes are audited. Responses return message and updated flag/control where relevant, never passwords or hashes. Component/content edit and restore endpoints have been removed.

Password reset accepts no client password. Missing RESEND_API_KEY or EMAIL_FROM returns 503 EMAIL_NOT_CONFIGURED before changing anything. A completed database reset returns passwordChanged=true and delivery:[{email,status:accepted|failed}]. Email failures are explicit warning=true responses with a failed audit, because the password was already changed; accepted means provider acceptance, not confirmed inbox delivery. Retry generates another password. Deletion cleanup failure similarly returns warning=true after access has already been revoked.

## 4. Account/runtime extensions and schemas

User.mustChangePassword defaults false. While true, protected gameplay/admin calls return 403 PASSWORD_CHANGE_REQUIRED; /users/me and /users/change-password remain accessible. Change-password verifies the old password, changes it for both emails, clears forced-change and sessions/recovery tokens; sign in again. Tokens include member identity and preserve one active session/team. Individual blacklists block that email plus Team ID login; the other email remains usable. Protected calls check the current blacklist; ACCOUNT_BLACKLISTED marks restrictions, although revoked sessions can instead return 401.

GET /api/story/status returns paused,notice,revision without player data and is readable while paused. Story reads use bundled content. Pause returns 423 EVENT_PAUSED. Authenticated transitions require the exact saved checkpoint/current session. Public previews do not save progress or award scores.

Schemas: [User](../server/docs/models/user.md), [GameControl](../server/docs/models/game-control.md), [ModerationFlag](../server/docs/models/moderation-flag.md), [AdminAudit](../server/docs/models/admin-audit.md).
