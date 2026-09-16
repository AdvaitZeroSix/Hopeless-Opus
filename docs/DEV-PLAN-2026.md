# Hopeless Opus 2026 — Development Plan (10–16 Sept · blackout · 2–7 Oct)

> **Author**: Project lead
> **Date modified**: 2026-09-09
> **Status**: Planned
> **Classification**: delivery plan / day-wise work allocation
> **Summary**: Day-by-day, role-by-role work allocation for 2 backend + 7 frontend
> developers across two working blocks (10–16 Sept and 2–7 Oct) separated by a
> 15-day blackout, with everything due 7 Oct. Covers the generic site (home, auth,
> profile, leaderboard) and the Phase 1 story engine and minigames.
>
> **References:**
> - Architecture + setup decisions: [SETUP-AND-PLAN.md](./SETUP-AND-PLAN.md)
> - Branch/PR rules: [CONTRIBUTING.md](./CONTRIBUTING.md)
> - Client conventions: [`client/AGENTS.md`](../client/AGENTS.md)
> - Server conventions: [`server/AGENTS.md`](../server/AGENTS.md)
> - Reference implementation (previous year): `D:\WebDev\HO-25\hopeless-opus-main`
>
> **Change log:**
> - 2026-09-09 — initial plan

---

## 1. The calendar is the plan

```
Thu 10 Sept ──────────── Wed 16 Sept     BLOCK 1 — 7 days, full team
Thu 17 Sept ──────────── Thu  1 Oct      BLACKOUT — nobody works, 15 days
Fri  2 Oct  ──────────── Wed  7 Oct      BLOCK 2 — 6 days, full team
                                          ↑ Wed 7 Oct = done. Deployed.
```

**13 working days total, split by a 15-day gap, with the deadline on the last
day of the second block.** Three consequences drive every decision below:

1. **All the hard thinking happens in Block 1.** Block 2 has 6 days, of which the
   last two are QA and deploy. There is no room in October to design an engine,
   discover an API shape, or refactor. Everything architectural must be *merged
   and working* by Wed 16 Sept.
2. **The blackout costs more than 15 days.** Nobody remembers their own code after
   two weeks away. Block 2 Day 1 (Fri 2 Oct) is budgeted as a **re-onboarding day**,
   not a build day — and §6 exists specifically to make that day cheap.
3. **Nothing may be left on a branch over the break.** An unmerged branch on
   16 Sept is a merge conflict and a forgotten context on 2 Oct. Hard freeze:
   everything merges to `staging` before the break or gets reverted.

**Definition of done, 7 Oct:** a registered team logs in, plays the Phase 1 story
end to end, plays every merged Phase 1 minigame, their score persists server-side,
and they see their rank on the leaderboard — deployed, on the real domain, with
the generic site (home, auth, profile, leaderboard, rules) complete and responsive.

---

## 2. Read this before assigning anyone

### 2.1 The staffing is upside down for the work

**7 frontend / 2 backend, and the backend owns the critical path.** Auth, story
engine, session lifecycle, scoring, and leaderboard all have to exist before most
frontend work means anything. Two people cannot build that in 7 days *and* fix it
in 6 while seven people wait.

**Strong recommendation: move one frontend dev to backend for Block 1.** FE-1 is
the natural pick — that role already owns `lib/api.js` and `docs/api.md`, so it is
half a backend role already. 3 BE / 6 FE for Block 1, then FE-1 comes back to the
client for Block 2 when the work turns into minigames anyway.

If you keep 2/7, the plan still works, but **§4's cut list becomes mandatory, not
advisory**, and the first thing to go is the leaderboard's polish. Decide this
before Thu 10 Sept, not on the 14th when backend is visibly behind.

### 2.2 Seven frontend devs, two backend devs, one contract

The default failure mode is seven people idle, blocked on "the endpoint isn't
ready." Three mechanisms prevent it:

1. **Freeze the API contract on Day 1**, before either side writes code.
   `docs/api.md` (§9) is written by BE-1 + FE-1 together on Thu 10 Sept and is the
   law. Frontend codes against the *documented shape*, not a running server.
2. **`client/src/lib/fixtures.js`** — one file of hand-written sample responses
   matching `docs/api.md`. Pages get built and reviewed against fixtures while the
   endpoint is still being written. **A fixture is deleted in the same PR that
   wires the page to the real endpoint.** No MSW, no json-server, no mock
   framework — it is plain objects in one file.
3. **Front-load the frontend work that needs no backend at all**: design system,
   landing page, layout, static pages, minigame internals. That is roughly 60% of
   the frontend workload and none of it touches the API.

Backend ships in this strict priority order and does not deviate:
**auth → story → minigame sessions → scoring → leaderboard → profile stats → deploy.**
When backend runs out of days, the cut comes off the *right* end of that list.

### 2.3 Build the engine phase-agnostic

The game has three phases; Phase 1 is designed. Phases 2 and 3 must be a **data
drop** — a story JSON file plus minigame folders registered in the registry — not
a code change. Enforce it in review: **any `if (phase === 1)` in the codebase is a
bug.** This is the single highest-leverage architectural decision in this document,
and it is free if you make it on Day 1 and expensive if you make it in October.

---

## 3. Roles

Nine slots. Fill in the "Who" column and keep this table current.

### Backend (2, or 3 if §2.1 is taken)

| Role | Who | Owns | Never touches |
|---|---|---|---|
| **BE-1** | | **Identity & platform** — `config/env.js`, `config/db.config.js`, `app.js`, `User` model, auth service, JWT middleware, `errorHandler` / `notFound` / `rateLimit` / `validate`, `/auth/*`, `/users/me/profile` | Story/scoring logic |
| **BE-2** | | **Game core** — `Story` + `MinigameSession` models, story service (advance, choice, level-end), scoring service, `/story/*`, `/minigames/session/*`, `/leaderboard/*`, `scripts/seed.js`, Docker + nginx deploy | Auth internals |

Both co-own `docs/api.md` and review each other's PRs. There is no third person to
absorb a slip — if backend falls a day behind, cut from §4, do not extend the day.

### Frontend (7)

| Role | Who | Owns | Block 1 focus | Block 2 focus |
|---|---|---|---|---|
| **FE-1** | | App shell & integration lead — routing, `lib/api.js`, `AuthContext`, `ProtectedRoute`, `queryClient`, `ErrorBoundary`, `fixtures.js`, client half of `docs/api.md`. Reviews every FE PR. | Plumbing + integration | Integration, review, bundle/prod audit |
| **FE-2** | | Design system — Tailwind `@theme` tokens, `components/ui/`, `Navbar`, `Footer`, `Layout`, `Loader`, `EmptyState`, toast | Design system + layout | Minigame + visual QA, a11y |
| **FE-3** | | **Home / landing page** | Landing | Minigames |
| **FE-4** | | **Auth pages** — register, login, logout, validation | Auth pages | Minigames |
| **FE-5** | | **Profile page** | Profile | Minigames |
| **FE-6** | | **Leaderboard + Rules / About / Contact / 404** | Leaderboard + static | Minigames |
| **FE-7** | | Game screen — `StoryNode` renderer, `MinigameLoader`, minigame registry, shared chrome (timer, tries, pause, success/fail modal) | Story engine + reference minigame | Minigame integration into the story |

**Pairing (individual by default, per your call).** Only three things are big or
risky enough to pair on:
- **D1** server skeleton — BE-1 + BE-2 (shared conventions from the first file).
- **D5** minigame session contract — BE-2 + FE-7, two hours at one desk.
- **D12** production deploy — BE-2 + FE-1. Nobody deploys alone the day before a deadline.

---

## 4. Scope cuts — decided now, not on 5 Oct

13 days does not fit last year's feature list. These are cut deliberately.

| Cut | Why | What ships instead |
|---|---|---|
| OTP password reset (email + rate limit + lockout) | 2–3 backend days out of ~13; HO-25's version was brute-forceable anyway | An organizer runs `npm run reset-password -- <teamId>`. Login says "contact an organizer". |
| Contact form backend | Backend days for something a link solves | `mailto:` + socials |
| Cloudinary **upload API** | Assets are uploaded once, by one person | Upload via the Cloudinary dashboard, paste URLs into the story JSON — exactly what HO-25 did, it worked |
| Admin dashboard UI | Nobody plays it | Read-only `GET /api/admin/teams` behind `requireRole('admin')`, consumed with curl |
| Realtime leaderboard (socket.io) | Indistinguishable from 30s polling during a 2-hour event | TanStack Query `refetchInterval: 30000` |
| Guest / offline mode | It was a **second copy of the game engine** in HO-25 and had already drifted from the server | One env-gated `POST /api/auth/dev-login`, dev only |
| Avatar upload | Teams don't need avatars | Initials block generated from `teamId` |
| Docker for local dev | Two terminals is faster; nobody debugs container networking on a deadline | Docker only for the staging/prod deploy (D11–D12) |
| Session telemetry, load testing | Nice-to-have; first to go when backend is short | Skip unless §2.1 is taken and backend is ahead |

---

## 5. Block map and milestones

| Block | Days | Dates | Milestone — demo it or it didn't happen |
|---|---|---|---|
| **1A — Foundations & identity** | D1–D4 | Thu 10 – Sun 13 Sept | **M1 (D4):** register → login → real profile from Mongo. Home page live. CI green. |
| **1B — Vertical slice** | D5–D7 | Mon 14 – Wed 16 Sept | **M2 (D7): the gate.** One full Phase 1 story path + one real minigame + score persisted server-side + leaderboard. Contracts frozen, everything merged. |
| **Blackout** | — | Thu 17 Sept – Thu 1 Oct | Nothing. See §6 for what makes the restart cheap. |
| **2A — Minigame build-out** | D8–D11 | Fri 2 – Mon 5 Oct | **M3 (D11):** all Phase 1 minigames merged, real content in, **freeze at 18:00**. |
| **2B — Harden & ship** | D12–D13 | Tue 6 – Wed 7 Oct | **M4 (D13):** deployed to production, playtested by non-devs, signed off. |

**M2 on Wed 16 Sept is the gate the whole plan turns on.** If the vertical slice
is not working when the team walks away, Block 2 will be spent designing an engine
in the six days that were meant for building twelve minigames, and Phase 1 will not
ship on 7 Oct. If M2 is at risk on D6, cut minigames from Block 1 — not the slice.

---

## 6. Blackout protocol (the part people skip and regret)

Fifteen days away costs more than fifteen days of output. Budget for it:

**Before you leave on Wed 16 Sept:**
- [ ] **Zero open branches.** Everything merged to `staging` or reverted. No "I'll finish it after the break."
- [ ] **`staging` is green and deployed** to the staging VPS. It must be *runnable* on 2 Oct without a debugging session.
- [ ] **`docs/RESTART.md` written by FE-1 and BE-1** — half a page: what works, what doesn't, known bugs, and **one named first ticket per person for Fri 2 Oct**. Nobody should spend the morning of 2 Oct deciding what to do.
- [ ] **Everyone runs the full stack locally once, on 16 Sept, and confirms it works** — Mongo URI, `.env` filled from `.env.example`, seed script run, client talking to server. An environment that broke over the break is discovered on 16 Sept, not on 2 Oct.
- [ ] **Minigame assignments handed out** (§10 table filled in) with the design spec for each game attached to its GitHub issue.
- [ ] **`docs/api.md` and `docs/minigame-contract.md` final.** These two documents are what the team reads instead of remembering.

**Optional, unplanned, do-not-count-on-it:** the only work that is genuinely safe
to do during the break is a **self-contained minigame** — it needs no backend, no
integration, and no coordination. If someone has a free evening, that's the thing
to build. Plan as if nobody does.

**Fri 2 Oct is a re-onboarding day, not a build day.** The morning is: pull, run,
read `RESTART.md`, re-read your issue. Real output resumes after lunch. This is
priced into §7's Block 2 tables.

---

## 7. Day-by-day allocation

Daily rituals, every day, non-negotiable:
- **09:00 standup, 15 minutes, hard stop** — yesterday / today / blocked.
- **PR review within 4 hours.** CONTRIBUTING says one working day; a 13-day project doesn't have a working day to spare.
- **18:00 merge window** — everything green gets squash-merged into `staging`.
- **Nothing sits unmerged for 48 hours.** If it's too big to merge, it was too big to start.

---

## BLOCK 1 — Thu 10 → Wed 16 Sept

### D1 — Thu 10 Sept · Foundations & contract freeze

| Role | Task | Done when |
|---|---|---|
| BE-1 + BE-2 | **Pair**: server skeleton per SETUP-AND-PLAN §1.5 — `app.js`, `config/env.js` (`exit(1)` if `JWT_SECRET` missing), `db.config.js` (`exit(1)` on connect failure), `errorHandler`, `notFound`, `asyncHandler`, `AppError`, helmet, cors, pino | `npm run dev` boots, `/api/health` → `{ok:true}`, blank `JWT_SECRET` refuses to boot |
| BE-1 + FE-1 | **Write `docs/api.md`** (§9) — every endpoint, request/response shapes, error format. **The highest-value output of the entire project.** | Merged, both sides signed off |
| FE-1 | Repo hygiene: `.gitattributes` (`* text=auto eol=lf` — team is on Windows), `.editorconfig`, `.nvmrc` (Node 20), Prettier + ESLint in both packages, PR template, `CODEOWNERS`, branch protection on `staging`. Verify `.env` files are gitignored (HO-25 committed `client/.env`). | Pushed before lunch |
| FE-1 | Client skeleton per §1.6 — delete the Vite starter, `App.jsx` route table, `lib/api.js` (**one** axios instance, Bearer + 401 interceptors), `queryClient.js`, `AuthContext`, `ProtectedRoute`, `ErrorBoundary`, **`fixtures.js`** | Protected route with no token redirects to `/login`; fixtures published by midday so nobody is blocked |
| BE-1 | `.github/workflows/ci.yml` — client (`npm ci` → lint → build) + server (`npm ci` → lint → test), npm cache, under 3 min | CI gates PRs |
| FE-2 | Tailwind `@theme` tokens — colours, fonts, spacing, radii from the Phase 1 design. No raw hex anywhere else, ever. | `styles/index.css` merged, palette in `docs/design-tokens.md` |
| FE-3 | Landing page — hero + section skeleton, static | Renders at `/`, mobile + desktop |
| FE-4 | Login + Register **layout** (fields, no submit) against the `docs/api.md` shapes | Renders at `/login`, `/register` |
| FE-5 | Profile **layout** against the `fixtures.js` team object | Renders at `/profile` |
| FE-6 | Leaderboard **layout** against fixture rows, plus `/404` | Renders at `/leaderboard` |
| FE-7 | Read HO-25's `client/src/Minigames/` and `GameSlide.jsx`. Write **`docs/minigame-contract.md`** — props a minigame receives, the solution payload it submits, registry metadata | Doc merged, reviewed by BE-2 |

### D2 — Fri 11 Sept · Auth backend, page bodies

| Role | Task | Done when |
|---|---|---|
| BE-1 | `User` model (team + 2 members, delegate IDs, **role enum**, points/money/health/rf, `currentStoryId`, inventory) + `allowedParticipants` model | Model + indexes merged |
| BE-1 | `POST /auth/register` — whitelist check against `allowedParticipants`, bcrypt, zod validation | Postman: register works, duplicate → 409, non-whitelisted → 403 |
| BE-2 | `Story` model + `scripts/seed.js` importing the Phase 1 story JSON (HO-25 had no importer — this is the fix) + `scripts/validate-story.js` (every `nextID` resolves) | `npm run seed` loads Phase 1 idempotently |
| FE-1 | `AuthContext` wired through `lib/api.js`; `Navbar` reacts to auth state with **no reload** | Fixture login re-renders the navbar |
| FE-2 | `components/ui/` — Button, Input, Card, Modal, Toast. One system, not two. | Demo route `/kitchen-sink` (deleted D11) |
| FE-3 | Landing: hero animation (GSAP), story teaser, phase timeline | Merged, smooth on a mid-range laptop |
| FE-4 | Register form: full validation (delegate ID format, email, phone, password rules), field-level errors | Every invalid state renders against the fixture |
| FE-5 | Profile: team card, stats grid, inventory — all from fixture | Merged |
| FE-6 | Leaderboard: table, rank, self-highlight, empty + loading states | Merged |
| FE-7 | `StoryNode` renderer — background, typewriter, character sprites, next/choice buttons, driven by a local Phase 1 JSON slice | Clicking through 5 nodes works |

### D3 — Sat 12 Sept · Auth end-to-end

| Role | Task | Done when |
|---|---|---|
| BE-1 | `POST /auth/login`, `GET /auth/me`, `protect` + `requireRole`, `POST /auth/dev-login` **registered only when `ALLOW_GUEST==='true'`**, `express-rate-limit` on `/auth/*` | Login returns a JWT; with the flag off, dev-login is a 404; 6 bad logins → 429 |
| BE-2 | `GET /story/current` — resolved from `user.currentStoryId`, **never** from the request body | Fresh user gets node `0001` |
| FE-1 | **Delete the auth fixtures** — wire register/login/me to real endpoints | Real register → login → token in context → navbar updates |
| FE-2 | `Layout`, `Footer`, `Loader`, `EmptyState`, responsive breakpoints locked | Merged |
| FE-3 | Landing: countdown (`setInterval` + `Intl.RelativeTimeFormat`, not a library), FAQ as native `<details>` | Merged |
| FE-4 | Login wired to real `/auth/login` + `/auth/me`; env-gated dev button; redirect-back-to-intended-page | Real login from the UI |
| FE-5 | Profile: rank + progress sections, loading/error/empty states | Merged |
| FE-6 | Rules + About pages, real content from the Phase 1 design doc | Merged |
| FE-7 | Minigame registry `src/minigames/index.js` (`id → lazy import` + metadata) and shared chrome: timer, tries, pause, success/fail modal | A dummy `M00` loads through the registry with working chrome |

### D4 — Sun 13 Sept · **Milestone M1**

| Role | Task | Done when |
|---|---|---|
| BE-1 | `GET /users/me/profile` — team + stats + inventory + rank + progress in **one** response (HO-25 made the client call twice and sort the leaderboard itself) | One call fills the profile page |
| BE-1 | Lock `PUT /users/me` to an explicit allow-list (display fields only); score fields server-only. **Write the test that proves it.** | Test: `PUT {points: 9999}` is ignored |
| BE-2 | `POST /story/choice` + `POST /story/level-end`; advance logic lives in `services/`, not the controller | A choice advances `currentStoryId` server-side |
| FE-1 | **M1 checklist** (below); wire profile to the real endpoint; distribute the fix list | Checklist passes on `staging` |
| FE-2 | Design consistency pass over everything merged so far | One fix PR |
| FE-3 | Landing: sponsors, socials, final responsive + Lighthouse pass | Perf ≥ 90 |
| FE-4 | Session expiry handling, "contact an organizer" reset copy | Any 401 → clean redirect to `/login` |
| FE-5 | Profile on real `/users/me/profile`, fixture deleted | Real data renders |
| FE-6 | Contact section (`mailto:` + socials), 404 polish | Merged |
| FE-7 | `MinigameLoader` — session hook, **one instance per game** (HO-25 mounted two and raced), per-minigame `ErrorBoundary` with retry/skip | Dummy game start → fail → retry works |

**M1 checklist — run it, tick every box:**
1. Fresh browser, `/profile` with no token → redirected to `/login`.
2. Register a whitelisted team → login → navbar shows the team **without a reload**.
3. Profile shows real points/money/health/rf from Mongo.
4. Non-whitelisted registration → 403 with a readable message.
5. `ALLOW_GUEST=false` → `POST /api/auth/dev-login` → 404.
6. `PUT /api/users/me {"points":9999}` → points unchanged.
7. CI green on `staging`; no `.env` committed; no fixture left for a live endpoint.

### D5 — Mon 14 Sept · Session lifecycle + reference minigame

| Role | Task | Done when |
|---|---|---|
| BE-2 + FE-7 | **Pair, 2h**: freeze the minigame session contract — start / attempt / claim and the solution payload shape per game type | `docs/minigame-contract.md` v1 final |
| BE-1 | `MinigameSession` model, `POST /session/start` (server sets `startedAt` and tries), `GET /session/state` | Session document created; state readable |
| BE-2 | `POST /session/attempt` — **server verifies the solution payload**, decrements tries → `{correct, triesLeft}`. Scoring service: score from the server timer + tries. **The client never sends a score.** | Unit tests on the scoring function |
| FE-1 | `useMinigameSession` — single instance, polling with backoff, errors surfaced (HO-25 polled at 1s, no backoff, swallowed errors) | Hook merged with a render test |
| FE-2 | Minigame chrome visual pass; per-game theming hooks | Merged |
| FE-3 | Landing done → starts **minigame #2** | — |
| FE-4 | Auth done → starts **minigame #3** | — |
| FE-5 | Profile done → starts **minigame #4** | — |
| FE-6 | Leaderboard wired to real `/leaderboard`, 30s refetch, `/leaderboard/me` rank | Real rows render |
| FE-7 | **The reference minigame** — the one all six others get copied from. Full contract compliance, chrome, error boundary, solution submit | Merged, and `docs/minigame-contract.md` updated from what it taught you |

### D6 — Tue 15 Sept · Slice wiring

| Role | Task | Done when |
|---|---|---|
| BE-1 | `validate.js` on every route, `express-mongo-sanitize`, rate-limit `/session/*` per user, anti-cheat: min-plausible-time + per-attempt nonce | Test: `start` → instant `attempt` is rejected |
| BE-2 | `POST /session/claim` — **idempotent** reward (HO-25's `rewardClaimed` was right; keep it). `GET /leaderboard` aggregation + rank, indexed on points | Double-claim awards once; leaderboard under 100ms with 200 seeded teams |
| FE-1 | Wire the story screen to real `/story/*`; delete the story fixtures; verify minigames are lazy-loaded and out of the main bundle | Real Phase 1 nodes render from Mongo |
| FE-2 | Story-node transitions, minigame entry/exit animations | Merged |
| FE-3–FE-5 | Continue assigned minigames | — |
| FE-6 | Leaderboard polish: top-50 cut, tie handling, mobile layout | Merged |
| FE-7 | Reference minigame end-to-end: start → attempt → claim → reward → back to story. Stat HUD + inventory display. | A real solve changes points in Mongo |

### D7 — Wed 16 Sept · **M2 gate + blackout handoff**

| Role | Task | Done when |
|---|---|---|
| All | **Morning: close and merge everything.** No branch survives the break. | `git branch -r` shows only `main` and `staging` |
| FE-1 | **M2 checklist** (below), run with the whole team watching | Every box ticked, or the failures are written into `RESTART.md` as P0s |
| BE-2 | Deploy `staging` to the staging VPS (Docker + nginx + certbot) so the break doesn't start with a broken environment | Staging reachable over HTTPS |
| FE-1 + BE-1 | **Write `docs/RESTART.md`** — what works, what doesn't, known bugs, **one named first ticket per person for Fri 2 Oct** | Merged |
| FE-7 | Fill in the **§10 minigame assignment table**; attach the design spec to each GitHub issue | Every FE knows their October games before leaving |
| All | Run the full stack locally once and confirm it works (§6 checklist) | Everyone reports green at standup |

**M2 checklist — the gate:**
1. Fresh team: register → login → story starts at node `0001`.
2. A full Phase 1 story path, including a choice branch, plays through.
3. Solve the reference minigame → points change **in Mongo**.
4. Fail 3 times → tries exhausted → the story continues down the fail path.
5. `POST /session/start` then an immediate `/session/attempt` with a garbage payload → **rejected**.
6. The team appears on `/leaderboard` at the correct rank.
7. A minigame that `throw`s does **not** white-screen the app — the boundary catches it, retry works.
8. Refresh mid-story → resumes at the same node (server state, not localStorage).
9. Home, login, register, profile, leaderboard, rules all complete and responsive.

> **If M2 fails on D7:** do not start minigames in October. Fix the slice on 2 Oct
> with the whole team and cut the minigame count to whatever the remaining days
> hold. A shorter game that works beats a longer one that doesn't.

---

## BLACKOUT — Thu 17 Sept → Thu 1 Oct

No work planned. §6 is what makes the restart cheap.

---

## BLOCK 2 — Fri 2 → Wed 7 Oct

### D8 — Fri 2 Oct · Restart (half a build day, by design)

| Role | Task | Done when |
|---|---|---|
| All | **Morning:** pull `staging`, run it locally, read `docs/RESTART.md`, re-read your own issue. Standup at 11:00 instead of 09:00 — everyone states their first ticket out loud. | Everyone has the stack running before lunch |
| BE-1 | Import the **real** `allowedParticipants` list from the registration sheet | Real teams can register |
| BE-2 | Full Phase 1 story seed with final text + Cloudinary URLs + music | Real content live on staging |
| FE-1 | Fix whatever broke over the break (dependency drift, env, CI) before anyone else hits it | `staging` green |
| FE-2–FE-7 | Resume assigned minigames (afternoon) | — |

### D9 — Sat 3 Oct · Minigame push

| Role | Task | Done when |
|---|---|---|
| BE-1 | Test suite: auth middleware, field allow-list, session lifecycle (vitest + supertest + mongodb-memory-server) | CI runs them and they gate merges |
| BE-2 | Production Dockerfiles (`npm ci --omit=dev`, non-root, HEALTHCHECK), `.dockerignore`, nginx config, prod env | `docker compose up --build` serves the stack |
| FE-1 | Review throughput — today the bottleneck is review, not code | No PR older than 24h |
| FE-2–FE-7 | Minigames | — |

### D10 — Sun 4 Oct · Minigame push

| Role | Task | Done when |
|---|---|---|
| BE-1 | Security self-review against the HO-25 weakness table (SETUP-AND-PLAN Part 3), line by line; `npm audit` in CI | Written sign-off in the PR |
| BE-2 | Seed 200 dummy teams, sanity-check `/session/*` and `/leaderboard` under load | No endpoint over 300ms |
| FE-1 | Prod build audit — no dev-login button, no fixtures, no `console.log`, env vars correct | grep `dist/` for `VITE_DEV_AUTH` → nothing |
| FE-2 | Accessibility pass — focus states, keyboard nav, contrast, `prefers-reduced-motion` | Merged |
| FE-3–FE-7 | Minigames — **everything must be mergeable tomorrow** | — |

### D11 — Mon 5 Oct · **M3 — last merges, then freeze**

| Role | Task | Done when |
|---|---|---|
| FE-2–FE-7 | **Final minigame merges. Anything not merged by 18:00 is cut** and moves to Phase 2. | Registry reflects exactly what shipped |
| FE-1 | Delete `/kitchen-sink`, every remaining fixture, all dead branches | Nothing unused ships |
| FE-7 | Every merged minigame integrated into the story graph and reachable in a real playthrough | Full path plays start to finish |
| BE-2 | Final seed on staging with production content | Staging = the real game |
| All | **FEATURE FREEZE 18:00.** D12–D13 are bugs and deploy only. | — |

### D12 — Tue 6 Oct · QA + production deploy

| Role | Task | Done when |
|---|---|---|
| BE-2 + FE-1 | **Pair**: deploy the frozen build to production — domain, certbot, DNS, prod env vars, DB backup/restore drill | Production reachable over HTTPS, restore drill passed |
| Everyone | **Playthrough matrix** — each dev plays a *different* story branch, every minigame, on a *different* device (phone / tablet / laptop) and files one issue per bug | Matrix filled, bugs triaged P0/P1/P2 |
| All | Fix P0s as they land | P0 count trending to zero |
| BE-1 | `docs/runbook.md` — restart, rollback, restore, who to call on event day | Merged |

### D13 — Wed 7 Oct · **M4 — done**

| Role | Task | Done when |
|---|---|---|
| All | **P0 and P1 bugs only.** Nothing else. Every fix redeployed and re-verified. | P0 = zero |
| Lead | **Non-dev playtest** — 3 people who have never seen the game play Phase 1 unassisted on their own phones, watched | No crashes, scores correct on the leaderboard |
| FE-1 | Final integration check, tag `v1.0.0-phase1` | Tagged |
| BE-2 | Production smoke test, monitoring/alerts on, on-call rota agreed | Signed off |

**M4 — done means:** a non-developer completes Phase 1 on their own phone, on
production, with no crashes, and their score is correct on the leaderboard.

---

## 8. Generic page ticket specs

The "generic" work around the game — the part you asked to assign first. Each is
one issue, one branch, one PR (per CONTRIBUTING). All of them use
`components/ui/` primitives and `@theme` tokens; no page-local colours.

### T-01 Landing / Home — FE-3 (D1–D4)
Route `/`. Public.
- Hero: title, tagline, primary CTA (`Register` logged out, `Play` logged in — reads `AuthContext`, so it must be reactive).
- Story teaser: 2–3 lines of the Phase 1 premise over a story background.
- Phase timeline: three phases with dates and a locked/unlocked state.
- Countdown to the event — `setInterval` + `Intl.RelativeTimeFormat`, not a library.
- FAQ: native `<details>`, no accordion dependency.
- Sponsors, socials, footer.
- **Accept when:** correct at 360 / 768 / 1440px, Lighthouse perf ≥ 90, no layout shift when the hero image loads, works logged-out and logged-in.

### T-02 Register — FE-4 (D1–D3)
Route `/register`. Public. `POST /api/auth/register`.
- Team fields: `teamId`, plus **leader** and **optional second member**, each with `delegateId`, `name`, `registrationNumber`, `phone`, `institute`, `email` (HO-25's shape — confirm against this year's registration form on D1, before building).
- Password + confirm, with the rules shown before submit, not after.
- Client validates shape only. **The whitelist check is server-side** — render the 403 clearly ("this delegate ID isn't registered for the event").
- Duplicate email / delegate ID → field-level error, not a generic toast.
- **Accept when:** every invalid state has a visible message, success logs the team in and lands on `/profile`, double-submit is blocked.

### T-03 Login — FE-4 (D1–D4)
Route `/login`. Public. `POST /api/auth/login`.
- Delegate ID **or** email — **pick one on D1 and write it into `docs/api.md`.**
- "Forgot password?" → static text pointing at an organizer, with a contact link. No OTP this cycle (§4).
- Dev-skip button rendered **only** when `import.meta.env.VITE_DEV_AUTH === 'true'`.
- Redirect back to the page the user was trying to reach, not always `/`.
- **Accept when:** a wrong password shows a message without clearing the form, a 429 says "too many attempts", and the dev button is absent from a production build (verify by grepping `dist/`).

### T-04 Profile — FE-5 (D1–D4)
Route `/profile`. Protected. `GET /api/users/me/profile`.
- Team header: `teamId`, generated initials block, rank badge.
- Members: leader + player 2 (name, institute, delegate ID); email and phone masked.
- Stats: points, money, health, rf — as meters, not raw numbers.
- Inventory: the six items, owned vs locked, description on hover/tap.
- Progress: current phase, nodes completed.
- Logout (clears `AuthContext` + token → `/`).
- **Accept when:** one API call fills the page, loading shows skeletons rather than a blank screen, a 401 redirects to login, and nothing on the page is client-editable.

### T-05 Leaderboard — FE-6 (D1–D6)
Route `/leaderboard`. Public via `GET /api/leaderboard`; `GET /api/leaderboard/me` when logged in.
- Top 50: rank / team / points, top three styled.
- The logged-in team's row highlighted, and pinned if outside the top 50.
- `refetchInterval: 30000`. Ties broken by earliest completion. **The server decides rank; the client never sorts** (HO-25 sorted client-side and rank drifted).
- Empty state before the event opens.
- **Accept when:** ranks match the server exactly, the mobile table doesn't scroll sideways, and the 30s refresh doesn't flash the layout.

### T-06 Rules / About / Contact — FE-6 (D3)
Routes `/rules`, `/about`, `/contact` — **or one page with anchors. Decide on D1; don't build both.**
- Rules: scoring, tries, phase structure, fair-play policy, from the Phase 1 design doc.
- About: what the event is, who runs it.
- Contact: `mailto:` + socials. No form (§4).
- **Accept when:** content is final (not lorem), links work, readable on mobile.

### T-07 Navbar / Footer / Layout — FE-2 (D1–D3)
- Navbar reads `AuthContext`: logged out → Login/Register; logged in → Play/Profile/Logout + points.
- Mobile drawer, active-route highlight.
- Footer: socials, credits, year.
- **Accept when:** logging in updates the navbar with **no page reload** (the exact HO-25 bug), and it works on every route including the game screen.

### T-08 Shared states — FE-2 (D2–D3)
`Loader`, `EmptyState`, `ErrorBoundary` fallback, 404, toast.
- **Accept when:** every page in T-01…T-06 uses these, and none has a hand-rolled spinner.

---

## 9. API contract — frozen D1

Write these into `docs/api.md` with full request/response bodies before writing code.

```
GET    /api/health

POST   /api/auth/register        public   → { token, user }
POST   /api/auth/login           public   → { token, user }
GET    /api/auth/me              protect  → { user }
POST   /api/auth/dev-login       DEV ONLY — route registered only if ALLOW_GUEST==='true'

GET    /api/users/me/profile     protect  → { team, members, stats, inventory, rank, progress }
PUT    /api/users/me             protect  → allow-list: display fields ONLY

GET    /api/story/current        protect  → { node }              # resolved from server state
POST   /api/story/choice         protect  { choiceIndex } → { node }
POST   /api/story/level-end      protect  → { node, rewards }

POST   /api/minigames/session/start    protect { minigameId } → { sessionId, triesLeft, endsAt }
GET    /api/minigames/session/state    protect → { triesLeft, endsAt, solved }
POST   /api/minigames/session/attempt  protect { solution, nonce } → { correct, triesLeft }
POST   /api/minigames/session/claim    protect → { rewards }      # idempotent

GET    /api/leaderboard          public   → { rows: [{rank, teamId, points}] }
GET    /api/leaderboard/me       protect  → { rank, points }
```

**Rules baked into the contract:**
- `points`, `money`, `health`, `rf`, `role`, `currentStoryId`, `inventory` are **never** accepted in a request body, on any endpoint, including dev-login.
- `attempt` carries a **solution payload the server verifies**. There is no `complete(true)`. Where a game genuinely cannot produce a verifiable payload, the server enforces `elapsed >= plausibleMinSeconds` plus a per-attempt nonce.
- `claim` is idempotent.
- Errors: `{ error: { code, message } }`. A 500 returns a generic message; the detail goes to the log only.

---

## 10. Minigame assignment

**Fill this in on D5 and hand it out before the blackout (§6).** One folder per
game under `client/src/minigames/M##/`, registered in `src/minigames/index.js`,
conforming to `docs/minigame-contract.md`. FE-7's D5–D6 game is the reference —
**copy it; do not invent a second pattern.**

Realistic capacity: **6 developers × roughly 2 games each ≈ 12 games**, given ~1.5
build days in Block 1 and ~3.5 in Block 2 after the restart day. Rank the Phase 1
games by importance now, and draw the line where the capacity runs out rather than
discovering it on 5 Oct.

| # | Game | Type | Owner | Verifiable payload? | Started | Merged |
|---|---|---|---|---|---|---|
| M01 | | | FE-7 (reference) | | D5 | D6 |
| M02 | | | FE-3 | | D5 | |
| M03 | | | FE-4 | | D5 | |
| M04 | | | FE-5 | | D5 | |
| M05 | | | FE-6 | | D6 | |
| M06 | | | FE-2 | | D8 | |
| M07 | | | FE-3 | | D8 | |
| M08 | | | FE-4 | | D8 | |
| M09 | | | FE-5 | | D9 | |
| M10 | | | FE-6 | | D9 | |
| M11 | | | FE-2 | | D10 | |
| M12 | | | FE-7 | | D10 | |

Rules:
- A minigame **never** decides its own score. It submits state; the server scores it.
- Every minigame is wrapped in its own `ErrorBoundary` by the loader.
- Every minigame is lazy-loaded — verified on D6 and again on D10.
- Timer, tries, pause, and the success/fail modal come from the shared chrome. If you are writing a timer, stop: you are duplicating FE-7's.
- HO-25's `client/src/Minigames/M*.jsx` are a **design reference for the puzzles**, not code to paste. They were client-authoritative and will not pass review.

---

## 11. Risks

| Risk | Likelihood | Mitigation | Trigger to act |
|---|---|---|---|
| **M2 slips past 16 Sept** | High — this is the big one | Cut Block 1 minigames before cutting the slice; §2.1 (borrow an FE into backend) | Slice not wired by end of D6 → all hands on the slice, minigames wait for October |
| **Backend is the bottleneck** (2 people own the critical path) | High | Contract-first + fixtures, strict priority order, §4 cut list | Backend misses two day-targets → take §2.1, then cut from the end of the priority list |
| **Blackout context loss** | Certain | §6 protocol: zero open branches, `RESTART.md`, per-person first ticket, environments verified on 16 Sept | 2 Oct morning spent debugging environments → that's the failure; prevent it on 16 Sept |
| Six days is not enough for twelve minigames | Medium-High | Games are ranked; the line is drawn where capacity ends; each game is independent and cuttable | Fewer than half merged by end of D10 → cut to what's merged, D11 integrates only those |
| Seven FE devs, inconsistent UI | High | FE-2 owns the design system; consistency passes on D4, D10, D11 | Two components solving the same problem → FE-2 merges them that day |
| A dev goes quiet mid-block | Medium | Every minigame is self-contained and reassignable | 48h without a commit → reassign at standup |
| Story content late | Medium | Engine reads JSON; ship placeholders, swap on D8 | Content not final by 2 Oct → freeze what exists |
| Review becomes the bottleneck | High | 4-hour SLA, PRs under ~400 lines, FE-1 + BE-1 review daily | Any PR older than 24h → escalated at standup |
| Phase 2/3 needs engine changes | Medium | Phase-agnostic engine enforced in review | An `if (phase === …)` appears in a PR → block it |
| Deploy breaks on the last day | Medium | Staging deploy on **16 Sept**, production on **6 Oct**, never on the 7th | — |

---

## 12. Notes / gotchas

- **13 working days is the entire budget.** There is no buffer after 7 Oct in this
  plan. If the event is actually later than 7 Oct, say so — the extra days change
  the minigame count in §10 and nothing else.
- **`docs/api.md` is the contract between 2 backend and 7 frontend devs**, and
  `docs/RESTART.md` is the contract across the blackout. Both are updated in the
  same PR as the change they describe. These two documents are what the team reads
  instead of remembering.
- The engine built in Block 1 serves all three phases. Phase 2 and Phase 3 should
  each be a one-day drop: a story JSON, a set of `M##/` folders, registry entries.
  If they turn out to be more than that, Block 1's design was wrong.
- Everything in `client/AGENTS.md` and `server/AGENTS.md` applies from the first
  commit. Those files exist because HO-25 shipped with three login bypasses and an
  endpoint that let any logged-in user set their own score.
