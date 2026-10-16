# Client Documentation

> Documentation for everything under `client/` — the React SPA, its minigames,
> and its shared systems.
> Conventions and working rules → [`../AGENTS.md`](../AGENTS.md).
> New doc? Copy [`../../docs/DOC-TEMPLATE.md`](../../docs/DOC-TEMPLATE.md) and follow
> the same front-matter / section structure as the rest of the project docs.

---

## What lives here

| Doc | Covers |
|---|---|
| [`admin.md`](./admin.md) | Protected dashboard, moderation and analytics coverage |
| [`client-overview.md`](./client-overview.md) | The `client/` folder as it stands today — stack, structure, entry point, how a minigame is currently rendered, what is still scaffold |
| [`api-documentation.md`](./api-documentation.md) | Minigame Backend API & Score Tracking Integration Guide — session sync, blackboard formula, anti-wipe persistence, retries, and MongoDB `user.minigames[]` array tracking |
| [`api-implementation.md`](./api-implementation.md) | Alias / standard reference for minigame API implementation patterns |
| [`auth.md`](./auth.md) | Login, signup, and three-step password recovery UI |
| [`pages/about-page.md`](./pages/about-page.md) | The `/about` page (single file `AboutUs.jsx`) — editing copy and team names/facts, carousels, pinned scroll sequences, reduced-motion behaviour |
| [`pages/home-page.md`](./pages/home-page.md) | The landing page — fixed background video, decrypting hero copy, PLAY button, FAQ carousel |
| [`minigame-end-card.md`](./minigame-end-card.md) | Shared win/lose parchment card (`MinigameEndCard.jsx`) shown over a minigame when its outcome is decided — used by M17A and M17B |
| [`site-music.md`](./site-music.md) | Site-wide background music mounted by the Navbar — off by default, resume across pages, on/off memory |
| [`pages/play-page.md`](./pages/play-page.md) | The `/play` visual novel — Play button, checkpoint resume, branch choices, and the `MG*` minigame hand-off |
| [`pages/minigame-entry-incident.md`](./pages/minigame-entry-incident.md) | Why story-to-minigame entry showed a progression error, the local fix, and verification |
| [`time-jump-screen.md`](./time-jump-screen.md) | Fullscreen temporal leap transition screen (`TimeJumpScreen.jsx`) for story era shifts — vintage parchment map, Bodoni Moda cartouche typography, keyboard/click advance, and smooth fade animations |
| [`minigames/`](./minigames/) | One doc per minigame: brief description, controls, full working principle, and a reference to the source file |

## Rule: new game or feature ⇒ new doc

Adding a minigame or a client feature is not finished until it is documented here.
See [`../AGENTS.md`](../AGENTS.md) → **Documenting a New Game or Feature**. In short:

- **New minigame** → add `minigames/<id>-<slug>.md` from the template, with a
  brief description, the controls, the complete working principle (state model,
  win/lose conditions, scoring, timers), and a `References` entry pointing at the
  minigame's source file. Add a row to [`minigames/README.md`](./minigames/README.md).
- **New feature** (auth flow, story renderer, leaderboard, shared hook, …) → add
  `<feature>.md` from the template with the same depth, and link it from the table
  above.
- Update the doc in the **same PR** as the code change it describes.
