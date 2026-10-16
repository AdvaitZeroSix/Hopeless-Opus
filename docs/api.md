# Admin API and Account Extensions

> **Author**: sashamakam
> **Date modified**: 2026-10-16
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
> - 2026-10-16 Prasang Motwani — opening Phase 3 admits the top 30 Phase 2 finishers to 3_1 and moves every other team still in Phase 2 to the losing branch 3_L1; `phase3Shift` gains `losing` and its documented shape is corrected to `{ready,losing}`.
> - 2026-10-13 sparrow7559 — make phase availability mutually exclusive (opening one phase closes the other two); Phase 1 → 2 now moves every team currently anywhere in Phase 1, not just those at its ending.
> - 2026-10-12 sparrow7559 — remove POST /api/admin/phases/shift; PATCH /api/admin/phases now shifts the qualifying cohort when `open:true` targets Phase 2 or 3.
> - 2026-10-12 sashamakam — require a current Phase 2 final checkpoint as well as top-30 rank/completion for Phase 3 shifting.
> - 2026-10-12 sashamakam — show separate live playing/final-node counts for each phase.
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — integrate the live game leaderboard into Teams scoring with global ranks and top-30 previews.
> - 2026-10-12 sashamakam — add a persisted all-phase testing override and read global controls fresh for Atlas/admin changes.
> - 2026-10-12 sashamakam — expose per-team minigame array records, completion time, hints and all saved game fields in Analytics.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — replace manual cohort actions with all-final-node Phase 1 shift and a top-30 Phase 3 placeholder.
> - 2026-10-07 sashamakam — add PATCH shared-password editing and actorEmail in audit responses.
> - 2026-10-07 sashamakam — return a one-time generated admin-reset password for manual sharing.
> - 2026-10-07 sashamakam — document the browser-only, sign-in-free admin testing preview.
> - 2026-10-07 sashamakam — share registration data and retain Phase 2 checkpoint/pillar behavior.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Common contract

/api/admin requires a current access token and database role admin. Missing/revoked auth: 401; wrong role: 403; invalid/unknown payload fields: 400; missing records: 404; concurrent/stale updates: 409; generic unexpected error: 500; rate limit: 429. Reads never include credentials. Competitor reads exclude admins. page defaults to 1, limit to 20 (maximum 100). Reasons are trimmed, 3–1000 characters.

The localhost development UI can run with `VITE_ADMIN_PREVIEW=true` using browser-only sample data. In that mode the client admin adapter performs no HTTP requests or database changes; password reset generates a sample password for the copy interface without changing real accounts or sending email. Production builds always use this authenticated API contract. See [client testing mode](../client/docs/admin.md#7-testing-without-sign-in).

## 2. Reads

| GET path (under /api/admin) | Query/response |
|---|---|
| /teams | page, limit, search up to 100 chars, status all/flagged/blacklisted → teams,total,page,limit; all member registration fields, checkpoint, blacklist, forced-password-change and open-flag count |
| /teams/export | Same filters → formula-safe CSV attachment, one row/member, maximum 50,000 teams |
| /teams/:id | ObjectId → team, latest 100 flags, stored sessions |
| /analytics | registration/progress/blacklist/flag counts, checkpoint snapshot, canonical game-array/completion/median-time/hint/score summaries, availability, generatedAt |
| /flags | page,limit,status open/resolved/all → flags with team/member names,total,page,limit |
| /audit | page,limit → entries(actorName,actorEmail,action,target,reason,status,createdAt),total,page,limit |
| /nodes | nodes(storyId,label) from the bundled graph and control(paused,notice,revision) |

Admin game analytics aggregates saved User.minigames records. The existing availability scoring/hints flags indicate recorded values exist, not independent verification of outcomes. Active time and per-attempt history remain unavailable; the admin Teams scoring view uses the live leaderboard. Phase completion is tracked separately through phase-access endpoints. Missing values remain null/absent; stored zeros are preserved.

## 3. Writes

Every body includes reason. Competitor actions cannot target an admin account.

| Method/path (under /api/admin) | Body besides reason | Effect |
|---|---|---|
| POST /teams/:id/password | confirmedTeamId | Generate a shared random password, store its bcrypt hash, return temporaryPassword once for manual sharing, revoke sessions/recovery and require change |
| PATCH /teams/:id/password | confirmedTeamId,currentPassword,newPassword | Replace a generated reset password with an admin-edited value; hash, revoke sessions/recovery, retain forced change; reject stale edits |
| DELETE /teams/:id | confirmedTeamId | Permanently delete both-member account and related flags/sessions; retain audit |
| PATCH /teams/:id/story | storyId,expectedStoryId,confirmedTeamId | Move selected team to a valid bundled node; preserve points/inventory; revoke sessions; reject stale checkpoint/session |
| POST /teams/:id/flags | target team/teamLeader/player2 | Create open incident; 201; no penalty/access restriction |
| PATCH /flags/:id/resolve | — | Resolve open flag; reason becomes resolution; repeated resolve 409 |
| PATCH /teams/:id/blacklist | target,active boolean,confirmedTeamId | Apply/lift access restriction; revoke shared session; retain account/progress |
| PATCH /event | paused boolean,notice up to 240 chars,revision integer | Global availability; optimistic concurrency |

Confirmations must exactly match the Team ID. Checkpoint IDs are 1–50 characters and must exist in the bundled story graph. All writes are audited. Responses return message and updated flag/control where relevant. Only a successful generated-password reset response includes the new plaintext temporaryPassword; hashes are never returned. Component/content edit and restore endpoints have been removed.

POST password reset generates a password and requires no email configuration. PATCH /teams/:id/password edits a pending reset using currentPassword and newPassword (at least 8 characters, at most 72 UTF-8 bytes) plus confirmedTeamId and reason. It accepts edits only while mustChangePassword is true and currentPassword matches the stored hash; stale edits return 409. The edited password is hashed, sessions/recovery tokens are revoked, and forced change remains. PATCH returns message/passwordChanged with Cache-Control: no-store and no plaintext password. The client updates its copyable value only after success. Neither input password is included in the response or audit. A completed database reset returns `{message,passwordChanged:true,temporaryPassword}` with `Cache-Control: no-store`. The server generates the password; only its bcrypt hash is stored. The administrator copies the one-time value from the confirmation dialog and sends it manually to both players. No email is sent automatically. Subsequent reads never return the generated password, and audits omit both the secret and its hash. Repeating the reset rotates the password again. Deletion cleanup failure returns warning=true after access has already been revoked.

## 4. Account/runtime extensions and schemas

User.mustChangePassword defaults false. While true, protected gameplay/admin calls return 403 PASSWORD_CHANGE_REQUIRED; /users/me and /users/change-password remain accessible. Change-password verifies the old password, changes it for both emails, clears forced-change and sessions/recovery tokens; sign in again. Tokens include member identity and preserve one active session/team. Individual blacklists block that email plus Team ID login; the other email remains usable. Protected calls check the current blacklist; ACCOUNT_BLACKLISTED marks restrictions, although revoked sessions can instead return 401.

GET /api/story/status returns paused,notice,revision without player data and is readable while paused. Story lookup and /admin/nodes include all three bundled phase graphs; authenticated gameplay still gates Phase 3 release. Phase 2 2_MG* branches and inventory-based remaining-pillar choices are preserved. Pause returns 423 EVENT_PAUSED. Authenticated transitions require the exact saved checkpoint/current session and write milestone inventory with the checkpoint. Public previews do not save progress or award scores.

Schemas: [User](../server/docs/models/user.md), [GameControl](../server/docs/models/game-control.md), [ModerationFlag](../server/docs/models/moderation-flag.md), [AdminAudit](../server/docs/models/admin-audit.md).

AdminAudit.actorEmail is a required email snapshot for new writes, derived from the authenticated member (leader email for Team ID sign-in). The client cannot supply it. GET /admin/audit returns actorEmail; historical records created before this field have no email and the UI displays Not recorded. Emails are not reconstructed from current profiles.

## Phase access (2026-10-08)

User schema adds server-only `phaseAccess.2`/`.3` booleans (false), `phaseAccessRevision` (number, min 0, default 0), and `phaseCompletion.1`/`.2` dates (unset until completion). GameControl adds fixed `phases.1.open` (true), `.2.open`/`.3.open` (false); the shared revision protects both pause and phase release edits.

All `/api/admin` routes require admin authentication. Unknown fields are rejected. Mutations require a trimmed reason of 3–1000 characters.

| Route | Request / response |
|---|---|
| GET `/api/admin/phases` | `{revision,paused,phases:[{phase,day,startNode,endNode,contentAvailable,open,teamsHere,finished,selected,eligible,waiting}]}` |
| GET `/api/admin/phases/teams` | `phase` 2/3; `search` max100; `filter` all/ready/selected; page/limit. Returns safe team fields plus `access:{currentPhase,phase,atBoundary,selected,eligible,open,contentAvailable,allowed,reason,message,currentStoryId}` |
| PATCH `/api/admin/phases` | `{phase:1..3,open:boolean,revision,reason}`; manual release; only one phase is ever open at a time, so `open:true` also closes the other two, and for phase 2/3 shifts the qualifying cohort in — see **Phase shifts**; 409 on stale global revision, 400 if opening unavailable content |
| PATCH `/api/admin/teams/:id/phase` | `{phase:2..3,selected:boolean,revision,confirmedTeamId,reason}`; 400 if selecting an unfinished team or unavailable phase, 409 on stale team revision/checkpoint |
| GET `/api/story/phase-access` | Authenticated team only; `access` status above plus global revision/paused; no-store; may be read while event paused |

At Phase 1 ending 55, story progression requires Phase 2 selection and opening. At Phase 2 endings 2_519a, 2_520c, 2_520d and 2_521b, Phase 3 entry requires selection and an opened gate; the Phase 3 shift moves the top-30 qualifiers directly to 3_1 and every other team still in Phase 2 to the losing branch 3_L1. Reading/advancing a current Phase 2 node also requires its team selection and opening, so manual checkpoint edits cannot bypass the phase gate. Rejected authenticated story requests return 423 with code PHASE_LOCKED. Existing public story previews never persist progress or change qualification. Completion timestamps are saved atomically with authenticated checkpoint advancement; exact ending checkpoints also qualify for admin selection. Closing gates preserves checkpoint, points and inventory. The installed Phase 3 graph is available through the same team-selection and phase-opening controls; the cohort shift qualifies against the live leaderboard. No automatic daily cutoff or scheduled release is implemented.

### Phase shifts

Only one phase is ever open at a time. Opening a phase — PATCH `/api/admin/phases` with `{phase,open:true,revision,reason}` — closes the other two in the same update, and for Phase 2/3 also shifts the qualifying cohort from the preceding phase into this phase's starting node, in the same action. There is no separate shift endpoint; no team list or checkpoint is accepted, and unknown fields return 400. Opening Phase 2 selects every user team currently anywhere in Phase 1 — not only those at its final node 55 — opens Phase 2, closes Phases 1 and 3, and moves their shared checkpoint to 2_1001; because Phase 1 closes in the same action, no team is left playing Phase 1 afterward. Teams already inside Phase 2 or 3 are unchanged. Points, inventory and sessions are preserved; Phase 1 completion is recorded if absent. For opening Phase 2 or 3: paused events return 423, stale revisions return 409, and no qualifying teams is a harmless no-op — the phase still opens (and the other two still close), with `changed:0`. Opening Phase 3 ranks Phase 2 finishers — teams at a terminal Phase 2 checkpoint or already on the main Phase 3 story — by points descending, registration ascending, then account ID ascending for ties, and moves the top 30 to 3_1. Finishing is applied before the cut, so a lower-ranked finisher takes the slot of an unfinished leader. Every other team still anywhere in Phase 2 (unfinished, or a finisher below the cut) moves to the losing branch 3_L1; losing-branch teams never hold a slot. Teams in Phase 1 or already in Phase 3 are not moved. Opening Phase 3 grants phaseAccess.3 to both cohorts and records missing Phase 2 completion timestamps for the top-30 cohort. The response includes `changed` (moved to 3_1), `losing` (moved to 3_L1), `skipped` and `interrupted`. Scores, inventory, minigame records and sessions are preserved. Rankings are recomputed at confirmation. Each selected update compares checkpoint, points, registration date and selection revision; concurrent changes are skipped. The audit records the top-30 snapshot, losing-branch totals (each losing batch also has its own `phase.shift-batch` audit), moved/skipped teams, admin email, destination and totals. Pause or global-revision changes interrupt the loop. Individual updates are atomic; the cohort is not a transaction. Opening Phase 2 or 3 is rejected while all-phase testing mode is active.

Response for a Phase 2/3 open: `{message,changed:number,skipped:number,interrupted:boolean}`. The cohort is evaluated across all searches/pages in bounded 200-team batches, with no total-count cap; team IDs beyond the highest existing ID captured at shift start are excluded. Atomic per-team updates compare the checkpoint and selection revision. Concurrently changed teams are skipped. Global changes between batches interrupt further movement and are reported. This is not a transaction across all teams; partial writes may remain after failures. Audit `phase.release` (target `global/phase-2` or `global/phase-3`) records totals/direction; `phase.shift-batch` records affected team IDs and checkpoints; both include authenticated actorEmail.

### Staging minigame scoring integration

The shared Express app retains `/api/minigames` routes: POST `/start`, `/hint`, `/retry-reset`, `/skip`, `/complete` and GET `/status/:minigameId`. All require current authentication and apply blacklist, forced-password-change, event-pause and current-phase admission checks. Pause returns EVENT_PAUSED (423); disallowed phases return PHASE_LOCKED (423). Staging scoring behavior and embedded User.minigames records are retained; their records are exposed in admin Analytics; top-30 qualification remains pending.

Missing saved story IDs recover to 01a through the authenticated current-story endpoint, retaining points, inventory, minigame history and phase selection/completion. Recovery checks event/Phase 1 access and compares the checkpoint, session and selection revision before writing; it cannot overwrite a concurrent admin move. The client surfaces authenticated failures instead of falling back to public previews.

## Per-game team analytics

GET `/api/admin/analytics/games/:gameId` requires current admin authentication. The game ID is 1–50 letters/digits/underscores; query fields are search (max 100 characters, literal matching of Team ID, player name or delegate ID), page (default 1) and limit (default 20, maximum 100). Unknown query fields are rejected. Response: `{gameId,teams:[{userId,teamId,teamLeader:{name,delegateId},player2:{name,delegateId},recordIndex,record,completionSeconds}],total,page,limit}` with no-store. The full game subdocument is returned as record; no account passwords, session/recovery tokens or unrelated registration fields are returned. Records come from User.minigames and staff accounts are excluded. Duplicate game entries remain separate rows, ordered by Team ID, account ID and array position.

Summary `/analytics` groups story/scoring ID aliases, including MG1BD → MG1B and phase prefixes, under canonical game IDs and retains storyIds for checkpoint mapping. Games with saved records outside the story/rule catalog also appear. Each summary includes currentlyHere, recordedSessions (saved array entries), teamsRecorded (unique teams), completed, medianWallSeconds, totalHints and totalScore. Completion time/median use saved timeTakenSeconds for completed non-skipped records only, rejecting missing/negative/non-numeric values. No timestamps are substituted for missing stored durations. Stored scores/hints/retries are reports of saved data, not independently verified gameplay claims. Old MinigameSession documents are no longer an analytics data source. Per-game aggregates and totals describe saved records, not a per-attempt timeline. No schema or scoring rule changes are made.

## All-phase testing mode and Atlas

PATCH `/api/admin/phases/testing` is admin-only and accepts `{enabled:boolean,revision:integer,reason:string}`. Validation rejects unknown fields, stale revisions return 409, and successful changes atomically set GameControl.testingAllPhasesOpen and increment the shared revision. The `phase.testing-mode` audit entry stores before/after state and actorEmail. GET `/api/admin/phases` includes testingAllPhasesOpen; phase/team status reflects effective opening and selection.

When the persisted Boolean is true, every player team and new registration can access Phases 1, 2 and 3 without per-team selection or prior completion. Bundled content must still exist. Phase 3 uses its installed graph and starts at 3_1; normal entry uses selection and the opened gate, with leaderboard qualification in the cohort shift. Original `phases.*.open`, User.phaseAccess, completion timestamps, inventory, scores, sessions and checkpoints are preserved. False/missing restores normal rules. Opening phases does not teleport players. Pause, blacklist, forced password change and normal authentication remain enforced.

For a direct Atlas change, edit collection `gamecontrols`, document `_id: "global"`, and set `testingAllPhasesOpen` to the Boolean true (not the string "true"). Set it false to restore normal access. If the singleton does not exist, insert `{_id:"global",testingAllPhasesOpen:true,revision:0}`; missing normal gate fields use their defaults. The updated game backend must connect to this same database. Global controls are read fresh per backend request, so no restart is required; browser phase polling sees the change on its next poll (players every five seconds, admins every ten). Direct database edits are not application-audited; use the admin UI when an audit trail is required. Increment revision as part of a direct edit when coordinating with pending admin confirmations.

`node --test tests/phase-testing.test.js` covers admin-only writes, validation, stale revisions, email audits, all phase reads, Phase 2 → Phase 3 advancement, Phase 3 scoring, new registrations, unchanged team records, normal restoration, direct database changes and retained pause/blacklist restrictions.

## Admin leaderboard

GET `/api/admin/leaderboard` requires admin authentication and returns no-store `{teams,total,page,limit}`. Query: `search` (literal, maximum 100 characters), `page` (default 1), `limit` (default 20, maximum 100); unknown fields reject. Team rows: `_id`, `teamId`, `teamLeader`/`player2` names and delegate IDs, `rank`, `points`, `top30`, `hintsUsed`, `gamesCompleted`. Ranking uses the shared public leaderboard ordering: points descending, registration ascending, account ID ascending for exact ties. Search/pagination preserve global ranks. Staff excluded; blacklisted teams included to match public standings. Scores are stored points, not a sum recomputed from game records. Top 30 is a preview, not Phase 3 access.

GET `/api/admin/phases` also returns `phase3Shift:{ready,losing}`: `ready` is how many of the top 30 Phase 2 finishers are waiting at a Phase 2 ending and would move to 3_1, and `losing` is how many other teams still in Phase 2 would move to the losing branch 3_L1. Neither is affected by directory search or pagination. It is a read-only preview; confirmation recomputes the cohort.

Phase cards use `/api/admin/phases` fields `inProgress` and `atEnding`. Both count regular teams by their current checkpoint in the bundled phase graph. `inProgress` excludes terminal checkpoints; `atEnding` includes all valid endings for that phase (55 for Phase 1, each branch ending for Phases 2 and 3). Stored completion timestamps and teams now in a later phase do not count as currently at the ending. Unknown checkpoints and staff are excluded. Historical `finished`, `teamsHere`, and preceding-phase `waiting` fields retain their existing meaning; shifts and qualification rules are unchanged. Counts refresh with the existing ten-second poll and dashboard Refresh button.

A previous Phase 2 completion timestamp alone never qualifies a team for the Phase 3 shift: its current checkpoint must be one of Phase 2’s valid terminal nodes. Reaching a terminal checkpoint establishes completion; missing legacy timestamps are recorded during the shift. Only two team-eligibility conditions are evaluated on the server: current Phase 2 ending and global scoreboard rank 1–30. No separate completion timestamp, minimum score, minigame-win count or prior phase-selection flag is required.
