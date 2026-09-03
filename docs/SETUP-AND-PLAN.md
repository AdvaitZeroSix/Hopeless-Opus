# Hopeless-Opus 2026 — Initial Setup, Dev Plan & Improvements

> Planning document. Nothing here is implemented yet.

## Context

This year's repo (`d:\WebDev\Hopeless-Opus`) is a near-empty scaffold: stock Vite
+ React 19 client (Tailwind v4 wired in, gsap/axios/lucide installed but unused)
and a 15-line Express 5 server with one `/api/health` route. `mongoose`,
`mongodb`, `cloudinary`, `bcrypt`, `jsonwebtoken` are installed but nothing uses
them. Nothing is committed yet. `server/.env` has only `PORT=8000`.

Last year's game (`HO-25`) shipped and worked, but the assessment turned up
concrete architectural debt we should not repeat:

- **Auth was effectively optional** — client-only `useEffect` redirect guards, no
  server-side enforcement that `/play` is authenticated, three overlapping login
  bypasses left in prod.
- **Broken authorization** — `PUT /api/users/:id` was `protect`-only with no field
  filtering, so any logged-in user (including guests) could set their own
  `points`/`role`/`currentStoryId` or mutate any other account. `adminOnly`
  checked `role === 1001` but the schema stored `role` as a string → admin routes
  were dead code.
- **Client-authoritative scoring** — `/session/start` then immediate
  `/session/complete` awarded full base score with no proof-of-solve.
- **Duplicated game engine** — `client/src/lib/offlineMode.js` re-implemented the
  entire server story/scoring engine for guest mode; the two were already drifting.
- **No unified API layer** — axios in some files, raw `fetch` in others, auth
  header construction copy-pasted 3+ ways; the 401 interceptor only covered axios.
- **No state management** — `user`/`token` read from `localStorage` at component
  init (no reactivity; navbar didn't update on login without reload), `setUser`
  prop-drilled.
- **No global error handler, no 404, no helmet, no rate limiting**; every
  controller did `res.status(500).json({ message: err.message })` (leaks internals).
- **Zero tests. No React error boundaries** (a throwing minigame white-screened
  the whole app). No `.env.example`, no CI. Mixed Tailwind v3/v4, duplicate
  postcss configs, committed `.DS_Store` and `client/.env`.
- **Dead weight** — `src/depreciatedGames/`, duplicate components
  (`Home.jsx`/`HomePage.jsx`/`LandingPage.jsx`, `button.jsx`+`button.tsx`), unused
  deps (`styled-components`, `router-dom`, `cookie-parser`, `recharts`, …).

**Decisions locked in:** same game concept (story-driven visual novel + ~20
embedded minigames + leaderboard, single-player per-team), rebuilt cleaner;
**JavaScript everywhere** (no TS); login bypass kept only as a **dev-only
env-gated toggle**, stripped from prod; deployment same as HO-25 (**Docker +
nginx on a VPS**, certbot, istemanipal subdomain).

Team: 5 frontend, 4 backend.

---

## Part 1 — Initial repo setup (do first, ~1–2 days, before feature work)

### 1.1 Repo hygiene & first commit

- Add root `README.md`: architecture overview, two-terminal dev flow, env var
  table, "how to add a minigame" section (link to §3.3), deploy pointer.
- Add root `.editorconfig` and `.nvmrc` (pin Node 20 to match Dockerfiles).
- Add `.prettierrc` + `.prettierignore` at root; wire Prettier into both packages.
- Add `.gitattributes` (`* text=auto eol=lf`) — team is on Windows, avoid CRLF churn.
- Fix `client/index.html` `<title>`, `client/public/favicon.svg`, and replace the
  stock `client/README.md` / `client/src/App.*` starter content.
- Make **first commit now** so everyone branches from a known base.

### 1.2 Git workflow

- Protect `main`. Work on `feat/*`, `fix/*` branches → PR → 1 review → squash merge.
- PR template at `.github/pull_request_template.md` (what/why/screenshots/test steps).
- `CODEOWNERS`: frontend leads own `client/`, backend leads own `server/`.

### 1.3 CI (`.github/workflows/ci.yml`)

One workflow, two jobs, run on PR:
- **client**: `npm ci` → `npm run lint` → `npm run build`
- **server**: `npm ci` → `npm run lint` → `npm test`
- Cache npm. Fail the PR on any error. Keep it under ~3 min.

### 1.4 Env var contract

- `server/.env.example` — every var with a comment, committed:
  ```
  PORT=8000
  MONGO_URI=mongodb://localhost:27017/hopeless
  JWT_SECRET=            # required, server refuses to boot without it
  JWT_EXPIRES_IN=7d
  ALLOW_GUEST=false      # dev-only; true enables the guest/bypass endpoint
  CLOUDINARY_URL=
  EMAIL_USER=
  EMAIL_PASS=
  EMAIL_TO=
  CORS_ORIGINS=http://localhost:5173
  ```
- `client/.env.example`:
  ```
  VITE_API_BASE=http://localhost:8000/api
  VITE_DEV_AUTH=false    # dev-only; true shows the "skip login" dev button
  ```
- **`.env` and `.env.production` must be gitignored and NOT committed** (HO-25
  committed `client/.env`). Verify both `.gitignore` files.
- Server boot check in `config/env.js`: read + validate required vars once at
  startup, `process.exit(1)` with a clear message if `JWT_SECRET` missing.
  `// ponytail: hand-rolled check, swap for envalid/zod only if the list grows.`

### 1.5 Server skeleton (`server/`)

Mirror HO-25's clean MVC layout (the one genuinely good part), plus the
middleware HO-25 lacked:

```
server/
  server.js            # app wiring only
  app.js               # express app (exported, so tests can import it)
  config/
    env.js             # validated env (§1.4)
    db.config.js       # mongoose connect — FAIL FAST: exit(1) on connect error
  routes/              # thin: path -> controller
  controllers/         # request/response only, no business logic inline
  services/            # game logic (story advance, scoring, rewards) — NEW vs HO-25
  models/              # mongoose schemas
  middlewares/
    auth.js            # protect, requireRole, requireSelfOrAdmin
    errorHandler.js    # global: maps AppError -> status; hides 500 internals — NEW
    notFound.js        # 404 JSON — NEW
    rateLimit.js       # express-rate-limit on /auth/* and /otp/* — NEW
    validate.js        # zod-schema request validation middleware — NEW
  utils/
    AppError.js        # throwable {statusCode, message, isOperational} — NEW
    asyncHandler.js    # wraps async controllers, forwards to errorHandler — NEW
  story/               # story + minigame seed JSON (single source of truth)
  scripts/
    seed.js            # story, minigames, allowedParticipants, dev user — one entrypoint
  tests/
```

- `app.use(helmet())`, explicit `cors({ origin: CORS_ORIGINS.split(','), credentials: true })`,
  `express.json({ limit: '100kb' })`, pino-http request logging.
- New deps: `helmet`, `express-rate-limit`, `zod`, `pino` + `pino-http`,
  `express-mongo-sanitize`. Dev: `eslint`, `prettier`, `vitest` + `supertest`,
  `mongodb-memory-server`.
- Move `nodemon` to `devDependencies` (HO-25 had it as a runtime dep).
- Add `"start": "node server.js"`, `"lint"`, `"test": "vitest run"` scripts.

### 1.6 Client skeleton (`client/src/`)

```
src/
  main.jsx
  App.jsx               # <BrowserRouter> ONCE (HO-25 double-wrapped), routes only
  routes/
    ProtectedRoute.jsx   # real guard: no token -> <Navigate to="/login">
  lib/
    api.js               # single axios instance: baseURL, request interceptor
                         # adds Bearer, response interceptor handles 401 globally
    queryClient.js
  context/  or  store/
    AuthContext.jsx      # { user, token, login, logout } — reactive, no prop-drill
  hooks/
    useMinigameSession.js # ONE instance per game (HO-25 ran two), backoff on error
  components/
    ui/                  # shared primitives — pick ONE of shadcn or hand-rolled
    ErrorBoundary.jsx    # wraps <App> and each minigame — NEW vs HO-25
    Loader.jsx, EmptyState.jsx
  features/
    auth/  story/  minigames/  leaderboard/  profile/
  minigames/
    index.js             # registry: id -> lazy(() => import(...)) + metadata
    M01/ ... M20/
  styles/
    index.css            # @import 'tailwindcss' + @theme tokens ONLY
```

- Add `react-router-dom` (v7), `@tanstack/react-query` (kills the manual
  fetch/loading/error boilerplate HO-25 got wrong everywhere), Context for auth
  (one small slice — Context is enough).
- **Design tokens in Tailwind `@theme`**, not scattered hex. Reuse the purple
  accent already in `client/src/index.css`.
- Vite proxy → `http://localhost:8000` (HO-25 pointed at the Docker service name
  `backend:5000` and broke local dev).
- Delete stock `App.css`, the counter demo, Vite/React logo assets.

### 1.7 Anti-cheat baseline (design in from day 1 — retrofitting is what bit HO-25)

- **Server is authoritative for everything that touches score/progress.**
  `currentStoryId`, `points`, `money`, `health`, `role`, `inventory` are **never**
  accepted from a request body. `PUT /api/users/:id` either deleted or restricted
  to `requireSelfOrAdmin` + an explicit allow-list of safe fields (display name).
- Minigame completion requires a **solution payload** the server can verify
  (final board state, sequence, hash) — not a bare `onComplete(true)`. Where that
  is impractical, enforce `elapsed >= plausibleMinSeconds` + a monotonic
  per-attempt nonce.
- `/session/complete` and `/session/claim-reward` idempotent (HO-25 got claim
  idempotency right via `rewardClaimed` — keep that).
- Rate-limit `/session/*` per user.

### 1.8 Dev-only auth toggle (replaces HO-25's 3 bypasses)

- **Server**: `POST /api/auth/dev-login` — returns a real JWT for the seeded dev
  user. Route is **only registered when `ALLOW_GUEST === 'true'`**; in prod the
  flag is false so the route literally does not exist.
- **Client**: login page shows a "Dev skip" button **only when
  `import.meta.env.VITE_DEV_AUTH === 'true'`**. Vite tree-shakes the dead branch
  from prod builds.
- **No client-side offline engine, no hard-coded credentials in source, no
  catch-all `/:gameId` route.** One code path (server-issued token) for everyone.
- Document in README that this is local-only.

### 1.9 Deployment parity

- Copy HO-25's `docker-compose.yml` + per-package `Dockerfile`s + `nginx/` as a
  starting point, then:
  - Multi-stage client build → nginx static serve (keep).
  - `server/Dockerfile`: `npm ci --omit=dev`, add `HEALTHCHECK` hitting
    `/api/health`, run as non-root user.
  - nginx: proxy `/api/` → backend, gzip, cache headers on `assets/`.
  - `.dockerignore` in both packages (HO-25 lacked them → fat images).
- Add `docker-compose.override.yml` for local (bind mounts, live reload).
- Keep MongoDB as a compose service for staging; use Atlas or a managed volume
  with backups for prod.

---

## Part 2 — Development plan (5 FE / 4 BE)

### Phase 0 — Foundations (week 1, whole team)

Pairs, not solo, so everyone learns the conventions:
- **BE-1+BE-2**: server skeleton §1.5, auth (`protect`/`requireRole`), User model,
  `/auth/register` + `/auth/login` + `/auth/dev-login`, error handler, env check.
- **BE-3+BE-4**: DB config + seed script §1.5, Story & MinigameSession models,
  `allowedParticipants` whitelist + **seed script** (HO-25 had no importer),
  Docker/compose parity §1.9, CI §1.3.
- **FE-1+FE-2**: client skeleton §1.6, `AuthContext`, `lib/api.js`,
  `ProtectedRoute`, login/register pages wired to real endpoints.
- **FE-3+FE-4**: design system — Tailwind `@theme` tokens, `components/ui`
  primitives, `ErrorBoundary`, `Loader`, `EmptyState`, layout/navbar (reactive to
  auth).
- **FE-5**: story-node data format + story authoring doc, and a `StoryNode`
  renderer stub (typewriter, character sprite, choices).

**Exit criteria**: register → login → see an empty `/play` → CI green → one
`docker compose up` runs the whole stack.

### Phase 1 — Vertical slice (week 2)

Build **one** complete story path with **one** real minigame end to end:
- BE: `GET /story/current/me`, `POST /story/current/choice`, `POST /story/level-end`,
  full `/session/*` lifecycle with server-authoritative scoring + verify payload §1.7.
- FE: `GameSlide` equivalent driving the story graph, `MinigameLoader` +
  registry §1.6, the minigame session hook (single instance), reward screen.
- Pick a simple minigame (e.g. tile puzzle) as the reference implementation.
- Write the **"how to add a minigame" doc** from what you learned — every other
  minigame follows it.

**Exit criteria**: a fresh account plays story → minigame → score persists →
appears on leaderboard. This slice is the template; freeze the contracts here.

### Phase 2 — Parallel build-out (weeks 3–6)

- **Backend (4)**: leaderboard + rank, profile/team stats, password reset (OTP
  **with rate limiting + attempt lockout** — HO-25 was brute-forceable), email
  via one shared transporter, Cloudinary upload helper for story assets, admin
  read-only dashboard endpoints (real `requireRole` this time), full story graph
  seeding, load-test `/session/*`.
- **Frontend (5)**: landing page, story content integration, and **minigames in
  parallel** — assign ~4 minigames per dev, each self-contained under
  `minigames/M##/`, all conforming to the registry interface. Shared minigame
  chrome (timer, tries, pause, fail/success modal) built once by FE-3.
- Weekly: merge day + integration test of the full story path.

### Phase 3 — Hardening (weeks 7–8)

- Content pass: full story text, all assets on Cloudinary, music.
- QA: playthrough matrix (every branch, every minigame, fail + success paths),
  mobile/tablet, slow network.
- Security review: run the HO-25 weakness list (Context section) as a checklist;
  add `npm audit` to CI; pen-test the score endpoints.
- Perf: code-split minigames (already lazy), preload next story background,
  Lighthouse pass, bundle analysis (drop unused deps).
- Error boundaries verified per minigame; Sentry (or similar) on client + server.
- Seed prod data, dry-run deploy to staging VPS, certbot, DNS.

### Phase 4 — Launch

- Freeze features 3–4 days out. Only bug fixes.
- Deploy, smoke test, monitor. On-call rota for event day.

### Cross-cutting practices

- **API contract doc** (`docs/api.md`) updated in the same PR as any endpoint
  change — this is what lets 9 people work in parallel.
- Every PR: lint + build + tests green, one review, screenshots for UI.
- Tests where they pay off: auth middleware, scoring service, story-advance
  service, session lifecycle (backend); minigame registry + one render test per
  minigame (frontend). No 100%-coverage mandate.
- No new dependency without a one-line justification in the PR.

---

## Part 3 — What to do better than HO-25

| HO-25 problem | This year |
|---|---|
| Auth was client-side only; 3 bypasses in prod | Server-enforced `ProtectedRoute` + `protect` middleware; single env-gated dev login |
| `PUT /users/:id` let anyone edit anyone's points/role | Field allow-list + `requireSelfOrAdmin`; score fields server-only |
| Client-authoritative minigame success | Server verifies a solution payload / min-time + nonce |
| Game engine duplicated in `offlineMode.js`, already drifting | One server engine; no offline re-implementation |
| axios + fetch mixed, auth headers copy-pasted, 401 handling partial | Single `lib/api.js` axios instance, interceptors, React Query for all reads |
| No global error handler, `err.message` leaked to clients | `errorHandler` + `AppError`; 500s return a generic message, log the detail |
| No state mgmt; navbar stale after login; `setUser` prop-drilled | `AuthContext` (reactive) |
| No error boundaries — one bad minigame white-screened the app | `ErrorBoundary` around app + each minigame, with a "retry / skip" fallback |
| Zero tests, `test` script fails on purpose | Vitest on both sides; CI blocks merge |
| No `.env.example`; `client/.env` committed | Committed `.env.example` files; real `.env` gitignored + verified |
| Mixed Tailwind v3/v4, 2 postcss configs, ignored theme | Tailwind v4 only (already set up), tokens in `@theme`, no stray hex |
| `adminOnly` checked `role===1001` vs string schema → dead admin | Consistent `role` enum + working `requireRole`; real read-only admin dashboard |
| OTP reset brute-forceable (no throttle/lockout) | `express-rate-limit` + attempt lockout + short expiry |
| DB connect failure swallowed, server served 500s | Fail fast: `process.exit(1)` on connect error |
| `useMinigameSession` mounted twice per game → races | One instance in the loader, passed down |
| 1s polling, no backoff, errors ignored | Poll with backoff, or server-sent timer sync; surface errors |
| Dead code shipped (`depreciatedGames/`, dup components, unused deps) | Nothing merged unless used; no `depreciated` folder ever created |
| `.DS_Store` committed, vite proxy → Docker hostname broke local dev | `.gitignore` + `.gitattributes`; proxy → `localhost` |
| No CI, no PR template, no CODEOWNERS | All three from day 1 |
| Minigame config map only covered M1–M7 | Registry with per-game metadata, no hard-coded ID ranges |

### Optional upgrades (only if time allows — flag, don't assume)

- **Realtime leaderboard** via socket.io (HO-25 polled). Nice for event-day
  screens; scope as a Phase 2 stretch.
- **Story authoring in a CMS / Google Sheet → seed script** instead of
  hand-edited JSON, if non-devs write the story.
- **Replay/anti-cheat telemetry**: log every session event server-side for
  post-hoc audit of suspicious scores.

---

## Verification (once implemented)

After Part 1 setup:
1. `cp server/.env.example server/.env`, fill `JWT_SECRET` + `MONGO_URI`; confirm
   server **refuses to boot** with `JWT_SECRET` blank.
2. `cd server && npm run dev` → `GET http://localhost:8000/api/health` → `{ok:true}`.
3. `cd client && npm run dev` → login page loads, Tailwind classes apply, terminal
   prints Local + Network URLs.
4. `npm run lint` + `npm test` pass in both packages.
5. `docker compose up --build` → full stack reachable through nginx on one port.
6. Register a whitelisted test team → login → land on `/play`. Hit `/play` with no
   token in a fresh browser → redirected to `/login` (server-enforced).
7. With `ALLOW_GUEST=false`, confirm `POST /api/auth/dev-login` returns 404.
8. CI: open a throwaway PR, confirm both jobs run and gate the merge.

After Phase 1 slice:
9. Fresh account: story choice → minigame → complete with a valid payload →
   score persists in Mongo → visible on `/leaderboard`.
10. Attempt the HO-25 exploit: `POST /session/start` then immediate
    `/session/complete` → server rejects (min-time / missing solution).
11. As user A, `PUT /api/users/<userB id>` with `{points: 9999}` → 403 / ignored.
