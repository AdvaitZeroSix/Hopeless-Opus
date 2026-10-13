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
  const onCompleteRef = useRef(onComplete);
  const scheduledRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Scheduling is guarded by scheduledRef rather than effect cleanup, so an
  // unrelated re-render that hands us a new (but equivalent) outcome object,
  // or a new onComplete identity, can't reset or cancel an already-pending timer.
  useEffect(() => {
    if (scheduledRef.current || outcome === null || outcome === undefined || !onCompleteRef.current) return;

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
      // Require an explicit result field; an object with none of these set
      // hasn't actually resolved yet, so wait rather than silently scoring a loss.
      if (outcome.won === undefined && outcome.success === undefined && outcome.solved === undefined) return;
      const isWin = Boolean(outcome.won ?? outcome.success ?? outcome.solved);
      payload = {
        success: isWin,
        skipped: Boolean(outcome.skipped),
        hintsUsed: outcome.hintsUsed ?? 0,
        retries: outcome.retries ?? 0,
        timeTakenSeconds: outcome.timeTakenSeconds !== undefined ? outcome.timeTakenSeconds : elapsedNow,
      };
    } else {
      return;
    }

    scheduledRef.current = true;
    const effectiveDelay = payload.skipped ? 0 : delay;
    timerRef.current = setTimeout(() => onCompleteRef.current(payload), effectiveDelay);
  }, [outcome, delay]);

  useEffect(() => () => clearTimeout(timerRef.current), []);
}

export { useMinigameOutcome };
