# Admin Dashboard

> **Author**: sashamakam
> **Date modified**: 2026-10-16
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: The protected /admin workspace for teams, analytics, operations and moderation.
>
> **References — files this doc documents or depends on:**
> - Route: `client/src/pages/AdminPage.jsx`
> - UI: `client/src/features/admin/{AdminDashboard,Panels,Shared}.jsx`
> - Local testing: `client/src/features/admin/{AdminPreview.jsx,previewMode.js,previewData.js}`
> - Queries/API: `client/src/features/admin/useAdminData.jsx` and `client/src/features/admin/api.js`
> - Auth: `client/src/context/AuthProvider.jsx`, `client/src/routes/ProtectedRoute.jsx`
> - [Admin contract](../../docs/api.md)
>
> **Change log:**
> - 2026-10-16 Prasang Motwani — Phase 3 card and confirmation copy describe the top-31 cut and the losing branch, and the card previews how many teams go to 3_L1.
> - 2026-10-13 sparrow7559 — Phase 3 shift ranks only Phase 2 finishers before the top-30 cut, so lower-ranked finishers take the slots of unfinished leaders.
> - 2026-10-13 sparrow7559 — make phase availability mutually exclusive (opening one phase closes the other two); switch the availability control from a dropdown to a toggle; Phase 1 → 2 now moves every team currently anywhere in Phase 1, not just those at its ending.
> - 2026-10-12 sparrow7559 — merge the Shift teams panel into each phase's availability dropdown; opening Phase 2 or 3 now shifts the qualifying cohort in the same action.
> - 2026-10-12 sashamakam — require a current Phase 2 final checkpoint as well as top-30 rank/completion for Phase 3 shifting.
> - 2026-10-12 sashamakam — show separate live playing/final-node counts for each phase.
> - 2026-10-12 sashamakam — redirect authenticated player accounts visiting /admin to the home page.
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — integrate the live game leaderboard into Teams scoring with global ranks and top-30 previews.
> - 2026-10-12 sashamakam — add a persisted all-phase testing override and read global controls fresh for Atlas/admin changes.
> - 2026-10-12 sashamakam — expose per-team minigame array records, completion time, hints and all saved game fields in Analytics.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — replace manual cohort actions with all-final-node Phase 1 shift and a top-30 Phase 3 placeholder.
> - 2026-10-08 sashamakam — add individual/all-team bulk controls and immediate next-phase movement.
> - 2026-10-08 sashamakam — add manual phase release, per-team qualification and saved phase-ending gates.
> - 2026-10-08 sashamakam — redesign the admin workspace with a light navigation rail, espresso overview header, compact statistics and clearer team actions; sign-in remains unchanged.
> - 2026-10-07 sashamakam — vintage brown design, editable generated passwords and admin email attribution in audit history.
> - 2026-10-07 sashamakam — add a searchable Teams scoring tab with live team details and explicit score, hint-penalty and rank placeholders.
> - 2026-10-07 sashamakam — clarify Generate & show password and retain the copy screen until explicitly dismissed.
> - 2026-10-07 sashamakam — replace emailed admin resets with one-time password display and manual copying.
> - 2026-10-07 sashamakam — open the local testing preview without sign-in using browser-only sample data.
> - 2026-10-07 sashamakam — move checkpoint progress, node changes and event availability into Story/Game.
> - 2026-10-07 sashamakam — refresh registered teams automatically and document the shared live backend setup.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Overview

Sign in at `/login` as a database account with role `admin`; administrators land at `/admin`. The route verifies `/users/me`, then redirects signed-in player accounts (`role: user`) visiting `/admin` to `/` with history replacement. It waits for identity loading and never shows the admin sign-in prompt for a verified player. Admins retain dashboard access; signed-out or invalid sessions retain the sign-in/restricted screen. Every backend admin endpoint independently enforces the role. There is no admin bypass. The page uses Tailwind theme tokens, Lucide, and a lazy route. TanStack Query is added for the repository's required cancellation, caching, refetch and mutation invalidation pattern through the existing single axios instance. AuthContext observes login, refresh, logout and cross-tab storage events.

## 2. Sections and interactions

| Section | Behavior |
|---|---|
| Overview | Team/player counts and the complete searchable, paginated registration directory: Team ID, names, delegate IDs, email, phone, institute, registration number, status, reset and delete actions; CSV export |
| Story/Game | Current checkpoint distribution and a searchable, paginated team-progress table with separate Team ID, players, saved node, section label/type and Change node action; event pause/resume |
| Phase access | Phase shift dropdown, per-day opening controls and team progress; Phase 3 top-31 leaderboard shift plus losing-branch routing |
| Analytics | Current checkpoints and stored-session metrics; explicit unavailable placeholders for phases, scoring, hints, attempts and active time |
| Teams scoring | Searchable, paginated live team/player directory with total score, hint penalties and rank marked Not implemented; team details and future minigame score breakdown |
| Incident flags | Team/leader/player2 flags, open/resolved lists and resolution notes |
| Blacklist | Apply/lift team/member restrictions; retain records and checkpoints |
| Audit log | Actor name and email, time in IST, action, target, reason and pending/completed/failed status |

Reset password and Delete team buttons are next to every Overview team. Story-node values and Change node actions are absent from the registration table and registration-detail dialog. Story/Game (`/admin#story`) owns checkpoint changes and event pause/resume. Progress shows saved positions and section descriptions/types, without inventing completion percentages or phase completion. There is no separate admin recovery or component-modification page. Search debounces 350ms and resets pagination. CSV follows registration filters and exports one row per registered member, with spreadsheet-formula escaping; exports over 50,000 teams need narrower filters. Native dialogs trap focus and support Escape. Every mutation needs a reason; reset/delete/checkpoint/blacklist requires the exact Team ID, and pause/resume requires PAUSE/RESUME. Confirmation precedes permanent deletion. Pending requests disable resubmission. Checkpoint editing selects an existing bundled node and submits the previously displayed node to reject stale changes. Moving a team ends its sessions; both members sign in again at the new checkpoint. Points and inventory are preserved. Deletion removes the team and its flags/game sessions; audit entries remain.

## 3. Shared credentials

Both emails authenticate one team password. Confirmed admin reset generates 18 cryptographically random bytes encoded as a 24-character password on the server, stores only its bcrypt hash, clears session/recovery tokens and sets `mustChangePassword`. The successful reset response returns `temporaryPassword` once under `Cache-Control: no-store`; the dialog shows it with a Copy password button for manual handoff to both members. Edit password opens an editable draft. Set password sends the current saved password and the edited value to the protected PATCH endpoint, which replaces its MongoDB hash after validating length and rejecting stale resets. Unsaved drafts cannot be copied; Cancel edit retains the saved value. After a successful save, Copy password uses the edited password. Validation/server errors keep the edit open. Minimum length is 8 characters, maximum 72 UTF-8 bytes; forced player password change remains. No email service or email configuration is used by admin resets. Closing the dialog clears the display; the generated password cannot be retrieved later. Another reset generates a different password. Generated and edited secrets remain only in the active dialog's component state and is removed from mutation-cache data; it is not stored in localStorage, directory/detail queries or audits. Clipboard failures allow manual selection/copying. Confirmation uses Generate & show password; the result opens a separate dialog titled Shared password ready with the Copy password button. Clicking the backdrop cannot dismiss this one-time result. If the API omits temporaryPassword, the dialog reports the missing result instead of silently returning to confirmation; another confirmed reset is needed if the previous password was already changed.

`/change-password` verifies the temporary password and changes it for both members, then returns to sign-in. The server accepts at least 8 characters and up to 72 UTF-8 bytes. One active session per team remains.

A member claim identifies which email signed in. Team blacklisting blocks both members. Member blacklisting blocks that email and ambiguous Team ID sign-in; the other member uses their own email. Blacklist changes revoke all existing shared sessions. Flags alone neither block access nor penalize scores. Leaderboard exclusion awaits scoring integration.

## 4. Analytics vision

Current checkpoints remain a snapshot, not cumulative phase completions. Counts exclude administrators. Minigame breakdown reads User.minigames, groups canonical game IDs across story aliases and shows recorded teams, completions, median completion time, total stored hints and score. View teams expands a searchable, paginated table with team/player/delegate IDs, saved completion time, hints, score, retries, lives and outcome. All stored fields expands every property of that game subdocument, including its ID, timer, start/end timestamps and completed/skipped/won flags. Distinct saved records remain separate rows. Zero and negative recorded values are retained; absent fields say Not recorded. Completion time uses timeTakenSeconds only for completed, non-skipped games with a valid non-negative number; running/skipped games do not create a completion time. A completed record with a saved zero-second duration displays zero. This is wall time including idle time, not active time. Data refreshes every 30 seconds and via the dashboard Refresh button. Games without saved records show an empty state, never synthetic player data.

Teams scoring (`/admin#scoring`) reads `/api/admin/leaderboard`, excludes staff, debounces searches, and refreshes every 30 seconds. It shows the global rank, Top 30 badge, Team ID, both players' names/delegate IDs, stored points, summed hints and completed game records. The shared backend sorts points descending, registration ascending, then account ID ascending for exact ties. Search and pagination apply after global ranking. Blacklisted teams remain in rankings, matching the public leaderboard. Top 30 is a preview, not admission or phase movement. Zero points are displayed as stored; hint-penalty amounts are not invented. Team IDs open the existing detail dialog.

Next: explicit phase entry/completion events; per-attempt IDs and server-verified outcomes; start/pause/resume/end timing; per-hint cost history; immutable server score calculations and moderation exclusions. Metrics should include coverage and collection start dates. Individual gameplay analytics need separate member-level tracking.

## 5. Shared game backend

Registration, gameplay and admin use the same axios instance and backend. `/users/register` creates a User document; `/admin/teams` reads that collection and `/admin/analytics` counts those records. No import or separate admin database is required. The visible directory and counts refetch every 30 seconds; the dashboard Refresh button fetches immediately. Search and filters still apply to newly registered teams.

For a live deployment, build this frontend alongside the game. Leave `VITE_API_URL` empty when the host proxies `/api` to the game server; otherwise set it to the existing game's backend origin (without `/api`). Set `VITE_ADMIN_PREVIEW=false` and rebuild. Vite variables are build-time settings. Configure the game server to use its existing MongoDB database and deploy the admin routes there; see [the server runbook](../../server/docs/admin.md#6-live-deployment). The local preview database contains synthetic teams and must remain separate from the live environment.

## 6. Limits and validation

- Component/content modification is removed. Checkpoint editing changes only the selected team’s currentStoryId; story IDs and branches in the bundled graph stay fixed.
- `/play` polls runtime status every 5 seconds. Pause immediately blocks server progression; existing minigame timers continue. An availability revision reloads the saved section and may restart unsaved local gameplay.
- Permanent team deletion is confirmed by exact Team ID. The account is deleted before related-record cleanup, so access ends immediately. A cleanup failure is explicitly reported for operator review; the deletion is not rolled back.
- Public direct minigame routes remain unsaved developer previews. Authenticated story failures never fall back to public progression.
- There is one admin role; viewer/moderator permissions are future scope. Provision a dedicated staff account using the server runbook.
- VITE_ADMIN_PREVIEW=true enables the sign-in-free UI testing mode only in Vite development on localhost/127.0.0.1/IPv6 loopback. It never authorizes backend requests. Leave false for real accounts.

Run the client build and focused ESLint. `cd server && npm test` exercises the real HTTP/database flows. Full-client lint has unrelated existing failures.

## 7. Testing without sign-in

Set `VITE_ADMIN_PREVIEW=true` in the local client environment and open `/admin` on the Vite development server using a loopback hostname. The admin route renders a scoped preview identity with no JWT, credentials or login request. The root identity query is disabled for this preview page, and admin reads, writes and CSV exports use a dynamically loaded browser sample-data adapter. Preview and API queries have separate cache keys. The sign-out control is hidden and the dashboard/dialogs clearly identify the sample mode.

Twelve synthetic teams support search, filters, progress, flags, blacklist, audit, deletion, checkpoint changes and event-status simulations. The node catalog reads the checked-in phase JSON. Password reset generates a clearly identified sample password to exercise the display and Copy button; it changes no real account or database. No preview action touches MongoDB, backend authorization, real teams or game state. Changes exist only in the current page's memory and reset on a full reload; dashboard Refresh retains the sample edits.

The development check disables this path in every production build, even if VITE_ADMIN_PREVIEW=true is set accidentally. The ProtectedRoute and real admin API authorization remain the production path. `/play` and other account pages keep their existing authentication behavior.

## 8. Visual design and audit attribution

The admin workspace uses a light archival navigation rail, an espresso overview header with working Story/Game and Analytics shortcuts, serif headings, grouped navigation and a shared statistics strip. The team directory aligns each member across contact and registration columns and emphasizes Reset password above secondary delete/flag/blacklist actions. Scoped styles live in admin-theme.css and use vintage brown/parchment theme tokens. Sign-in styling is unchanged. Gameplay styling is unaffected. Tables scroll within their panels on small screens and the sidebar uses mobile navigation. New audit entries show separate Admin and Admin email columns, supplied by the authenticated backend snapshot. Historical entries without emails show Not recorded rather than guessing. Password values and hashes are never displayed in audit history.

## Phase access (`/admin#phases`)

Phase 1 starts open for all registered teams. Phases 2 and 3 start closed. Each phase card has its own availability toggle switch; there is no separate shift button. Only one phase is ever open at a time — switching a phase on turns the other two off in the same action, and for Phase 2/3 also moves the qualifying cohort from the preceding phase into this phase's starting node. Switching a phase off (without switching another on) is a plain availability flip with no cohort move and no effect on the other phases. Each card shows how many teams will move in when it is switched on. The toggle is disabled while all-phase testing mode is active, or (for Phase 2/3) while the event is paused.

Opening Phase 2 moves every team currently anywhere in Phase 1 — not just those at node 55 — to 2_1001, across every page and search, and closes Phases 1 and 3. Because Phase 1 closes in the same action, no team is left playing Phase 1 afterward; a team mid-Phase-1 is swept along with everyone at the ending. Both members share the new checkpoint. Teams already in Phase 2 or 3 stay at their saved node. Points, inventory and sessions are preserved. The player refreshes its saved checkpoint through the five-second access poll; admin progress refreshes every ten seconds.

Opening Phase 3 admits the top 31 among teams that finished Phase 2, ordered by points descending, registration ascending, then account ID ascending for ties, to 3_1. A finisher is a team at a terminal Phase 2 checkpoint or already on the main Phase 3 story. The server filters to finishers first and then takes the top 31, so a finisher ranked 32nd globally gets in when a team above it hasn't finished; teams already on the main Phase 3 story keep their slots, so reopening Phase 3 admits nobody new. Every other team still in Phase 2 (unfinished, or a finisher below the cut) moves to the losing branch 3_L1 and keeps playing; the Phase 3 card previews that count alongside the top-31 count. This admission rule is unaffected by the mutual-exclusivity switch, which only controls which phases are open. Opening Phase 3 grants phaseAccess.3 to both cohorts and records missing Phase 2 completion timestamps for the top-31 cohort. Scores, inventory, minigame records and sessions are preserved.

Rankings are recomputed at confirmation, so the eligible count shown on the card can change as scores change before the admin opens it. Each selected update compares checkpoint, points, registration date and selection revision; concurrent changes are skipped. The audit records the top-31 finisher snapshot, moved/skipped teams, losing-branch totals, admin email, destination and totals. Pause or global-revision changes interrupt the loop. Individual updates are atomic; the cohort is not a transaction. No eligible teams is a harmless no-op — the phase still opens (and the other two still close), with changed:0; stale confirmations return 409. Opening Phase 2 or 3 is rejected while all-phase testing mode is active or the event is paused.

Server batches cover all waiting teams without a 1,000-team cap, recording affected IDs and the authenticated admin email. Concurrently changed teams are skipped; event-setting changes between batches interrupt the shift and are reported. Each team moves atomically, but the whole event shift is not a transaction. Review partial results in the audit log before retrying. Completion is recorded at Phase 1 ending 55 and Phase 2 endings 2_519a, 2_520c, 2_520d and 2_521b; there is no automatic daily cutoff or scheduler.

## Per-game team analytics

GET `/api/admin/analytics/games/:gameId` requires current admin authentication. The game ID is 1–50 letters/digits/underscores; query fields are search (max 100 characters, literal matching of Team ID, player name or delegate ID), page (default 1) and limit (default 20, maximum 100). Unknown query fields are rejected. Response: `{gameId,teams:[{userId,teamId,teamLeader:{name,delegateId},player2:{name,delegateId},recordIndex,record,completionSeconds}],total,page,limit}` with no-store. The full game subdocument is returned as record; no account passwords, session/recovery tokens or unrelated registration fields are returned. Records come from User.minigames and staff accounts are excluded. Duplicate game entries remain separate rows, ordered by Team ID, account ID and array position.

Summary `/analytics` groups story/scoring ID aliases under canonical game IDs and retains storyIds for checkpoint mapping. Games with saved records outside the story/rule catalog also appear. Each summary includes currentlyHere, recordedSessions (saved array entries), teamsRecorded (unique teams), completed, medianWallSeconds, totalHints and totalScore. Completion time/median use saved timeTakenSeconds for completed non-skipped records only, rejecting missing/negative/non-numeric values. No timestamps are substituted for missing stored durations. Stored scores/hints/retries are reports of saved data, not independently verified gameplay claims. Old MinigameSession documents are no longer an analytics data source. Per-game aggregates and totals describe saved records, not a per-attempt timeline. No schema or scoring rule changes are made.

## All phases open for testing

Phase access contains an Access mode dropdown: Normal — phase opening and selected teams, or Testing — all three phases open for all players. The change requires an admin confirmation/reason and is persisted in the connected database, with the acting admin email recorded. Testing mode makes the Phase 3 graph available, bypasses team selection and preceding-phase completion for phase admission, and includes future registrations. Cards and the Selected teams filter show effective access for all teams. Individual phase dropdowns are disabled while the override is active. Checkpoints are not moved automatically; players continue normally or admins use Story/Game to set a checkpoint for a test. Turning the mode off restores saved normal gates/selections. The event must be resumed to play; authentication, password-change and blacklist restrictions still apply.

Phase cards use `/api/admin/phases` fields `inProgress` and `atEnding`. Both count regular teams by their current checkpoint in the bundled phase graph. `inProgress` excludes terminal checkpoints; `atEnding` includes all valid endings for that phase (55 for Phase 1, each branch ending for Phases 2 and 3). Stored completion timestamps and teams now in a later phase do not count as currently at the ending. Unknown checkpoints and staff are excluded. Historical `finished`, `teamsHere`, and preceding-phase `waiting` fields retain their existing meaning; shifts and qualification rules are unchanged. Counts refresh with the existing ten-second poll and dashboard Refresh button.

A previous Phase 2 completion timestamp alone never qualifies a team for the Phase 3 shift: its current checkpoint must be one of Phase 2’s valid terminal nodes. Reaching a terminal checkpoint establishes completion; missing legacy timestamps are recorded during the shift. Only two team-eligibility conditions are evaluated on the server: current Phase 2 ending and global scoreboard rank 1–30. No separate completion timestamp, minimum score, minigame-win count or prior phase-selection flag is required.
