# Phase Access

> **Author**: sashamakam
> **Date modified**: 2026-10-08
> **Status**: Implemented for Phases 1 and 2; Phase 3 content unavailable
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
> - 2026-10-08 sashamakam — replace manual cohort actions with all-final-node Phase 1 shift and a top-30 Phase 3 placeholder.
> - 2026-10-08 sashamakam — add individual/all-team bulk controls and immediate next-phase movement.
> - 2026-10-08 sashamakam — initial qualification and manual phase release.

## How it works

Phase membership comes from the bundled story files, rather than guessing ID
prefixes. Phase 1 ends at 55 and Phase 2 ends at 2_4n. The next phase requires
installed content, an admin-selected team, and an opened phase. Phase 1 defaults
open for all registrations. Phase 2 defaults closed; all selections default false.

The admin selects teams only after they reach the preceding ending or have a
recorded completion timestamp. Reaching a final node records that timestamp in
the same atomic update as the checkpoint. Leaving an existing Phase 1 ending
also records completion. Selecting a team never moves it: the player continues
after the admin opens the phase. Withholding access or closing the phase blocks
authenticated story reads and advances, retaining points/inventory/checkpoint.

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

Phase 3 has no bundled graph, start or ending in this checkout. Its controls
remain visible but unavailable; the server rejects opening or selecting it.
Adding it requires integrating its graph/start/end into storyContent and adding
the new completion boundary as appropriate, then covering its admission path.

`node --test tests/phase-access.test.js` uses a separate temporary MongoDB and
tests authentication, incomplete teams, selection/opening combinations, stale
revisions, revocation, both member emails, saved completion, Phase 3 rejection,
audit attribution and score/inventory preservation. Admin preview fixtures are
synthetic and changes reset on reload. Minigame solution verification and active
timer pausing remain the existing game engine's responsibility.

## Phase shifts

POST /api/admin/phases/shift accepts transition 1_to_2 or 2_to_3, the global revision and a reason. The server computes the cohort; team IDs and destination nodes are not accepted from the client. For 1_to_2, every user team at Phase 1's final node 55 moves to Phase 2 start 2_1001. The action opens Phase 2 under a global revision compare-and-set, requires an unpaused event and records Phase 1 completion if absent. Teams at other nodes or already advanced are preserved.

The server processes ordered batches of up to 200 current qualifiers, bounded by the highest existing team ID captured at shift start. It has no 1,000-team ceiling. Each team update compares the final-node checkpoint and selection revision; changes are skipped rather than overwritten. Each batch audit records before checkpoints and changed/skipped team IDs. A parent audit records totals, direction and the authenticated admin email. Global settings are checked between batches; intervening changes stop the shift and return interrupted=true. Updates are individually atomic, not an all-or-nothing transaction; a process/database failure can leave partial work with pending/failed audits. In-flight team updates may finish before a global gate change is observed; later player requests obey the latest gate.

Points, inventory and sessions are preserved. The player access poll reloads a changed saved checkpoint. Phase 2 → Phase 3 is explicitly unavailable until a real leaderboard and Phase 3 story graph/start/end are integrated; the placeholder does not use sample rankings or default points. The API rejects the placeholder action without changing the database. Tests verify all-final-node movement, automatic opening, role checks, validation, stale confirmations, paused-event rejection, no rewind, preserved data and a 1,001-team shift with bounded audits.
