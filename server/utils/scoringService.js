/**
 * Calculates score based on the blackboard formula:
 * Score = round(max(0, (x * (1 - max(0, (t_used - 60)/(t_lim - 60)))) / ((1 + hints/3) * (1 + retries/retryDivisorBase))))
 *
 * Special Rules:
 * - Skip: -5 points
 * - Loss/Failed: 0 points
 * - Win floor: a win always scores at least 10% of baseScore, however long it
 *   took or however many hints/retries were used — penalties can erode a win
 *   down to that floor, never to zero.
 * - Grace period: first 60 seconds suffer zero time penalty
 * - retryDivisorBase (default 2) softens the retry penalty for games where
 *   "retries" counts something more frequent than a deliberate full reset —
 *   e.g. MG9E counts every wrong guess, not a Reset-button press, so it uses
 *   a higher base (see MINIGAME_RULES.MG9E.retryDivisorBase).
 */
export function calculateScore({
  baseScore = 100,
  timerSeconds = 300,
  timeTakenSeconds = 0,
  hintsUsed = 0,
  retries = 0,
  retryDivisorBase = 2,
  skipped = false,
  won = true,
}) {
  if (skipped) return -5;
  if (!won) return 0;

  const tUsed = Math.max(0, Number(timeTakenSeconds) || 0);
  const tLim = Number(timerSeconds) || 0;

  // 60-second grace period calculation. A game with no timer (tLim 0, e.g.
  // MG9B/MG10/MG14) applies no time penalty at all, rather than falling
  // back to a hidden 300s limit the player was never shown.
  let timeFactor = 1.0;
  if (tLim > 60) {
    const penaltyFraction = Math.max(0, (tUsed - 60) / (tLim - 60));
    timeFactor = Math.max(0, 1 - penaltyFraction);
  }

  const hintDivisor = 1 + (Number(hintsUsed) || 0) / 3;
  const retryDivisor = 1 + (Number(retries) || 0) / (Number(retryDivisorBase) || 2);

  const rawScore = (Number(baseScore) * timeFactor) / (hintDivisor * retryDivisor);
  const winFloor = Number(baseScore) * 0.1;

  return Math.round(Math.max(winFloor, rawScore));
}
