import { useEffect, useRef } from "react";

/**
 * Reports a minigame's result to the story with full outcome metrics.
 *
 * `outcome` can be:
 *   - boolean (`true` / `false`)
 *   - object (`{ won, success, solved, skipped, hintsUsed, retries, timeTakenSeconds }`)
 *
 * Stays null/undefined while the game is playable; once outcome is determined,
 * the player gets `delay` ms on the end screen, then `onComplete(payload)` moves the
 * story to the branch that result earned.
 */
export default function useMinigameOutcome(outcome, onComplete, delay = 3500) {
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    if (outcome === null || outcome === undefined || !onComplete) return undefined;

    let payload;
    const elapsedNow = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

    if (typeof outcome === "boolean") {
      payload = {
        success: outcome,
        skipped: false,
        hintsUsed: 0,
        retries: 0,
        timeTakenSeconds: elapsedNow,
      };
    } else if (typeof outcome === "object") {
      const isWin = Boolean(outcome.won ?? outcome.success ?? outcome.solved);
      payload = {
        success: isWin,
        skipped: Boolean(outcome.skipped),
        hintsUsed: outcome.hintsUsed ?? 0,
        retries: outcome.retries ?? 0,
        timeTakenSeconds: outcome.timeTakenSeconds !== undefined ? outcome.timeTakenSeconds : elapsedNow,
      };
    } else {
      return undefined;
    }

    const effectiveDelay = payload.skipped ? 0 : delay;
    const timer = setTimeout(() => onComplete(payload), effectiveDelay);
    return () => clearTimeout(timer);
  }, [outcome, onComplete, delay]);
}

export { useMinigameOutcome };
