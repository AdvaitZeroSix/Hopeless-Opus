# Server Security Hardening Plan: Hopeless Opus

## Context
The production stack runs on a Lightsail VM under Docker Compose: nginx (TLS) in front of an Express 5 + Mongoose backend and a Vite SPA, with the data in MongoDB Atlas. The user asked for every realistic attack against the deployed server, with countermeasures.

The audit covered all routes, controllers, middleware, nginx and compose files, and checked the main findings in the source.

Overall, the core auth design is solid:
- bcrypt password hashing, short-lived JWTs, and a single `sessionId` per team that can be revoked.
- `sameSite=strict` refresh cookie, helmet, zod schemas on admin routes.
- Admin actions confirm the target, write an audit entry first, and can't touch other admins.
- No secrets committed, no sourcemaps shipped, and Node isn't exposed directly to the internet.

The serious risk is **game integrity**. The server trusts the client's claim that a minigame was won, so any team can award itself points with a single request. That matters most for a competition with a leaderboard.

---

## Threat → Countermeasure matrix (priority order)

### P0: Fix before the event / next deploy

| # | Attack | Evidence | Countermeasure |
|---|---|---|---|
| 1 | **Forged wins / point farming.** `POST /api/story/level-end {storyId, success:true}` or `POST /api/minigames/complete {won:true}` gives full points without solving anything. | `storyController.js:88`, `minigameController.js:277,301` | Validate answers on the server. Each minigame submits its answer payload, and the server compares it with solutions kept server-side (new `server/config/minigameSolutions.js`, never sent to the client). For games where that isn't feasible (real-time/arcade), at minimum require a session issued by `/start` plus a **minimum plausible solve time**, and flag anomalies to the existing `flags` collection admins already review. |
| 2 | **Zeroed time bonus.** Calling `level-end` without `/start` creates the session at `now`, so elapsed time is 0 and the score is 100. | `services/minigameScoring.js:16-27` | `scoreMinigameCompletion` throws if there is no started session, the same rule `/complete` already applies (`minigameController.js:295`). |
| 3 | **Skipping minigames through the choice endpoint.** `POST /current/choice {success:true}` on a minigame node follows the success branch with no scoring; `skipped:true` bypasses `allowSkip`. | `storyController.js:26-30, 88` | In `advanceTeam`: when `!levelEnd && isMinigame(node)`, return 400. In `nextId`, honour `skipped` only if `MINIGAME_RULES[id].allowSkip`. Pick the branch from the stored `game.won`, not from the request body. |
| 4 | ~~**Leaking unreleased story content** (Phase 2/3 spoilers, all branches) without login.~~ **Fixed.** | `routes/storyRoutes.js`, `storyController.js` | Removed `/all`, `/node/:id` and `/advance` (no longer public or routed). Replaced the client's full-graph preload with `GET /story/upcoming`, authenticated and bounded to the team's own current phase via `assertPhaseAccess`. |
| 5 | **Session/cookie theft over plain HTTP.** `secure` depends on `NODE_ENV`, which compose never sets. | `userController.js:15,181,249,366,390`; `docker-compose.yml` | Add `environment: [NODE_ENV=production]` to the backend in `docker-compose.yml`, and add it to `server/.env.example` and `docs/DEPLOYMENT.md`. |
| 6 | **Unguarded `DELETE /api/users/:id`.** It can delete admins and skips confirmation and the audit log. | `userController.js:494-510` | Remove the route. `DELETE /api/admin/teams/:id` already does this safely. |

### P1: High

| # | Attack | Countermeasure |
|---|---|---|
| 7 | **Password spraying.** Team IDs are public on the leaderboard and work as login usernames, and registration has no minimum password length (`userController.js:141`). | Require 8–72 byte passwords at registration (reuse the check from change-password at `:271`). Add **per-account** throttling with `express-rate-limit` keyed on the lowercased username (e.g. 10 failures per 15 minutes) on top of the per-IP limit. Run a dummy bcrypt compare for unknown users so timing doesn't reveal whether a username exists. |
| 8 | **Clickjacking, XSS and downgrade on the SPA.** HTML served via nginx gets no CSP, HSTS, X-Frame-Options or nosniff. Helmet only covers `/api`. | In the `nginx/nginx.conf` 443 server: `server_tokens off; add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`, plus X-Content-Type-Options, `X-Frame-Options DENY`, Referrer-Policy and a CSP matching helmet's (allow `res.cloudinary.com`). Also `ssl_protocols TLSv1.2 TLSv1.3;` and `http2 on;`. |
| 9 | **Layer-7 DoS / scraping.** Story, minigame, leaderboard and refresh endpoints have no rate limit. The leaderboard loads every team and sorts on an unindexed field. | nginx: `limit_req_zone $binary_remote_addr zone=api:10m rate=20r/s;` with `limit_req zone=api burst=40 nodelay;` on `/api/`, plus `limit_conn`, `client_max_body_size 128k`, and short `client_body_timeout`/`send_timeout` values. App: a limiter on `/refresh` and `/change-password`. Leaderboard: `index({points:-1})`, `.limit()`, and a 10–30 s in-memory cache. |
| 10 | **Rate-limit bypass through a spoofed X-Forwarded-For.** | `trust proxy 1` is correct with exactly one nginx hop. Keep it, and record that if CloudFront is added later it must become 2. nginx should overwrite X-Real-IP (it already does). |
| 11 | **Reset-token leak in logs.** If `RESEND_API_KEY` is missing, the reset link is printed to stdout (`utils/email.js:15-21`). | Only fall back to console output when `NODE_ENV !== 'production'`; in production, throw. |

### P2: Medium / Hardening

| # | Risk | Countermeasure |
|---|---|---|
| 12 | Container escape impact: the backend runs as root. | Add `USER node` to `server/Dockerfile`. Use the `nginxinc/nginx-unprivileged` image for the frontend. |
| 13 | Expired TLS certificate, because nginx never reloads after renewal. | Add `--deploy-hook` to the certbot loop, or a weekly cron on the VM: `docker exec nginx nginx -s reload`. |
| 14 | Supply chain: unpinned `nginx:latest` and `certbot/certbot`, `nodemon` in production dependencies, no `npm audit`. | Pin image tags, move nodemon to devDependencies, and add a GitHub Action that runs `npm audit --omit=dev --audit-level=high` on PRs. |
| 15 | Lost update on points: `level-end` writes absolute `points`, which can overwrite a concurrent hint penalty. `skipMinigame` can push points below zero. | Use `$inc` for points deltas, and clamp at 0 consistently. |
| 16 | Penalties work on the honour system: hints and retries are reported by the client, and `maxHints:0` means no cap (`minigameController.js:135`). | Serve hints from the server, so a hint can't be seen without being charged. Fix the `maxHints` check to `!= null`. |
| 17 | Unhandled types cause 500s: a non-string `storyId` or `password`. | Add small zod schemas to the user and story routes, the same pattern as `adminRoutes.js`. |
| 18 | Error messages echo user input ("Story node 'X' not found", JSON parse text). | In `errorHandler.js`, send fixed messages for 4xx parse errors. |
| 19 | Email changed without re-authentication (`userController.js:443-456`), which enables account takeover through password reset. | Require `currentPassword` to change an email. |
| 20 | No MFA for admins. | Optional: TOTP for `role:admin`, or put `/api/admin` behind an IP allowlist in nginx during the event. |

### Infrastructure (the user runs these on Lightsail/Atlas; I won't touch the VM)
- **Lightsail firewall:** allow only 22, 80 and 443. Restrict 22 to the team's IPs, or use Lightsail browser SSH only.
- **SSH:** key-only (`PasswordAuthentication no`), and turn on `unattended-upgrades`.
- **Atlas:** IP access list = the Lightsail static IP only (no `0.0.0.0/0`); a least-privilege DB user (readWrite on the app DB only); backups enabled.
- **Secrets:** a long random `JWT_SECRET` (≥32 bytes, e.g. `openssl rand -base64 48`), rotated if it was ever shared. `server/.env` should be `chmod 600`.
- **Volumetric DDoS** (beyond what nginx can absorb): Lightsail has no WAF. Optional upgrade: put a CloudFront distribution in front with AWS WAF rate rules (both live in us-east-1, which the project's Region policy allows). This adds cost and changes `trust proxy`, so I recommend it only if the event expects hostile traffic.
- **Spend limit:** set one in AWS Settings > Billing, so an attack that drives up egress can't create a surprise bill.

### Verified as OK (no action)
- NoSQL injection: inputs are converted to strings or hashed before queries.
- Mass assignment: `updateUser` whitelists fields.
- CSRF: the Bearer header and the strict cookie protect state-changing routes.
- No IDOR on authenticated routes.
- Admin can't be escalated to.
- No SSRF or upload surface.
- No stack traces in errors.
- No sourcemaps or secrets in the client bundle.

---

## Files to change
- `server/routes/storyRoutes.js`, `server/controllers/storyController.js` (items 3, 4)
- `server/services/minigameScoring.js`, `server/controllers/minigameController.js`, new `server/config/minigameSolutions.js` (items 1, 2, 15, 16)
- `server/controllers/userController.js`, `server/routes/userRoutes.js` (items 6, 7, 9, 17, 19)
- `server/utils/email.js`, `server/middlewares/errorHandler.js`, `server/models/user.js` (index)
- `nginx/nginx.conf`, `docker-compose.yml`, `server/Dockerfile`, `server/package.json`, new `.github/workflows/audit.yml`
- Client minigames in `client/src/minigames/*` must send answer payloads for item 1.
- Docs: under `server/docs/` per `server/AGENTS.md` (the doc-code sync rule), plus `docs/DEPLOYMENT.md`.

## Execution order
1. P0 items 2, 3, 4, 5, 6: small and self-contained, one PR.
2. P1 nginx and rate limits (8, 9, 10) plus 7 and 11: one PR.
3. Item 1, server-side answer validation: the largest piece, touching every minigame on both client and server. One PR per minigame group.
4. P2 hardening.
5. Infrastructure checklist: the user runs it on the VM and in Atlas.

## Verification
- **Forged-win test:** log in as a test team, then `curl -X POST /api/story/level-end -d '{"storyId":"<MG id>","success":true}'` with no `/start`. Expect 400. With a wrong answer payload, expect `won:false`.
- **Choice on a minigame node:** `/current/choice` on a minigame node should return 400.
- **Public story routes:** `curl https://hopelessopus.istemanipal.com/api/story/all` should return 404 (route removed). Same for `/story/node/<id>` and `POST /story/advance`.
- **Headers:** `curl -I https://hopelessopus.istemanipal.com/` should show HSTS, CSP, X-Frame-Options and no nginx version. Also check securityheaders.com.
- **Cookie:** after login, DevTools shows the refresh cookie with `Secure`.
- **Rate limits:** a burst of 100 requests to `/api/users/leaderboard` gets 429s. 11 bad logins on one account locks that account even when they come from different IPs.
- **Regressions:** existing server tests (`npm test` in `server/`, if present), plus playing one full story path end to end in staging.
