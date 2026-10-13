import test from "node:test";
import assert from "node:assert/strict";
import { calculateScore } from "../utils/scoringService.js";

// Games with no on-screen timer (MG9B, MG9E, MG10, MG14 — timerSeconds: 0 in
// config/minigameRules.js) must not be scored against a hidden 300s limit.
// A long but genuine win should still score the full base amount.
test("calculateScore applies no time penalty when timerSeconds is 0 (no timer)", () => {
  const longWin = calculateScore({ baseScore: 100, timerSeconds: 0, timeTakenSeconds: 20 * 60, hintsUsed: 0, retries: 0, won: true });
  assert.equal(longWin, 100);
});

test("calculateScore still applies the time penalty for a real timed game", () => {
  const late = calculateScore({ baseScore: 100, timerSeconds: 300, timeTakenSeconds: 290, hintsUsed: 0, retries: 0, won: true });
  assert.ok(late < 10, `expected a near-zero score for a near-timeout win, got ${late}`);
});

test("calculateScore: skip and loss are unaffected by the timer change", () => {
  assert.equal(calculateScore({ timerSeconds: 0, skipped: true }), -5);
  assert.equal(calculateScore({ timerSeconds: 0, won: false }), 0);
});
