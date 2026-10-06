# Admin Operations

> **Author**: sashamakam
> **Date modified**: 2026-10-07
> **Status**: Implemented (first version; limitations below)
> **Classification**: feature and API reference
> **Summary**: Protected admin services, recovery, moderation and runtime story controls.
>
> **References — files this doc documents or depends on:**
> - App/routes: `server/app.js`, `server/routes/adminRoutes.js`
> - Controller/service: `server/controllers/adminController.js`, `server/services/adminService.js`
> - Runtime/access: `server/services/{storyContent,accountAccess}.js`
> - Tests: `server/tests/admin.test.js`
> - [API](../../docs/api.md)
>
> **Change log:**
> - 2026-10-07 sashamakam — verify registration visibility and document live deployment settings.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — first admin dashboard and protected operational controls.

---

## 1. Architecture

Routes enforce protect/restrictTo(admin), strict Zod boundaries and a 180-request/minute limiter before controller calls. Controllers only marshal HTTP; services own operational logic. Async errors use AppError and a generic global handler. Listings/details use safe projections. app.js exports Express without listening/connecting; server.js uses the existing database connection and starts it.

Fixed blacklist state is embedded in User. Unbounded flag/audit history is referenced in separate collections. JWT member identity and current database restrictions are checked at login, refresh and every protected request. Older JWTs without a member claim are ambiguous Team ID tokens and cannot bypass a member blacklist. mustChangePassword allows only /users/me and /users/change-password until changed; refresh/logout remain reachable. Public auth responses strip password, sessionId and recovery-token fields.

## 2. Team recovery, deletion and checkpoints

POST /teams/:id/password generates a 24-character random shared password on the server after exact Team ID confirmation. Store only its bcrypt hash; revoke sessions/recovery tokens and require a change. Resend sends the same temporary password in separate plain-text emails to both registered addresses. Set RESEND_API_KEY and EMAIL_FROM to a verified sender. No configured provider/sender means 503 before the update; no fake-success or console-password fallback. A provider failure after mutation returns passwordChanged=true, warning=true and per-recipient accepted/failed status. Keep the new hash and report the partial effect; never roll back a password already sent to a member. Audit that attempt as failed. Retry creates a new password. No password/hash appears in API responses or audit; no transport error body is logged.

DELETE /teams/:id confirms the exact Team ID and only targets role=user. Delete the account immediately, then related ModerationFlag and MinigameSession records. Both emails lose access; progress is part of the deleted account. Audit history is retained. Cleanup uses separate operations, not a transaction: a failure leaves the account deleted and reports incomplete cleanup for an operator to review using the audited userId.

PATCH /teams/:id/story validates a bundled storyId, expectedStoryId and exact Team ID. A conditional update matches the current node/session to reject concurrent progress. Update only currentStoryId and sessionId; preserve points, inventory and stored session history. Both members sign in again, preventing an already-open attempt from overwriting the moved checkpoint. No role, score or graph changes are accepted. GET /nodes supplies valid IDs and read-only labels.

GameControl holds only pause, notice and revision. Availability writes compare/increment revision; stale writes return 409. Pause returns 423 from private/public story reads/advances; status stays readable. Story reads/sync use bundled content without overrides. Prior preview GameControl.overrides data is obsolete and may be unset manually; no content-edit/restore API remains.

## 3. Audit semantics

Create a pending intent before each dashboard mutation. Record completed with safe after-state on success, failed for mutation errors. Process interruption may leave a pending entry for an action that already applied: investigate before retrying. This is not a distributed transaction. Never record passwords, hashes or tokens. Actor name reflects the signed-in member where available; Team ID login uses the leader name. Records are retained without TTL.

## 4. Email setup and administrator provisioning

Configure server/.env with RESEND_API_KEY and EMAIL_FROM (for example, Hopeless Opus <support@your-verified-domain>). The frontend sign-in link uses the first CORS_ORIGINS entry. Resend acceptance is reported accurately; inbox delivery requires provider delivery monitoring. Local tests mock the Resend send boundary and capture messages only in test memory; they never send real emails.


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

Install from `server/` with `npm ci --omit=dev`, then use `npm start` with `NODE_ENV=production` and the provider's `PORT`. Set `CORS_ORIGINS` to the actual frontend origin, plus any other approved game origin. Put the game origin first because password emails use it for the login link. Add the verified `RESEND_API_KEY` and `EMAIL_FROM` for resets. Store secrets only on the server. The operator provisioning command in section 4 must run against this same configured backend environment using a dedicated staff Team ID.

Deploy the client with `VITE_ADMIN_PREVIEW=false` and the same backend origin used by the game. For same-origin hosting, leave `VITE_API_URL` empty and proxy `/api` to Express; configure the static host to serve `index.html` for `/admin`, `/login`, `/register`, `/play` and `/change-password`. Keep frontend and API under the same site (for example, the game domain and its `api` subdomain): refresh cookies currently use `SameSite=Strict`, so unrelated hosting domains would require an auth-cookie design change beyond setting CORS.

Verify `/api/health`, sign in as the dedicated staff account, and check the existing live team records. Exercise registration on staging first: submit the game registration form with two distinct member emails, then confirm both appear in the admin directory and the player/team counts increase. `npm test` covers this exact registration-to-admin HTTP flow in an isolated temporary MongoDB database; it never connects to the live URI or sends actual emails. No live deployment is implied by a successful local test.
