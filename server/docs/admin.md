# Admin Operations

> **Author**: sashamakam
> **Date modified**: 2026-10-16
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Protected admin services, recovery, moderation and runtime story controls.
>
> **References — files this doc documents or depends on:**
> - App/routes: `server/app.js`, `server/routes/adminRoutes.js`
> - Controller/service: `server/controllers/adminController.js`, `server/services/adminService.js`
> - Runtime/access: `server/services/{storyContent,accountAccess}.js`
> - Tests: `server/tests/{admin,registration}.test.js`
> - [API](../../docs/api.md)
>
> **Change log:**
> - 2026-10-16 Prasang Motwani — Phase 3 shift admits the top 30 Phase 2 finishers to 3_1 and moves every other team still in Phase 2 to the losing branch 3_L1.
> - 2026-10-13 sparrow7559 — Phase 3 shift ranks only Phase 2 finishers before the top-30 cut, so lower-ranked finishers take the slots of unfinished leaders.
> - 2026-10-12 sashamakam — require a current Phase 2 final checkpoint as well as top-30 rank/completion for Phase 3 shifting.
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — integrate the live game leaderboard into Teams scoring with global ranks and top-30 previews.
> - 2026-10-12 sashamakam — add a persisted all-phase testing override and read global controls fresh for Atlas/admin changes.
> - 2026-10-12 sashamakam — expose per-team minigame array records, completion time, hints and all saved game fields in Analytics.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — replace manual cohort actions with all-final-node Phase 1 shift and a top-30 Phase 3 placeholder.
> - 2026-10-08 sashamakam — add individual/all-team bulk controls and immediate next-phase movement.
> - 2026-10-08 sashamakam — add manual phase release, per-team qualification and saved phase-ending gates.
> - 2026-10-07 sashamakam — support editing reset passwords with stale-write protection and snapshot the acting admin email.
> - 2026-10-07 sashamakam — replace email delivery with one-time plaintext response for manual handoff.
> - 2026-10-07 sashamakam — preserve Phase 2 pillars and minigame branches when sharing the game backend.
> - 2026-10-07 sashamakam — verify registration visibility and document live deployment settings.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Architecture

Routes enforce protect/restrictTo(admin), strict Zod boundaries and a 180-request/minute limiter before controller calls. Controllers only marshal HTTP; services own operational logic. Async errors use AppError and a generic global handler. Listings/details use safe projections. app.js exports Express without listening/connecting; server.js uses the existing database connection and starts it.

Fixed blacklist state is embedded in User. Unbounded flag/audit history is referenced in separate collections. JWT member identity and current database restrictions are checked at login, refresh and every protected request. Older JWTs without a member claim are ambiguous Team ID tokens and cannot bypass a member blacklist. mustChangePassword allows only /users/me and /users/change-password until changed; refresh/logout remain reachable. Public auth responses strip password, sessionId and recovery-token fields.

## 2. Team recovery, deletion and checkpoints

POST /teams/:id/password generates a 24-character random shared password on the server after exact Team ID confirmation. Store only its bcrypt hash; revoke sessions/recovery tokens and require a change. The authenticated admin response returns `{message,passwordChanged:true,temporaryPassword}` once with `Cache-Control: no-store`. The client displays the value with Copy password for manual handoff to both members, then discards it when the dialog closes. There is no email send or email-configuration prerequisite for admin resets. No password/hash is stored in audits or exposed by later read endpoints. Resetting again produces a different password.

PATCH /teams/:id/password lets the admin edit the password in the active reset dialog. Require confirmedTeamId, reason, currentPassword and newPassword. New passwords must have at least 8 characters and at most 72 UTF-8 bytes. Check mustChangePassword and compare the currently displayed password against the stored hash, then conditionally replace that hash to reject concurrent resets/edits. Revoke sessions and recovery tokens, retain mustChangePassword and return only message/passwordChanged with no-store. Audit password.set with redacted state. No secrets or hashes are recorded.

DELETE /teams/:id confirms the exact Team ID and only targets role=user. Delete the account immediately, then related ModerationFlag and MinigameSession records. Both emails lose access; progress is part of the deleted account. Audit history is retained. Cleanup uses separate operations, not a transaction: a failure leaves the account deleted and reports incomplete cleanup for an operator to review using the audited userId.

PATCH /teams/:id/story validates a bundled storyId, expectedStoryId and exact Team ID. A conditional update matches the current node/session to reject concurrent progress. Update only currentStoryId and sessionId; preserve points, inventory and stored session history. Both members sign in again, preventing an already-open attempt from overwriting the moved checkpoint. No role, score or graph changes are accepted. GET /nodes supplies valid IDs and read-only labels.

GameControl holds only pause, notice and revision. Availability writes compare/increment revision; stale writes return 409. Pause returns 423 from private/public story reads/advances; status stays readable. Story reads/sync use bundled content without overrides. Prior preview GameControl.overrides data is obsolete and may be unset manually; no content-edit/restore API remains.

The catalog includes both storyreal.json and storyphase2.json. Phase 2 `2_MG*` nodes retain success/failure branches. Pillar milestone inventory and dynamic choices preserve the staging game behavior; authenticated advancement writes the checkpoint and inventory together under the same checkpoint/session condition. Admin checkpoint moves preserve inventory rather than simulating completion of skipped milestones. Analytics includes Phase 2 minigame rows but does not infer phase completion from a current node.

## 3. Audit semantics

Create a pending intent before each dashboard mutation. Record completed with safe after-state on success, failed for mutation errors. Process interruption may leave a pending entry for an action that already applied: investigate before retrying. This is not a distributed transaction. Never record passwords, hashes or tokens. Actor name and actorEmail snapshot the signed-in member; Team ID login uses the leader name/email. Changing an admin profile later does not rewrite historical attribution. Older entries without an email show Not recorded. Records are retained without TTL.

## 4. Administrator provisioning

Admin resets do not need Resend settings. The existing player forgot-password email flow still uses RESEND_API_KEY separately.

Use a dedicated registered staff team account. Registration cannot grant roles. From server/ with the intended environment configured:

```sh
node scripts/promote-admin.mjs STAFF_TEAM_ID --confirm
```

This grants admin access to both staff emails and ends existing sessions. Sign in again at /login to reach /admin. Do not promote a competing team. The script is an operator action, not a dashboard role-management feature.

## 5. Tests and limitations

npm test uses Node's test runner, a fresh MongoMemoryServer and actual HTTP endpoints. Tests never connect to environment MONGO_URI; they need local-listener permission and may download a MongoDB binary initially. mongodb-memory-server is dev-only. Zod validates admin requests.

No score/hint/active-time/attempt/phase events are invented. The current minigame outcome remains a client-reported boolean; no score is issued here and the dashboard does not validate puzzle solutions. Integrate verifiable outcomes before authoritative scoring. Individual timers continue during pause. Availability changes reload open games on their next status poll. Full client lint still fails in unchanged files. The server dependency audit reports five advisories that need review before deployment.

## 6. Live deployment

Deploy this server version to the existing game's backend. Registration and admin import the same User model and share the process's Mongoose connection. Keep the live `MONGO_URI`, including its database name, and `JWT_SECRET` in the hosting provider's secret settings. Do not substitute the local preview URI or run sample-data scripts against the live database. Existing team records require no copying or reseeding.

Install from `server/` with `npm ci --omit=dev`, then use `npm start` with `NODE_ENV=production` and the provider's `PORT`. Set `CORS_ORIGINS` to the actual frontend origin, plus any other approved game origin. Put the game origin first because player recovery emails use it for the login link. Admin resets require no email provider; copy the generated password and share it manually. Store secrets only on the server. The operator provisioning command in section 4 must run against this same configured backend environment using a dedicated staff Team ID.

Deploy the client with `VITE_ADMIN_PREVIEW=false` and the same backend origin used by the game. For same-origin hosting, leave `VITE_API_URL` empty and proxy `/api` to Express; configure the static host to serve `index.html` for `/admin`, `/login`, `/register`, `/play` and `/change-password`. Keep frontend and API under the same site (for example, the game domain and its `api` subdomain): refresh cookies currently use `SameSite=Strict`, so unrelated hosting domains would require an auth-cookie design change beyond setting CORS.

Verify `/api/health`, sign in as the dedicated staff account, and check the existing live team records. Exercise registration on staging first: submit the game registration form with two distinct member emails, then confirm both appear in the admin directory and the player/team counts increase. `npm test` covers this exact registration-to-admin HTTP flow in an isolated temporary MongoDB database; it never connects to the live URI or sends actual emails. No live deployment is implied by a successful local test.

## Phase admission controls

See [phase-access.md](./phase-access.md). The Phase access tab provides a transition dropdown. Phase 1 → Phase 2 opens the target gate and moves all user teams saved at 55 to 2_1001, preserving points, inventory and sessions. Admin confirmations require a reason and current global revision; paused events reject shifting. The server computes the cohort and logs bounded batches with the admin email. Player pages detect new saved checkpoints on their next access poll. Phase 2 → Phase 3 admits the top 30 among teams that finished Phase 2, ordered by points descending, registration ascending, then account ID ascending for ties, to 3_1. A finisher is a team at a terminal Phase 2 checkpoint or already on the main Phase 3 story. The server filters to finishers first and then takes the top 30, so a finisher ranked 31st globally gets in when a team above it hasn't finished. Teams already on the main Phase 3 story keep their slots, so reopening Phase 3 does not admit a further 30. Every other team still anywhere in Phase 2 — unfinished, or a finisher below the cut — moves to the losing branch 3_L1 in audited batches; losing-branch teams never hold a slot. Teams in Phase 1 or already in Phase 3 are not moved. A confirmed shift opens Phase 3, grants phaseAccess.3 to both cohorts and records missing Phase 2 completion timestamps for the top-30 cohort. Scores, inventory, minigame records and sessions are preserved. Per-day open/close controls and progress filters remain available. Run `node --test tests/phase-access.test.js` for isolated MongoDB/API coverage, including more than 1,000 waiting teams.

## Per-game team analytics

GET `/api/admin/analytics/games/:gameId` requires current admin authentication. The game ID is 1–50 letters/digits/underscores; query fields are search (max 100 characters, literal matching of Team ID, player name or delegate ID), page (default 1) and limit (default 20, maximum 100). Unknown query fields are rejected. Response: `{gameId,teams:[{userId,teamId,teamLeader:{name,delegateId},player2:{name,delegateId},recordIndex,record,completionSeconds}],total,page,limit}` with no-store. The full game subdocument is returned as record; no account passwords, session/recovery tokens or unrelated registration fields are returned. Records come from User.minigames and staff accounts are excluded. Duplicate game entries remain separate rows, ordered by Team ID, account ID and array position.

Summary `/analytics` groups story/scoring ID aliases under canonical game IDs and retains storyIds for checkpoint mapping. Games with saved records outside the story/rule catalog also appear. Each summary includes currentlyHere, recordedSessions (saved array entries), teamsRecorded (unique teams), completed, medianWallSeconds, totalHints and totalScore. Completion time/median use saved timeTakenSeconds for completed non-skipped records only, rejecting missing/negative/non-numeric values. No timestamps are substituted for missing stored durations. Stored scores/hints/retries are reports of saved data, not independently verified gameplay claims. Old MinigameSession documents are no longer an analytics data source. Per-game aggregates and totals describe saved records, not a per-attempt timeline. No schema or scoring rule changes are made.

## All-phase testing mode and Atlas

PATCH `/api/admin/phases/testing` is admin-only and accepts `{enabled:boolean,revision:integer,reason:string}`. Validation rejects unknown fields, stale revisions return 409, and successful changes atomically set GameControl.testingAllPhasesOpen and increment the shared revision. The `phase.testing-mode` audit entry stores before/after state and actorEmail. GET `/api/admin/phases` includes testingAllPhasesOpen; phase/team status reflects effective opening and selection.

When the persisted Boolean is true, every player team and new registration can access Phases 1, 2 and 3 without per-team selection or prior completion. Bundled content must still exist. Phase 3 uses its installed graph and starts at 3_1; normal entry uses selection and the opened gate, with leaderboard qualification in the cohort shift. Original `phases.*.open`, User.phaseAccess, completion timestamps, inventory, scores, sessions and checkpoints are preserved. False/missing restores normal rules. Opening phases does not teleport players. Pause, blacklist, forced password change and normal authentication remain enforced.

For a direct Atlas change, edit collection `gamecontrols`, document `_id: "global"`, and set `testingAllPhasesOpen` to the Boolean true (not the string "true"). Set it false to restore normal access. If the singleton does not exist, insert `{_id:"global",testingAllPhasesOpen:true,revision:0}`; missing normal gate fields use their defaults. The updated game backend must connect to this same database. Global controls are read fresh per backend request, so no restart is required; browser phase polling sees the change on its next poll (players every five seconds, admins every ten). Direct database edits are not application-audited; use the admin UI when an audit trail is required. Increment revision as part of a direct edit when coordinating with pending admin confirmations.

`node --test tests/phase-testing.test.js` covers admin-only writes, validation, stale revisions, email audits, all phase reads, Phase 2 → Phase 3 advancement, Phase 3 scoring, new registrations, unchanged team records, normal restoration, direct database changes and retained pause/blacklist restrictions.

## Live leaderboard

GET `/api/admin/leaderboard` is admin-only, no-store, with validated `search`, `page`, and `limit` (maximum 100). Shared sorting with the public leaderboard is points descending, registration ascending, then account ID ascending. Ranks are calculated before search/pagination; Top 30 is `rank <= 30`. Staff are excluded; moderation does not change leaderboard eligibility. Responses expose only names/delegate IDs, team ID, account ID, rank, stored points, summed hints and completed-record count. No credential/session/contact fields are returned. Phase 3 admission uses the separate confirmed top-30 shift. Tests: `server/tests/admin-leaderboard.test.js`.

A previous Phase 2 completion timestamp alone never qualifies a team for the Phase 3 shift: its current checkpoint must be one of Phase 2’s valid terminal nodes. Reaching a terminal checkpoint establishes completion; missing legacy timestamps are recorded during the shift. Only two team-eligibility conditions are evaluated on the server: current Phase 2 ending and global scoreboard rank 1–30. No separate completion timestamp, minimum score, minigame-win count or prior phase-selection flag is required.
