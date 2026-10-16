# Play Page — Visual Novel & Minigame Hand-off

> **Author**: sparrow7559
> **Date modified**: 2026-10-17
> **Status**: Implemented
> **Classification**: client page reference
> **Summary**: Documents the `/play` route — the visual novel the navbar's Play button opens for a logged-in team — which resumes the team's saved story node, walks the branching graph in `server/story/storyreal.json` through the API, and mounts the minigames referenced by `MG*` nodes in place.
>
> **References — files this doc documents or depends on:**
> - Route: [`../../src/App.jsx`](../../src/App.jsx)
> - Page: [`../../src/components/GameSlide.jsx`](../../src/components/GameSlide.jsx)
> - Minigame mount: [`../../src/components/MinigameLoader.jsx`](../../src/components/MinigameLoader.jsx)
> - Progress/API helpers: [`../../src/story.js`](../../src/story.js)
> - Minigame registry: [`../../src/minigames/registry.js`](../../src/minigames/registry.js)
> - Minigame outcome hook: [`../../src/useMinigameOutcome.js`](../../src/useMinigameOutcome.js)
> - Play button: [`../../src/components/Navbar.jsx`](../../src/components/Navbar.jsx)
> - Story graph: [`../../../server/story/storyreal.json`](../../../server/story/storyreal.json)
> - Graph self-check: [`../../../server/story/check-story.mjs`](../../../server/story/check-story.mjs)
> - Server model: [`../../../server/docs/models/story.md`](../../../server/docs/models/story.md)
>
> **Change log:**
> - 2026-10-17 AdvaitZeroSix — hide the points badge while the end credits play.
> - 2026-10-16 AdvaitZeroSix — preloading now falls back to `storyAssetMap.json` for nodes without their own `backgroundImg`, and buffers `/hoend.mp4` once a Phase 3 ending is within the lookahead; `3_43B` uses the burning-chamber image `3_42B.png`.
> - 2026-10-16 AdvaitZeroSix — Phase 3 endings: the final scene is read before the end-credits video, the credits play with sound and carry their own mute toggle, and the post-credits panel no longer offers "Continue".
> - 2026-10-13 Tellu-rium — keep a Home link available across shared minigame loading, play, and error states, including direct routes.
> - 2026-10-12 sashamakam — wait for the saved checkpoint before mounting a predicted minigame, preventing premature session-start 403 errors.
> - 2026-10-10 sashamakam — integrate updated staging story endings, Phase 3 graph and minigame scoring while retaining admin access gates.
> - 2026-10-08 sashamakam — add individual/all-team bulk controls and immediate next-phase movement.
> - 2026-10-08 sashamakam — add manual phase release, per-team qualification and saved phase-ending gates.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — protected route, pause/revision polling and no public fallback.
> - 2026-09-17 sparrow7559 — created the story page, the navbar Play button, and the `MG*` minigame hand-off.
> - 2026-09-17 sparrow7559 — minigames now mount inside the story page and report
>   through an `onComplete(success)` prop, replacing the redirect + `localStorage`
>   hand-off; `App.jsx` resolves direct-play routes from the same registry.
> - 2026-09-17 sparrow7559 — wired `M7` (PR #52) to `MG7` at `/m7`.
> - 2026-09-17 sparrow7559 — merged with PR #51's `GameSlide`: `/play` keeps its
>   typewriter/speaker UI but now loads and advances through the API instead of a
>   bundled copy of `storyreal.json` and a client-side branch map; `/story` and
>   `Story.jsx` removed. Play button routes to `/play` when logged in, `/login`
>   otherwise. Jump-to-node and reset removed; node badge and Pass/Fail bar are
>   dev-build only.
> - 2026-10-05 sparrow7559 — `story.js` now uses the shared axios instance, so an
>   expired access token is refreshed and the request retried instead of silently
>   dropping to the localStorage fallback; refresh failure redirects to `/login`.
> - 2026-10-06 sparrow7559 — dialogue is now inked onto the parchment background:
>   dark ink text with no dark box, each character fading in (`ink-in` keyframes in
>   `index.css`, disabled under reduced motion). Typewriter timing is unchanged.
> - 2026-10-06 sparrow7559 — the opening poem (node `01a`) has no dialogue box: its
>   lines are inked at the top of the page and stack downward one at a time as the
>   team advances. Other nodes keep the dialogue box. Poem text is bold.
> - 2026-10-06 sparrow7559 — Enter now advances dialogue as well as Space and Right Arrow.
> - 2026-10-06 sparrow7559 — story text uses the Ma Shan Zheng brush font (Google Fonts; replaced Black Ops One) and
>   no longer types out character by character; each line fades in whole (`ink-line`
>   in `index.css`). The Skip button is therefore no longer shown.
> - 2026-10-06 sparrow7559 — the dialogue box on all nodes except `01a` is restored to its
>   original look and typewriter behaviour (Skip button included); only `01a` changed.
> - 2026-10-06 sparrow7559 — story text uses Monzana Cursive Brush Script, self-hosted at
>   `client/public/fonts/MonzanaCursiveBrushScript.ttf` (falls back to Ma Shan Zheng). Its
>   1001Fonts licence is personal use only: commercial use or distribution needs the author's
>   written permission, so confirm this before the site goes public.
> - 2026-10-06 sparrow7559 — the opening poem is split into two columns: lines 1–6 on
>   the left, lines 7–12 on the right. Its font is larger and heavier.

---

## 1. Overview

The navbar's **Play** button links to `/play` for a logged-in team and to
`/login` otherwise; `ProtectedRoute` displays a sign-in prompt and checks the current server identity. The page asks the server where the team left off, types the node out
line by line, and advances through the graph via the API. Progress is the team's
`User.currentStoryId` in Mongo, so closing the tab and coming back resumes the
exact checkpoint — including a minigame the team was part-way into.

The client caches the graph to preload assets and preview ordinary scenes. It sends
a choice index or minigame result, and the server maps it through `nextID` and
saves the checkpoint. A minigame mounts only after that response, so its session
request cannot overtake the progress save. Failed scene predictions roll back.

## 2. Working principle

1. **Resume.** `loadCurrentStory()` calls `GET /api/story/current/me`, which
   returns the node named by `User.currentStoryId` (default `01a`).
2. **Render.** `text` is typed out one line at a time. A line starting with
   `SPEAKER:` sets the speaker tag and highlights Player 1 / Player 2 /
   Librarian; a line wrapped in `( … )` renders as stage direction. Click, Space,
   or → finishes the current line, then moves to the next.
3. **Advance.** On the last line, a node whose `choice` has more than one entry
   shows a button per branch; any other node advances on `nextID[0]`. Both post
   `POST /api/story/current/choice` (`{ storyId, choiceIndex }`), and the server
   saves the new `currentStoryId`. Input is ignored while a request is in flight.
4. **Minigame hand-off.** When the server's answer is an `MG*` node, the page
   swaps the dialogue for `<MinigameLoader>`, which mounts that node's game inside
   a `<Suspense>` (see §3). Nothing navigates, so no state is lost.
5. **Return.** When the game ends, `useMinigameOutcome(won, onComplete)` waits
   ~3.5 s on the end screen, then calls `onComplete(success)`. That posts
   `POST /api/story/level-end` (`{ storyId, success }`); the server picks
   `nextID[0]` on a win and `nextID[1] || nextID[0]` on a loss, saves it, and the
   page types out the branch the result earned.

### 2.0 Phase 3 endings and end credits

Every terminal Phase 3 node (`3_45B`, `3_56B2`, `3_88A`, `3_88B`, `3_88C` and the losing-branch `3_L9`) is a phase ending, so
the access poll reports `atBoundary` as soon as the checkpoint lands on it. For these nodes the page holds the phase gate
back until the team has read the last line of the final scene; the last advance then starts `/hoend.mp4` instead of calling
the server. The credits play with sound (the HUD mute toggle starts muted and sits under the video, so the credits have their
own toggle; if the browser refuses sound autoplay they start muted). Clicking the video or reaching its end shows the
"Phase 3 complete" panel, which has no Continue button because there is nothing after Phase 3. Phase 1 and 2 endings still
show the gate immediately.

### 2.1 Authentication and global controls

The shared axios client refreshes expired access tokens once and retries. Revoked sessions clear credentials and return to login. Other failures are shown; they never fall back to public previews.

The page polls `/api/story/status` every 5 seconds. Pause immediately blocks server progression and shows an overlay at the next poll; individual timers continue. An event-availability revision reloads the saved checkpoint and may restart an open minigame, losing unsaved local state. An admin checkpoint move ends the team’s session; after sign-in it loads the new node. Points and inventory are preserved. See [Admin dashboard](../admin.md).

The story header is hidden while a minigame is active. The shared `MinigameLoader` keeps a fixed **Home** link visible during loading, gameplay, and loader errors, both for embedded `/play` minigames and direct `/m*` routes. Following it navigates to `/` without reporting a game result or advancing the story.

## 3. Minigame nodes

`MG*` nodes are hand-offs, not scenes: they carry no narrative text, and their
`nextID` is `[winBranch, loseBranch]`. The node that leads into one points at it
with a single `nextID` and no `choice` — the game decides the branch, not the
player. `MINIGAMES` in [`src/minigames/registry.js`](../../src/minigames/registry.js) is
the single source of truth: it maps each node to its lazily-loaded component and
to the route the game can be opened at on its own for testing. `App.jsx` resolves
those routes from the same table, so the games are code-split out of the main
bundle instead of eagerly imported.

| Node | Component / direct route | Win → | Lose → |
|---|---|---|---|
| `MG1A` | `/m1a` | `1101a` | `1101b` |
| `MG1B` | `/m1b` | `1401b` | `1401c` |
| `MG1Bd` | `/m1b` | `1001d` | `1001e` |
| `MG2` | `/m2` | `2401a` | `2401b` |
| `MG3` | `/m3` | `3701a` | `3701c` |
| `MG4A` | `/m4a` | `4001a` | `4001b` |
| `MG4B` | `/m4b` | `3901c` | `3901d` |
| `MG4C` | `/m4c` | `4001c` | `4001d` |
| `MG5` | `/m5` | `4301a` | `4301b` |
| `MG6` | `/m6` | `5201` | `5201` |
| `MG7` | `/m7` | `5301` | `5301` |

`MG1B` and `MG1Bd` are the same game reached from two places in the story; they
exist as separate nodes because the corridor resolves into different scenes
depending on whether the team tried the key first.

A node with a null component is skipped: the page advances straight through it.
Every `MG*` node currently has a game.

`MG6` and `MG7` have a single outcome, so win and lose lead to
the same node. `M7` (Labyrinth of Lights) has no lose state at all — it reports a
win once all eight rays connect.

### 3.1 Dev-build only

`import.meta.env.DEV` gates two testing aids so a production build can't use
them to skip puzzles: the **Node** badge in the header, and the **Pass Challenge
/ Fail Branch** bar over a mounted game. Jump-to-node and reset-to-`01a` were
removed outright — the server owns progress, so there is nothing for them to
move.

Opened directly at its route a game gets no `onComplete`, so `useMinigameOutcome`
does nothing and the end screen simply stays up — the story is never touched.

Two games (`M1b`, `M4c`) already had an `onComplete` callback of their own that
fires with a payload on a solve; those were renamed `onSolved` so
`onComplete(success)` means one thing everywhere.

## 4. Verifying the graph

`node server/story/check-story.mjs` asserts that every `nextID` resolves, that
every node is reachable from `01a`, that each `MG*` node is in the client registry and
at most a win/lose pair, and that a node leading into a minigame points at
exactly one. Run it after editing `storyreal.json` or the registry.

## Phase-ending waiting screen

The authenticated phase-access query polls every five seconds. At Phase 1 node 55 or Phase 2 ending nodes 2_519a, 2_519b, 2_519d and 2_520c, a waiting screen preserves the team's checkpoint and explains whether it is waiting for selection, opening or missing content. Once selected and opened, Continue to Phase 2 uses the normal server-authoritative story advance. A phase that is closed while a team is already inside also blocks reading/advancing it. A minigame's local timer is not paused by this gate; an in-progress completion may need a retry or reload after access is restored. The server returns PHASE_LOCKED (423) for disallowed reads or advances; gameplay never falls back to the public preview endpoints. Phase 3 story content is retained from staging, but admission remains unavailable until leaderboard qualification and release controls are integrated. The minigame scoring routes also reject requests while the event is paused or the current phase is closed/unselected.

Admin group Change phase can move qualified teams directly from the ending to the next start. The phase-access response's currentStoryId triggers a reload only when the server checkpoint differs from the locally loaded section, or gate/revision changes require it. Normal story advances do not restart a scene on each poll. An immediate phase move updates a waiting page within the polling interval and persists across reloads.

Missing saved story IDs recover to 01a through the authenticated current-story endpoint, retaining points, inventory, minigame history and phase selection/completion. Recovery checks event/Phase 1 access and compares the checkpoint, session and selection revision before writing; it cannot overwrite a concurrent admin move. The client surfaces authenticated failures instead of falling back to public previews.

Regression check: `node --test client/tests/advanceStoryView.test.mjs` covers delayed saves, rejected transitions, and server correction of a predicted scene.
