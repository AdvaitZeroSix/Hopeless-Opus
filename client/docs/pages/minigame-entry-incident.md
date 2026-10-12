# Minigame Entry Error — Incident Report

> **Author**: sashamakam
> **Date modified**: 2026-10-12
> **Status**: Implemented and verified
> **Classification**: client incident report
> **Summary**: Explains the story-to-minigame race that displayed a progression error until the player refreshed, and documents the local fix and verification.
>
> **References — files this doc documents or depends on:**
> - Story page: [`../../src/components/GameSlide.jsx`](../../src/components/GameSlide.jsx)
> - Transition ordering: [`../../src/story/advanceStoryView.js`](../../src/story/advanceStoryView.js)
> - Story API helpers: [`../../src/story.js`](../../src/story.js)
> - Session startup: [`../../src/components/MinigameLoader.jsx`](../../src/components/MinigameLoader.jsx)
> - Server progression: [`../../../server/controllers/storyController.js`](../../../server/controllers/storyController.js)
> - Server session guard: [`../../../server/controllers/minigameController.js`](../../../server/controllers/minigameController.js)
> - Regression tests: [`../../tests/advanceStoryView.test.mjs`](../../tests/advanceStoryView.test.mjs)
> - Related docs: [Play page](./play-page.md)
>
> **Change log:**
> - 2026-10-12 sashamakam — document the minigame entry race, local fix and delayed-save verification.

---

## 1. Overview

During normal play on `/play`, the user reported seeing this error immediately before each minigame:

> Forbidden: You have not reached this minigame in story progression.

Refreshing the page then opened the minigame successfully. This interrupted the story flow and made a valid transition look like an access problem.

The root cause was the order of client actions: the page mounted a predicted minigame before the server had saved the team's new checkpoint. The backend correctly rejected a session request for a game the saved checkpoint had not reached yet.

## 2. What went wrong

`GameSlide.jsx` predicts the next node from the cached story graph to make navigation feel immediate. Before the fix, it used the same optimistic rendering for scenes and minigames:

1. Predict the next story node.
2. Call `show()` with the prediction.
3. If the prediction is a minigame, mount `MinigameLoader`.
4. The loader requests `POST /api/minigames/start`.
5. Send `POST /api/story/current/choice` to save the transition.

The two requests could overlap. Session startup could reach the backend while `User.currentStoryId` still named the preceding story scene. The session controller compares the requested minigame with that saved checkpoint and returns HTTP 403 when they differ.

Afterward, the story request could finish successfully and save the minigame checkpoint. The loader retained its startup error because it only starts a session when its game key changes or it remounts. Receiving confirmation of the same predicted minigame did not remount it or retry startup.

### Why refreshing worked

Refreshing loaded the checkpoint that the story request had now saved. The loader mounted again and requested a session with the correct saved checkpoint, so the backend accepted it.

The bug was a race between rendering and persistence. A faster connection could hide it; a slower save could expose it. Relaxing the server's progression check would conceal the client bug and allow premature game access.

## 3. The local fix

`advanceStoryView.js` now coordinates the transition, and `GameSlide.jsx` calls it:

| Destination | Rendering behavior |
|---|---|
| Ordinary story scene | Preview immediately; correct the prediction if the server returns a different node, or restore the previous view if the advance rejects. |
| Minigame | Wait for the story API response before mounting the game and starting its session. |
| No cached prediction | Render the server's returned node after the response. |

The normal minigame entry order is now:

1. Send the authenticated story transition.
2. The server saves `User.currentStoryId` in MongoDB.
3. The server returns the resulting minigame ID.
4. Mount the minigame.
5. Request its session against the saved checkpoint.

The backend progression guard was left intact. This fix changes the shared story handoff, so it applies across minigames rather than adding separate retries to each game. Assets can still preload before entry.

## 4. Verification

Eight regression tests passed. They cover delayed checkpoint saves for plain, aliased and phase-prefixed minigame IDs; rejected entry without mounting a predicted game; immediate scene previews and rollback; server disagreement; and an uncached story ending.

Run them from the repository root:

```sh
node --test client/tests/advanceStoryView.test.mjs
```

Browser verification used a separate temporary local account and a QA proxy that delayed story-choice requests by 1.2 seconds. Both `1003a → MG1A` and `0902c → MG1Bd` opened their minigame instruction screens without refreshing after the transition. Request logs confirmed that each story save returned HTTP 200 before the corresponding session request started; both session starts also returned HTTP 200.

Focused ESLint, the production frontend build, and `git diff --check` passed. The build retained its large-chunk warning. The temporary QA account and processes were removed after verification; the user's account and checkpoint were preserved.

## 5. Notes and limits

- The fix and this report are prepared on `codex/fix-minigame-entry-forbidden`, based on `chore/misc-fixes`, for a PR back into that branch. The source branch is not modified directly.
- The shared transition was tested automatically across several ID forms and in the browser at two story handoffs. This was not a complete playthrough of every minigame.
- Existing public-preview fallback behavior in `story.js` was not changed by this fix. A rejected authenticated advance can still fall back to a non-persisting preview; that is a separate failure path requiring its own review. The browser checks here confirmed successful authenticated saves.
- Reload the existing local play page once to load the updated code. Routine minigame entry should then work without refreshing.
