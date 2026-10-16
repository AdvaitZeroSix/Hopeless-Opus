import test from "node:test";
import assert from "node:assert/strict";
import { calculateScore } from "../utils/scoringService.js";
import { MINIGAME_RULES } from "../config/minigameRules.js";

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

// MG19 (The Keeper's Study) runs for 8 minutes. Scoring reads the session's
// timerSeconds, which comes from these rules, so the time penalty must run
// from the 60s grace to 480s, not to the old 300s.
test("MG19 timer is 8 minutes and the score's time penalty runs to that limit", () => {
  const { baseScore, timerSeconds } = MINIGAME_RULES.MG19;
  assert.equal(timerSeconds, 480);
  const score = (timeTakenSeconds) => calculateScore({ baseScore, timerSeconds, timeTakenSeconds, won: true });
  assert.equal(score(60), 100, "full score inside the 60s grace");
  assert.equal(score(270), 50, "halfway between 60s and 480s costs half");
  assert.equal(score(480), 10, "a win at the limit floors at 10%");
  // The same 270s win would have scored only 13 against the old 300s limit.
  assert.equal(calculateScore({ baseScore, timerSeconds: 300, timeTakenSeconds: 270, won: true }), 13);
});

