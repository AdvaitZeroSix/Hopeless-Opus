# Client Folder — Overview

> **Author**: sparrow7559
> **Date modified**: 2026-09-09
> **Status**: In progress
> **Classification**: architecture note / orientation
> **Summary**: What currently exists under `client/`, how the app boots, how a
> minigame gets rendered today, and how that differs from the target layout in
> `docs/SETUP-AND-PLAN.md` §1.6.
>
> **References — files this doc documents or depends on:**
> - Entry: `client/src/main.jsx`
> - Dispatch: `client/src/App.jsx`
> - Minigames: `client/src/minigames/`
> - Assets: `client/src/assets/`
> - Global CSS: `client/src/index.css`
> - Target layout: [`../../docs/SETUP-AND-PLAN.md`](../../docs/SETUP-AND-PLAN.md) §1.6
> - Conventions: [`../AGENTS.md`](../AGENTS.md)
>
> **Change log:**
> - 2026-09-09 sparrow7559 — first version; documents the pre-router
>   prototype state (App.jsx query-param dispatch, five minigames).

---

## 1. Overview

`client/` is a **React 19 + Vite** single-page app. The finished product is a
story-driven visual novel with ~20 embedded minigames plus a leaderboard,
consuming the API in `../server`.

Stack: **React 19 · Vite · Tailwind CSS v4 · React Router v7 · TanStack Query ·
axios · GSAP · lucide-react · JavaScript only (`.jsx`, never `.tsx`)**.

**Current state is a prototype.** The router, auth, API layer, minigame registry,
and shared minigame chrome described in `SETUP-AND-PLAN.md` §1.6 and `AGENTS.md`
**do not exist yet**. What exists is a set of standalone minigame components and a
hand-rolled dispatcher in `App.jsx`. Build toward the target layout; don't treat
the current shape as the pattern.

## 2. What is in the folder

```
client/
  index.html
  eslint.config.js
  vite.config.js
  src/
    main.jsx                 # React root, StrictMode, imports index.css
    App.jsx                  # picks ONE minigame from the ?game= query param
    index.css                # global styles (Vite starter leftovers)
    assets/                  # images used by minigames
      hero.png, react.svg, vite.svg
      ocean-whirlpool.png              # WhirlpoolGame background
      vishnu-sanctuary/*.png           # VishnuSanctuaryPage statue + backdrop
    minigames/               # one component (or component set) per minigame
      M1A.jsx
      M1b.jsx
      M4c.jsx
      M5.jsx
      WhirlpoolGame.jsx  +  WhirlpoolGame.css
      VishnuSanctuaryPage.jsx
    pages/                   # empty (.gitkeep)
```

## 3. How the app boots

1. `index.html` mounts `#root`.
2. `main.jsx` creates the React root and renders `<App />` inside `<StrictMode>`,
   after importing `index.css`.
3. `App.jsx` reads the `game` query parameter and returns exactly one minigame
   component. There is no routing, no layout, no providers.

## 4. How a minigame is selected today

`App.jsx` maps `?game=` (case-insensitive) to a component:

| `?game=` value | Component | Source |
|---|---|---|
| `M1A` | `M1A` | [`minigames/M1A.jsx`](../src/minigames/M1A.jsx) |
| `M5` | `M5` | [`minigames/M5.jsx`](../src/minigames/M5.jsx) |
| `sanctuary` | `VishnuSanctuaryPage` | [`minigames/VishnuSanctuaryPage.jsx`](../src/minigames/VishnuSanctuaryPage.jsx) |
| anything else / none | `WhirlpoolGame` (default) | [`minigames/WhirlpoolGame.jsx`](../src/minigames/WhirlpoolGame.jsx) |

`M1b.jsx` and `M4c.jsx` are implemented but **not wired into `App.jsx`** — they
are imported directly during development.

This dispatcher is a stopgap. `AGENTS.md` forbids a catch-all `/:gameId` route and
a `switch` over game IDs in the final build; the minigame **registry**
(`src/minigames/index.js`, `id → lazy(() => import(...))` + metadata) replaces it.

## 5. Minigame component conventions (as currently written)

The existing minigames share these traits — match them when adding more, until the
shared chrome lands:

- **Self-contained.** Each file owns its markup, state, and styles. Styles are
  either an inline `<style>{css}</style>` block scoped by a game-specific class
  prefix (`M1A`, `oneb-`, `m4c-`, `m5-`), or a co-located `.css` file
  (`WhirlpoolGame.css`), or Tailwind utility classes (`VishnuSanctuaryPage`).
- **Local state only.** Timers, lives, score, and puzzle state live in
  `useState`/`useRef` inside the component. Nothing is persisted, nothing is sent
  to a server.
- **`onComplete` is a prop, not a truth source.** `M1b` and `M4c` accept
  `onComplete` and call it with a solution-shaped payload
  (`{ stages }`, `{ board }`) — never `onComplete(true)`. This anticipates the
  server-authoritative scoring rule in `AGENTS.md` §2.
- **A briefing / instructions modal** gates the start of most games and can be
  reopened during play; `Escape` closes it.
- **Accessibility**: `aria-label`s on interactive elements, `role="dialog"` +
  `aria-modal` on overlays, `aria-live` on status text.

## 6. Notes / gotchas

- Several games write global CSS from inside their `<style>` block (e.g. `M1A`
  sets `body { background: ... }`). That leaks across games and will need scoping
  once more than one renders in the same app shell.
- `M1A` renders its own fixed-position timer and action bar; once shared chrome
  exists, that belongs to the loader, not the game.
- `M1b` and `M4c` accept a `globalTimer` string prop for a future global
  countdown display but do not drive it.
- No tests exist for any minigame yet. `AGENTS.md` §"Match the established
  pattern" expects one render test per minigame once the registry lands.
