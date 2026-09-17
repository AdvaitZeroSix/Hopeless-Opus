import { useEffect } from 'react'

/**
 * Reports a minigame's result to the story.
 *
 * `won` stays null/undefined while the game is playable; once it is a boolean
 * the player gets `delay` ms on the end screen, then `onComplete(won)` moves the
 * story to the branch that result earned. Without `onComplete` — the game opened
 * directly at its own route — nothing happens and the end screen just stays up.
 */
export default function useMinigameOutcome(won, onComplete, delay = 3500) {
  useEffect(() => {
    if (typeof won !== 'boolean' || !onComplete) return undefined
    const timer = setTimeout(() => onComplete(won), delay)
    return () => clearTimeout(timer)
  }, [won, onComplete, delay])
}
