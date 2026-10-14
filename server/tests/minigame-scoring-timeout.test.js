import test from "node:test";
import assert from "node:assert/strict";
import { scoreMinigameCompletion } from "../services/minigameScoring.js";

// scoreMinigameCompletion must never take a client-reported "won: true" at
// face value: it has to check that claim against the server's own elapsed
// time (from the session's startedAt) before honoring it. Without this, a
// client can report a win long after its timer ran out (e.g. a backgrounded
// tab, a delayed loss request, or a hand-crafted /minigames/complete call)
// and still get credited with a win.
function fakeUser(games) {
  return { minigames: games, points: 0, markModified() {} };
}

test("a client-reported win past the timer limit is scored as a loss", () => {
  const startedAt = new Date(Date.now() - 400 * 1000); // 400s ago, well past a 300s timer
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { score, game } = scoreMinigameCompletion(user, "MG7", { won: true });

  assert.equal(game.won, false, "a win claimed after the timer expired must be overridden to a loss");
  assert.equal(score, 0);
});

test("a client-reported win within the timer limit is still honored", () => {
  const startedAt = new Date(Date.now() - 60 * 1000); // 60s ago, well within a 300s timer
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { score, game } = scoreMinigameCompletion(user, "MG7", { won: true });

  assert.equal(game.won, true);
  assert.ok(score > 0, `expected a positive score for a genuine in-time win, got ${score}`);
});

test("games with no timer (timerSeconds: 0) are never time-barred", () => {
  const startedAt = new Date(Date.now() - 20 * 60 * 1000); // 20 minutes ago
  const user = fakeUser([{ minigameId: "MG9B", startedAt, timerSeconds: 0, hintsUsed: 0, retries: 0, completed: false }]);

  const { game } = scoreMinigameCompletion(user, "MG9B", { won: true });

  assert.equal(game.won, true);
});

test("a loss claim is unaffected by the timeout check", () => {
  const startedAt = new Date(Date.now() - 400 * 1000);
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { score, game } = scoreMinigameCompletion(user, "MG7", { won: false });

  assert.equal(game.won, false);
  assert.equal(score, 0);
});
