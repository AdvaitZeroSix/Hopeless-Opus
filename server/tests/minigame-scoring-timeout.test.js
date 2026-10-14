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

// A win claimed a few seconds past the limit must not be penalized to a loss
// — that gap is just as likely to be ordinary request latency between the
// client's timer hitting 0 and this call landing as it is an actual overrun.
test("a win within the latency grace period is still honored", () => {
  const startedAt = new Date(Date.now() - 303 * 1000); // 3s past a 300s timer
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { game } = scoreMinigameCompletion(user, "MG7", { won: true });

  assert.equal(game.won, true);
});

// Landing exactly on the grace boundary is still on time (strict ">" only),
// not a tie that gets rejected.
test("a win exactly at the grace boundary is still honored", () => {
  const startedAt = new Date(Date.now() - 305 * 1000); // exactly 300s timer + 5s latency grace
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { game } = scoreMinigameCompletion(user, "MG7", { won: true });

  assert.equal(game.won, true);
});

// One second past the full grace window is a genuine timeout.
test("a win just past the grace period is still rejected", () => {
  const startedAt = new Date(Date.now() - 306 * 1000); // 1s past the 300s timer + 5s grace
  const user = fakeUser([{ minigameId: "MG7", startedAt, timerSeconds: 300, hintsUsed: 0, retries: 0, completed: false }]);

  const { game } = scoreMinigameCompletion(user, "MG7", { won: true });

  assert.equal(game.won, false);
});

// Hints/retries already cost the player points via calculateScore's
// divisors; the timeout grace shouldn't also punish the real time they took
// to read a hint or re-attempt by flipping an otherwise-on-time finish into
// a hard loss on top of that.
test("hint/retry grace absorbs the extra time they cost, without being large enough to mask a real timeout", () => {
  // 3 hints (+15s) and 2 retries (+6s) = 21s grace, plus 5s latency = 26s total.
  const withinGrace = new Date(Date.now() - (300 + 26) * 1000);
  const user = fakeUser([{ minigameId: "MG7", startedAt: withinGrace, timerSeconds: 300, hintsUsed: 3, retries: 2, completed: false }]);
  const { game } = scoreMinigameCompletion(user, "MG7", { won: true });
  assert.equal(game.won, true, "a finish within the hint/retry-adjusted grace should still count as on time");

  const pastGrace = new Date(Date.now() - (300 + 27) * 1000);
  const user2 = fakeUser([{ minigameId: "MG7", startedAt: pastGrace, timerSeconds: 300, hintsUsed: 3, retries: 2, completed: false }]);
  const { game: game2 } = scoreMinigameCompletion(user2, "MG7", { won: true });
  assert.equal(game2.won, false, "a finish past even the hint/retry-adjusted grace must still be rejected");
});
