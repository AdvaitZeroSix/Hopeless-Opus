import test from "node:test";
import assert from "node:assert/strict";
import { calculateScore } from "../utils/scoringService.js";

// Games with no on-screen timer (MG9B, MG10, MG14 — timerSeconds: 0 in
// config/minigameRules.js) must not be scored against a hidden 300s limit.
// A long but genuine win should still score the full base amount.
test("calculateScore applies no time penalty when timerSeconds is 0 (no timer)", () => {
  const longWin = calculateScore({ baseScore: 100, timerSeconds: 0, timeTakenSeconds: 20 * 60, hintsUsed: 0, retries: 0, won: true });
  assert.equal(longWin, 100);
});

test("calculateScore still applies the time penalty for a real timed game", () => {
  const late = calculateScore({ baseScore: 100, timerSeconds: 300, timeTakenSeconds: 290, hintsUsed: 0, retries: 0, won: true });
  assert.ok(late <= 10, `expected a near-floor score for a near-timeout win, got ${late}`);
});

test("calculateScore floors a win at 10% of baseScore, never 0, however steep the penalties", () => {
  const barelyWon = calculateScore({ baseScore: 100, timerSeconds: 300, timeTakenSeconds: 1000, hintsUsed: 10, retries: 10, won: true });
  assert.equal(barelyWon, 10);
});

test("calculateScore: skip and loss are unaffected by the win floor", () => {
  assert.equal(calculateScore({ timerSeconds: 0, skipped: true }), -5);
  assert.equal(calculateScore({ timerSeconds: 0, won: false }), 0);
});

// MG9E counts every wrong guess as a "retry" (not a deliberate reset), so it
// uses a gentler retryDivisorBase (8, see config/minigameRules.js) than the
// default (2) other trackResets games rely on.
test("calculateScore: a higher retryDivisorBase softens the retry penalty", () => {
  const defaultDivisor = calculateScore({ baseScore: 100, timerSeconds: 0, retries: 10, won: true });
  const softenedDivisor = calculateScore({ baseScore: 100, timerSeconds: 0, retries: 10, retryDivisorBase: 8, won: true });
  assert.equal(defaultDivisor, 17); // 100 / (1 + 10/2) = 16.67 -> 17
  assert.equal(softenedDivisor, 44); // 100 / (1 + 10/8) = 44.44 -> 44
  assert.ok(softenedDivisor > defaultDivisor);
});
