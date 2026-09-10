> **Claude Code:** stop — read [`CLAUDE.md`](./CLAUDE.md) first, then come back here.
> Every other agent: this file is the guide, keep reading.

# Hopeless Opus 2026 — Client Agent Guide

> Navigation and working-style guide for AI agents working in `client/`.
> Full setup + phase plan → [`../docs/SETUP-AND-PLAN.md`](../docs/SETUP-AND-PLAN.md).
> New doc? Copy [`../docs/DOC-TEMPLATE.md`](../docs/DOC-TEMPLATE.md).

---

## Project at a Glance

React SPA for a story-driven visual novel game (~20 embedded minigames +
leaderboard). Consumes the Hopeless Opus API in `../server`.
Stack: **React 19 · Vite · Tailwind CSS v4 · React Router v7 · TanStack Query ·
axios · GSAP · JavaScript only — all React files are `.jsx`, never `.tsx`**

**Status: scaffold.** `App.jsx` is still the Vite starter. The layout below is the
target from `docs/SETUP-AND-PLAN.md` §1.6 — build into it, don't invent a
different one.

---

## Code Navigation

| Layer | Path | Key rule |
|---|---|---|
| Entry | `src/main.jsx` | Providers only |
| Routes | `src/App.jsx` | `<BrowserRouter>` **once**, route table only |
| Route guard | `src/routes/ProtectedRoute.jsx` | No token → `<Navigate to="/login" />` |
| API client | `src/lib/api.js` | **The only** axios instance. Bearer + 401 interceptors live here |
| Query client | `src/lib/queryClient.js` | TanStack Query config |
| Auth state | `src/context/AuthContext.jsx` | `{ user, token, login, logout }` — reactive, never prop-drilled |
| Feature code | `src/features/<domain>/` | `auth`, `story`, `minigames`, `leaderboard`, `profile` |
| Shared primitives | `src/components/ui/` | One system only — don't mix shadcn and hand-rolled |
| Shared chrome | `src/components/` | `ErrorBoundary`, `Loader`, `EmptyState` |
| Hooks | `src/hooks/` | `useMinigameSession` — **one instance per game**, mounted by the loader |
| Minigame registry | `src/minigames/index.js` | `id → lazy(() => import(...))` + metadata |
| Minigames | `src/minigames/M##/` | Self-contained, conforms to the registry interface |
| Styles | `src/styles/index.css` | `@import 'tailwindcss'` + `@theme` tokens **only** |

---

## Non-Negotiables

From the review of the previous build. Do not regress on any of them.

### 1. All network access goes through `src/lib/api.js`

One axios instance, `baseURL` from `VITE_API_BASE`, a request interceptor that
attaches the Bearer token, and a response interceptor that handles 401 globally.
No raw `fetch`, no second axios instance, no hand-built `Authorization` headers
in a component. Reads go through TanStack Query hooks over that instance — do not
hand-roll `useEffect` + `useState` loading/error triples.

### 2. The client never computes or claims score

Score, progress, currency, and rewards are read from the server, never sent to
it. A minigame reports its **solution payload** (final state / sequence) and the
server decides. Never `onComplete(true)`. No offline or guest game engine — a
client-side copy of the server engine always drifts out of sync.

### 3. Auth state is reactive

Read `user`/`token` from `AuthContext`, never from `localStorage` at component
init. A login must update the navbar without a reload. Route protection is
`ProtectedRoute`, not a `useEffect` redirect inside a page.

### 4. Error boundaries around the app and each minigame

A throwing minigame must not white-screen the game. Each `<ErrorBoundary>`
fallback offers retry / skip.

### 5. Dev login is env-gated

The "skip login" button renders only when `import.meta.env.VITE_DEV_AUTH === 'true'`,
so Vite tree-shakes it out of prod. No hardcoded credentials, no catch-all
`/:gameId` route, no second bypass.

---

## Conventions

- **React files are `.jsx`, always.** Every component, hook file, page, and
  minigame is `.jsx` — no `.tsx`, no `.ts`, and no plain `.js` for anything
  containing JSX. Plain `.js` is only for non-React modules (`lib/api.js`,
  registries, pure helpers).
- **Design tokens in Tailwind `@theme`**, referenced as classes. No scattered hex
  values, no inline style objects for themeable colors.
- **Tailwind v4 only.** No v3 syntax, no extra `postcss.config.js`.
- **Minigames are lazy-loaded through the registry.** Never hardcode an ID range
  or a `switch` over game ids — read metadata from the registry.
- **Debounce inputs that hit the API** (350–400ms) and reset pagination to page 0
  whenever a filter or search value changes.
- **Shared minigame chrome** (timer, tries, pause, fail/success modal) is built
  once and reused — do not re-implement it per game.
- Vite dev proxy points at `http://localhost:8000`, never a Docker service name.
- **New dependency needs a one-line justification in the PR.** Prefer native
  platform features (CSS, `<dialog>`, `<input type="...">`) over a library.
- Delete dead code in the same PR that orphans it. No deprecated/archive folders,
  no duplicate `Home`/`HomePage`/`LandingPage`, no two files for one component.

---

## Doc–Code Sync Rule

Update the doc describing the behaviour you changed, in the **same task / PR**.
If you change how something works and its doc now lies, the task is not done.
`client/docs/` is the home for all client documentation — start at
[`client/docs/README.md`](./docs/README.md).

| Code changed | Doc to update |
|---|---|
| Calls in `src/lib/api.js` or a feature's API layer | `docs/api.md` (keep in step with the server) |
| `src/minigames/index.js` (registry interface) | `client/docs/minigames/README.md` + the "how to add a minigame" doc |
| An existing minigame's rules, state, timers, scoring, or controls | that minigame's doc in `client/docs/minigames/` |
| New env var | `client/.env.example` + README env table |
| Any new client feature (auth flow, story renderer, leaderboard, shared hook, …) | a new `client/docs/<feature>.md` (see below) |

## Documenting a New Game or Feature

A minigame or client feature is **not finished until it is documented** under
`client/docs/`. Do it in the same PR as the code.

### New minigame

1. **Name it `M<number>`.** The component, its file, and its registry ID are
   `M1`, `M2`, `M3`, … (an optional lowercase letter suffix — `M1a`, `M4c` — is
   allowed only for closely related variants of the same slot). No theme names as
   IDs, no `Game`/`Puzzle` suffix on the file.
2. Add `client/docs/minigames/M<number>-<slug>.md`, copied from
   [`../docs/DOC-TEMPLATE.md`](../docs/DOC-TEMPLATE.md), with the same front
   matter and section structure as the other minigame docs. It must cover:
   - a **brief description** of the game and its theme;
   - the **controls** (mouse, touch, keyboard);
   - the **full working principle** — content data, the local state model,
     timers, win/lose conditions, scoring/lives/hints, and any difficulty
     mechanic;
   - a **`References`** block whose first entry points at the minigame's source
     file (`client/src/minigames/M<number>.jsx`).
3. Add a row to [`client/docs/minigames/README.md`](./docs/minigames/README.md).

### New feature

Add `client/docs/<feature>.md` from the template, at the same depth (overview,
how it works, state/data, gotchas), and link it from
[`client/docs/README.md`](./docs/README.md).

### Changing an existing game or feature

Any behaviour change — a new rule, a retimed countdown, a scoring tweak, a
renamed control — updates that doc's body **and** its `Date modified` / change
log in the same PR.

### Authoring

Put your own name (GitHub username) in the doc's `Author` field and on each
change-log line you add — not a generic team name.

---

## Working Style Rules

Derived from explicit corrections during development. Follow without being asked.

### 1. No legacy or backward-compatibility shims

When the backend drops a field or value, remove it from the client in the same
task — from prop shapes, badge/label maps, filter option arrays, and dropdowns.
No runtime fallback for the old value. Make the cut clean across both packages
at once.

### 2. Audit dropdown and filter options before building them

Every option value in a filter, status badge map, or select must be a value the
server actually produces. If it is never written, it does not belong in the UI.
Raise it before implementing.

### 3. Explain scope before multi-page changes

If a task touches more than two pages or components, list which ones and what
changes in each, then wait for confirmation.

### 4. Flag duplicates instead of building both

Two filter options, badge entries, or components representing the same concept →
say so before implementing. One clean concept beats two aliases.

### 5. Match the established pattern

Debounced search, protected route, query hook, minigame scaffold, error boundary
usage — copy the nearest existing implementation. Once Phase 1's reference
minigame lands, it is the pattern source for the other 19.
