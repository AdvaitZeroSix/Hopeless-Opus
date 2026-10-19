# Phase Access

> **Author**: sashamakam
> **Date modified**: 2026-10-19
> **Status**: Implemented for all three phases
> **Classification**: game progression feature
> **Summary**: Per-team qualification and manual event-day release.
>
> **References**:
> - `server/services/phaseAccess.js`, `server/services/storyContent.js`
> - `server/services/adminService.js`, `server/controllers/storyController.js`
> - [User](./models/user.md), [GameControl](./models/game-control.md)
> - [API](../../docs/api.md), [Admin UI](../../client/docs/admin.md)
>
> **Change log:**
> - 2026-10-19 sparrow7559 — `2_520a` (Phase 2's only terminal node) now chains to `3_1` in `storyphase2new.json` instead of dead-ending, matching the graph to "every Phase 2 finisher goes to the Phase 3 winning node." Graph authoring only: `assertPhaseAccess` still gates the actual Phase 3 walk behind an admin opening it for that team, same as before.
> - 2026-10-19 sparrow7559 — Phase 3 shift drops the top-30 rank cutoff and the losing branch; every Phase 2 finisher now moves straight to the winning node 3_1.
> - 2026-10-17 AdvaitZeroSix — `GET /api/story/upcoming` now loads `phaseAccess`, `phaseCompletion` and `teamId` for its phase check; it selected only `currentStoryId`, so every selected Phase 2/3 team got 423 and the client never prefetched.
> - 2026-10-16 Prasang Motwani — Phase 3 shift admits the top 30 Phase 2 finishers to 3_1 and moves every other team still in Phase 2 to the losing branch 3_L1; losing-branch teams never hold a top-30 slot.
> - 2026-10-13 sparrow7559 — Phase 3 shift ranks only Phase 2 finishers before the top-30 cut, so lower-ranked finishers take the slots of unfinished leaders.
> - 2026-10-13 sparrow7559 — make phase availability mutually exclusive (opening one phase closes the other two); Phase 1 → 2 now moves every team currently anywhere in Phase 1, not just those at its ending.
> - 2026-10-12 sparrow7559 — fold the cohort shift into opening the phase itself; PATCH /api/admin/phases now moves the qualifying cohort when `open:true` targets Phase 2 or 3, and POST /api/admin/phases/shift is removed.
> - 2026-10-12 sashamakam — require a current Phase 2 final checkpoint as well as top-30 rank/completion for Phase 3 shifting.
> - 2026-10-12 sashamakam — show separate live playing/final-node counts for each phase.
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — align Phase 2 ending references with the latest staging graph.
> - 2026-10-12 sashamakam — add a persisted all-phase testing override and read global controls fresh for Atlas/admin changes.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — replace manual cohort actions with all-final-node Phase 1 shift and a top-30 Phase 3 placeholder.
> - 2026-10-08 sashamakam — add individual/all-team bulk controls and immediate next-phase movement.
> - 2026-10-08 sashamakam — initial qualification and manual phase release.

## How it works

Phase membership comes from the bundled story files, rather than guessing ID
prefixes. Phase 1 ends at 55. Phase 2's only terminal node (empty `nextID` in
`storyphase2new.json`) is `2_520a`; `phaseEndingIds()` also always counts the
static `PHASES[1].endNode` (also `2_520a`), so it keeps counting as a Phase 2
ending regardless of its own `nextID`. `2_520a.nextID` is `["3_1"]` — Phase 3's
winning-branch start — instead of empty, so the story graph's own shape
matches "every Phase 2 finisher goes to the Phase 3 winning node." This is
graph authoring only: reaching `2_520a` still records Phase 2 completion the
same way, and `assertPhaseAccess` still blocks the actual walk onto `3_1`
until an admin opens Phase 3 for that team (see **Phase shifts** below) —
`2_520a.nextID` pointing somewhere doesn't grant access by itself. 2_4n is now
an intermediate node. The next phase requires
installed content, an admin-selected team, and an opened phase. Phase 1 defaults
open for all registrations. Phase 2 defaults closed; all selections default false.

The admin selects teams only after they reach the preceding ending or have a
recorded completion timestamp. Reaching a final node records that timestamp in
the same atomic update as the checkpoint. Leaving an existing Phase 1 ending
also records completion. Selecting a team never moves it on its own; opening
Phase 2 or 3 is what moves every currently-qualifying team's checkpoint in one
action (see **Phase shifts** below). Withholding access or closing the phase
blocks authenticated story reads and advances, retaining points/inventory/checkpoint.

The authenticated phase-status endpoint remains readable during an event pause,
so players see their waiting status. The player polls every five seconds and
admins every ten seconds. There is no scheduler or automatic 24-hour cutoff.

## Data and concurrency

Bounded qualification and completion fields are embedded in each team User.
Shared phase opening fields are embedded in the global GameControl. Admin writes
compare revisions and return 409 on stale settings. Team selection also compares
the displayed checkpoint; gameplay updates compare checkpoint, session and team
selection revision. Existing documents use the schema defaults; an absent initial
revision matches zero without a data migration. No historical completion is
invented for teams already past a phase ending without recorded evidence.

Every mutation records a reason, before/after settings and the authenticated
admin's email through the existing audit service. No credential fields are
returned in the phase directory. Gameplay reads the latest global gate for each
request; global settings and team checkpoints are separate documents, so an
already in-flight advance may complete while an admin closes a phase, as with
the existing event pause. Later requests are blocked.

## Phase 3 and verification

Phase 2 → Phase 3 moves every team that finished Phase 2 to the winning node 3_1. A finisher is a team at a terminal Phase 2 checkpoint or already on the main Phase 3 story (nodes reachable from 3_1); there is no rank cutoff and no losing branch. Teams already on the main Phase 3 story keep their slots, so reopening Phase 3 does not re-admit them. Teams in Phase 1, or still mid-Phase-2 without reaching an ending, are not moved. A confirmed shift opens Phase 3 and grants phaseAccess.3 to the cohort; it records missing Phase 2 completion timestamps for teams that didn't already have one. Scores, inventory, minigame records and sessions are preserved.

Rankings are recomputed at confirmation, so the preview (`phase3Shift.ready`) can change as scores/checkpoints change. Each update compares checkpoint, points, registration date and selection revision; concurrent changes are skipped rather than overwritten, and the skipped team stays in Phase 2 for review. The parent audit records the finisher snapshot, moved/skipped teams, admin email, destination and totals. Pause or global-revision changes interrupt the loop. Individual updates are atomic; the cohort is not a transaction. No eligible teams is a harmless no-op: the phase still opens with changed:0; stale confirmations return 409. Both shifts reject while all-phase testing mode is active or the event is paused.

`node --test tests/phase-access.test.js` uses a separate temporary MongoDB and
tests authentication, incomplete teams, selection/opening combinations, stale
revisions, revocation, both member emails, saved completion, Phase 3 selection/opening gates,
audit attribution and score/inventory preservation. Admin preview fixtures are
synthetic and changes reset on reload. Minigame solution verification and active
timer pausing remain the existing game engine's responsibility.

## Phase shifts

Only one phase is ever open at a time. Opening a phase — PATCH /api/admin/phases with `{phase, open:true, revision, reason}` — closes the other two in the same global-revision compare-and-set, and for Phase 2/3 also shifts the qualifying cohort from the preceding phase into this phase's starting node, in the same action. There is no separate shift endpoint; team IDs and destination nodes are never accepted from the client, only computed server-side. Opening Phase 2 or 3 additionally requires an unpaused event and normal (non-testing) access, on top of the usual revision compare-and-set. Closing a phase (without opening another) is a plain availability flip with no cohort move and no effect on the other phases.

For Phase 2, every user team currently anywhere in Phase 1 — not only those at its final node 55 — moves to Phase 2 start 2_1001, and Phase 1 completion is recorded if absent. Because Phase 1 closes in the same action, a team still mid-Phase-1 when Phase 2 opens is swept along with everyone at the ending; there is no "left behind, still playing Phase 1" case once Phase 2 is opened. Teams already in Phase 2 or 3 are preserved.

The server processes ordered batches of up to 200 current qualifiers, bounded by the highest existing team ID captured at shift start. It has no 1,000-team ceiling. Each team update compares its own captured checkpoint (wherever in Phase 1 it was read from) and selection revision; changes are skipped rather than overwritten. Each batch audit records before checkpoints and changed/skipped team IDs. A parent audit records totals, direction and the authenticated admin email. Global settings are checked between batches; intervening changes stop the shift and return interrupted=true. Updates are individually atomic, not an all-or-nothing transaction; a process/database failure can leave partial work with pending/failed audits. In-flight team updates may finish before a global gate change is observed; later player requests obey the latest gate.

Points, inventory and sessions are preserved. The player access poll reloads a changed saved checkpoint. Phase 2 → Phase 3 moves every Phase 2 finisher to the winning node 3_1, as described under **Phase 3 and verification** above. Coverage in `tests/phase3-shift.test.js` verifies finisher-only admission, branch endings, no rewind, guards, email audit, preserved team data and real gameplay admission on the winning branch.

The manual Phase 1 Continue path (55_phase2_bridge before 2_1001) still exists in the story graph, but mutual exclusivity makes it effectively unreachable in normal play: Phase 1 closes in the same action that opens Phase 2, so there is no longer a window where a team can be mid-Phase-1 with Phase 2 already open. Any team still in Phase 1 at that moment is swept directly to 2_1001 by the shift instead.

`node --test tests/admin-staging-integration.test.js` verifies staging minigame scoring, hint/retry tracking and score preservation through story advancement, plus pause, phase revocation, blacklist and Phase 3 gate enforcement against a disposable MongoDB. Scoring routes are mounted in the shared app and apply the existing authenticated account checks and current event/phase gates.

Missing saved story IDs recover to 01a through the authenticated current-story endpoint, retaining points, inventory, minigame history and phase selection/completion. Recovery checks event/Phase 1 access and compares the checkpoint, session and selection revision before writing; it cannot overwrite a concurrent admin move. The client surfaces authenticated failures instead of falling back to public previews.

## All-phase testing mode and Atlas

PATCH `/api/admin/phases/testing` is admin-only and accepts `{enabled:boolean,revision:integer,reason:string}`. Validation rejects unknown fields, stale revisions return 409, and successful changes atomically set GameControl.testingAllPhasesOpen and increment the shared revision. The `phase.testing-mode` audit entry stores before/after state and actorEmail. GET `/api/admin/phases` includes testingAllPhasesOpen; phase/team status reflects effective opening and selection.

When the persisted Boolean is true, every player team and new registration can access Phases 1, 2 and 3 without per-team selection or prior completion. Bundled content must still exist. Phase 3 uses its installed graph and starts at 3_1; normal entry uses selection and the opened gate, with leaderboard qualification in the cohort shift. Original `phases.*.open`, User.phaseAccess, completion timestamps, inventory, scores, sessions and checkpoints are preserved. False/missing restores normal rules. Opening phases does not teleport players. Pause, blacklist, forced password change and normal authentication remain enforced.

For a direct Atlas change, edit collection `gamecontrols`, document `_id: "global"`, and set `testingAllPhasesOpen` to the Boolean true (not the string "true"). Set it false to restore normal access. If the singleton does not exist, insert `{_id:"global",testingAllPhasesOpen:true,revision:0}`; missing normal gate fields use their defaults. The updated game backend must connect to this same database. Global controls are read fresh per backend request, so no restart is required; browser phase polling sees the change on its next poll (players every five seconds, admins every ten). Direct database edits are not application-audited; use the admin UI when an audit trail is required. Increment revision as part of a direct edit when coordinating with pending admin confirmations.

`node --test tests/phase-testing.test.js` covers admin-only writes, validation, stale revisions, email audits, all phase reads, Phase 2 → Phase 3 advancement, Phase 3 scoring, new registrations, unchanged team records, normal restoration, direct database changes and retained pause/blacklist restrictions.

Phase cards use `/api/admin/phases` fields `inProgress` and `atEnding`. Both count regular teams by their current checkpoint in the bundled phase graph. `inProgress` excludes terminal checkpoints; `atEnding` includes all valid endings for that phase (55 for Phase 1, each branch ending for Phases 2 and 3). Stored completion timestamps and teams now in a later phase do not count as currently at the ending. Unknown checkpoints and staff are excluded. `finished` and `teamsHere` retain their existing meaning. `waiting` on the Phase 2 card now previews the Phase 1 → 2 shift's full cohort (every team currently anywhere in Phase 1), not just those at node 55; `waiting` on the Phase 3 card is unchanged (teams at Phase 2's ending — every finisher is previewed separately via `phase3Shift.ready`). Counts refresh with the existing ten-second poll and dashboard Refresh button.

A previous Phase 2 completion timestamp alone never qualifies a team for the Phase 3 shift: its current checkpoint must be one of Phase 2’s valid terminal nodes (or already on the main Phase 3 story). Reaching a terminal checkpoint establishes completion; missing legacy timestamps are recorded during the shift. The only team-eligibility condition evaluated on the server is the current Phase 2 ending. No separate completion timestamp, minimum score, minigame-win count, scoreboard rank or prior phase-selection flag is required.
