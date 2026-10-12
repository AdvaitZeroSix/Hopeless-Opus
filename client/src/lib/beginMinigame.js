import { api } from "./api.js";

/**
 * Tells the server the player pressed Start. The first call per session moves
 * its startedAt to now, so the countdown and the elapsed-time score begin here
 * rather than when MinigameLoader mounted the game. Falls back to /start when
 * no session exists yet (or the server predates /begin).
 *
 * Resolves to the server session (`game`), or null if both calls failed.
 */
export async function beginMinigame(minigameId) {
  const begin = async () => (await api.post("/minigames/begin", { minigameId })).data?.game;
  try {
    return await begin();
  } catch {
    // No session yet, or a server without /begin: make sure a session exists.
  }
  try {
    const { data } = await api.post("/minigames/start", { minigameId });
    try {
      return await begin();
    } catch {
      return data?.game ?? null;
    }
  } catch (err) {
    console.warn("Could not start minigame on server:", err);
    return null;
  }
}
