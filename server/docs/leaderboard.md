# Leaderboard

> **Author**: sashamakam
> **Date modified**: 2026-10-12
> **Status**: Implemented
> **References**: `server/services/leaderboardService.js`, `server/controllers/{userController,adminController}.js`, `server/tests/admin-leaderboard.test.js`
> **Change log:**
> - 2026-10-12 sashamakam — enable confirmed top-30 leaderboard admission and movement to Phase 3.
> - 2026-10-12 sashamakam — share public/admin ordering and add protected paginated standings.

Both leaderboards read User points for regular player teams only. Sort points descending, registration ascending, then account ID ascending. Public standings expose rank/teamId/name/points. Admin standings use MongoDB window document numbering before literal search and pagination, preserving global rank and exact top-30 positions. Private passwords, contact fields and session tokens are excluded. Hints/completions summarize saved game records; they do not recalculate team points. Rankings do not mutate phase access. See [API](../../docs/api.md) for the contract.

`topLeaderboardTeams` uses the same sort and returns at most 30 regular teams for the Phase 3 shift; completion filtering happens only after ranking. No rank or team IDs are accepted from the client.
