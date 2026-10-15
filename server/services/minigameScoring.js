import { MINIGAME_RULES, normalizeMinigameId } from "../config/minigameRules.js";
import { calculateScore } from "../utils/scoringService.js";

// Flat allowance for ordinary request latency between the client's timer
// hitting 0 and this call landing, so a genuine last-second win isn't flipped
// to a loss by normal network/round-trip delay.
const LATENCY_GRACE_SECONDS = 5;
// Per-hint/per-retry allowance: calculateScore already prices hints and
// retries into the score via hintDivisor/retryDivisor, so the timeout check
// shouldn't *also* punish the real wall-clock time they cost (reading a
// hint, re-attempting) by flipping an otherwise-legitimate finish to a hard
// loss on top of that.
const HINT_GRACE_SECONDS = 5;
const RETRY_GRACE_SECONDS = 3;

/**
 * Server-authoritative minigame completion scoring, shared by minigameController
 * and storyController so a session is scored exactly once and only from values
 * the server itself tracked (hints/retries via /minigames/hint and /retry-reset,
 * elapsed time via the session's own startedAt) — never from client-supplied
 * retries/hintsUsed/timeTakenSeconds, which a direct API call could spoof.
 */
export function scoreMinigameCompletion(user, rawMinigameId, { won, skipped = false } = {}) {
  const minigameId = normalizeMinigameId(rawMinigameId);
  const rules = MINIGAME_RULES[minigameId] || { baseScore: 100, timerSeconds: 300 };

  let game = user.minigames.find((g) => g.minigameId === minigameId);
  if (!game) {
    user.minigames.push({ minigameId, startedAt: new Date(), timerSeconds: rules.timerSeconds, hintsUsed: 0, retries: 0 });
    game = user.minigames[user.minigames.length - 1];
  }

  if (game.completed) return { score: game.score, game, alreadyCompleted: true };

  const isSkipped = Boolean(skipped);
  const elapsedSeconds = game.startedAt
    ? Math.max(0, Math.round((Date.now() - new Date(game.startedAt).getTime()) / 1000))
    : 0;
  const timerSeconds = game.timerSeconds || rules.timerSeconds;

  // A client-reported win is never trusted on its own: if the server's own
  // clock shows the timer had already run out, the attempt is scored as a
  // loss regardless of what the client claims (timerSeconds of 0 means the
  // game has no timer, so it's never time-barred). The allowed overrun is a
  // flat latency grace plus a per-hint/per-retry allowance, not a strict
  // equal-to-the-limit cutoff — a result landing exactly on or within that
  // grace of the limit still counts as on time.
  const graceSeconds =
    LATENCY_GRACE_SECONDS +
    (game.hintsUsed || 0) * HINT_GRACE_SECONDS +
    (game.retries || 0) * RETRY_GRACE_SECONDS;
  const timedOut = timerSeconds > 0 && elapsedSeconds > timerSeconds + graceSeconds;
  const isWon = Boolean(won) && !isSkipped && !timedOut;

  const score = calculateScore({
    baseScore: rules.baseScore,
    timerSeconds,
    timeTakenSeconds: elapsedSeconds,
    hintsUsed: game.hintsUsed || 0,
    retries: game.retries || 0,
    retryDivisorBase: rules.retryDivisorBase,
    skipped: isSkipped,
    won: isWon,
  });

  game.completed = true;
  game.completedAt = new Date();
  game.timeTakenSeconds = elapsedSeconds;
  game.skipped = isSkipped;
  game.won = isWon;
  game.score = score;

  user.points = Math.max(0, (user.points || 0) + score);
  user.markModified("minigames");

  return { score, game, alreadyCompleted: false };
}
