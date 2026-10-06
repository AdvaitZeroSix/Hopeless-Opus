# Admin Dashboard

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: The protected /admin workspace for teams, analytics, operations and moderation.
>
> **References — files this doc documents or depends on:**
> - Route: `client/src/pages/AdminPage.jsx`
> - UI: `client/src/features/admin/{AdminDashboard,Panels,Shared}.jsx`
> - Queries/API: `client/src/features/admin/useAdminData.jsx` and `client/src/features/admin/api.js`
> - Auth: `client/src/context/AuthProvider.jsx`, `client/src/routes/ProtectedRoute.jsx`
> - [Admin contract](../../docs/api.md)
>
> **Change log:**
> - 2026-10-07 sashamakam — refresh registered teams automatically and document the shared live backend setup.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Overview

Sign in at `/login` as a database account with role `admin`; administrators land at `/admin`. The route verifies `/users/me`, and every backend admin endpoint independently enforces the role. There is no admin bypass. The page uses Tailwind theme tokens, Lucide, and a lazy route. TanStack Query is added for the repository's required cancellation, caching, refetch and mutation invalidation pattern through the existing single axios instance. AuthContext observes login, refresh, logout and cross-tab storage events.

## 2. Sections and interactions

| Section | Behavior |
|---|---|
| Overview | Team/player counts and the complete searchable, paginated directory: Team ID, names, delegate IDs, email, phone, institute, registration number, saved node, status and actions; CSV export |
| Analytics | Current checkpoints and stored-session metrics; explicit unavailable placeholders for phases, scoring, hints, attempts and active time |

| Incident flags | Team/leader/player2 flags, open/resolved lists and resolution notes |
| Blacklist | Apply/lift team/member restrictions; retain records and checkpoints |
| Audit log | Actor, time in IST, action, target, reason and pending/completed/failed status |

Reset password, Change node and Delete team buttons are next to every Overview team. There is no separate admin recovery or component-modification page. Overview also provides event pause/resume. Search debounces 350ms and resets pagination. CSV follows current filters and exports one row per registered member, with spreadsheet-formula escaping; exports over 50,000 teams need narrower filters. Native dialogs trap focus and support Escape. Every mutation needs a reason; reset/delete/checkpoint/blacklist requires the exact Team ID, and pause/resume requires PAUSE/RESUME. Confirmation precedes permanent deletion. Pending requests disable resubmission. Checkpoint editing selects an existing bundled node and submits the previously displayed node to reject stale changes. Moving a team ends its sessions; both members sign in again at the new checkpoint. Points and inventory are preserved. Deletion removes the team and its flags/game sessions; audit entries remain.

## 3. Shared credentials

Both emails authenticate one team password. Confirmed admin reset generates 18 cryptographically random bytes encoded as a 24-character password on the server, stores only its bcrypt hash, clears session/recovery tokens and sets `mustChangePassword`. The same temporary password is emailed separately to both registered members through Resend; it is never returned to the admin. Missing RESEND_API_KEY or EMAIL_FROM returns 503 before any password change. Provider failures after the database update are shown explicitly as warnings with per-recipient status, and recorded as failed audits; retrying generates a fresh shared password. Accepted by the provider does not imply inbox delivery. `/change-password` verifies the temporary password and changes it for both members, then returns to sign-in. The server accepts at least 8 characters and up to 72 UTF-8 bytes. Password values never appear in dashboard reads or audits. One active session per team remains.

A member claim identifies which email signed in. Team blacklisting blocks both members. Member blacklisting blocks that email and ambiguous Team ID sign-in; the other member uses their own email. Blacklist changes revoke all existing shared sessions. Flags alone neither block access nor penalize scores. Leaderboard exclusion awaits scoring integration.

## 4. Analytics vision

Current checkpoints are a snapshot, not cumulative phase completions. Counts exclude administrators. Teams past the opening checkpoint are labelled progressing, not online. Stored sessions contribute recorded completions and median completedAt-minus-startedAt wall time when timestamps are valid; this includes idle time. Without sessions, values say Not tracked instead of zero. Scores and hints are Not implemented even if schemas default them to zero.

Next: explicit phase entry/completion events; per-attempt IDs and server-verified outcomes; start/pause/resume/end timing; hints with costs; immutable server score calculations and moderation exclusions. Metrics should include coverage and collection start dates. Individual gameplay analytics need separate member-level tracking.

## 5. Shared game backend

Registration, gameplay and admin use the same axios instance and backend. `/users/register` creates a User document; `/admin/teams` reads that collection and `/admin/analytics` counts those records. No import or separate admin database is required. The visible directory and counts refetch every 30 seconds; the dashboard Refresh button fetches immediately. Search and filters still apply to newly registered teams.

For a live deployment, build this frontend alongside the game. Leave `VITE_API_URL` empty when the host proxies `/api` to the game server; otherwise set it to the existing game's backend origin (without `/api`). Set `VITE_ADMIN_PREVIEW=false` and rebuild. Vite variables are build-time settings. Configure the game server to use its existing MongoDB database and deploy the admin routes there; see [the server runbook](../../server/docs/admin.md#6-live-deployment). The local preview database contains synthetic teams and must remain separate from the live environment.

## 6. Limits and validation

- Component/content modification is removed. Checkpoint editing changes only the selected team’s currentStoryId; story IDs and branches in the bundled graph stay fixed.
- `/play` polls runtime status every 5 seconds. Pause immediately blocks server progression; existing minigame timers continue. An availability revision reloads the saved section and may restart unsaved local gameplay.
- Permanent team deletion is confirmed by exact Team ID. The account is deleted before related-record cleanup, so access ends immediately. A cleanup failure is explicitly reported for operator review; the deletion is not rolled back.
- Public direct minigame routes remain unsaved developer previews. Authenticated story failures never fall back to public progression.
- There is one admin role; viewer/moderator permissions are future scope. Provision a dedicated staff account using the server runbook.
- VITE_ADMIN_PREVIEW=true labels synthetic local data only; it grants no access or data. Leave false for real accounts.

Run the client build and focused ESLint. `cd server && npm test` exercises the real HTTP/database flows. Full-client lint has unrelated existing failures.
