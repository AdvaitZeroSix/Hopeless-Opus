// Story progression: where the team is, and how they move.
//
// Progress lives on the user document in Mongo (`user.currentStoryId`) via the
// authenticated /api/story routes. Requests go through the shared axios instance,
// so an expired access token is refreshed and the request retried (lib/api.js).
// Authenticated failures are surfaced so pause and moderation controls cannot
// be bypassed by falling back to public story previews.
import { api } from './lib/api.js'

/** `MG*`, `2_MG*`, and `3_MG*` nodes are minigame hand-offs rather than scenes — see minigames/registry.js. */
export const isMinigame = (storyId) => /^(?:[23]_|\d+_)?MG/i.test(storyId || '')

const get = async (path) => (await api.get(path)).data
const post = async (path, body) => (await api.post(path, body)).data
export const loadPhaseAccess = () => get('/story/phase-access')

const setLocalId = (id) => localStorage.setItem('storyId', id)

/** The node the team left off at. */
export async function loadCurrentStory() {
  const { story } = await get('/story/current/me')
  setLocalId(story.storyID)
  return story
}

/**
 * Move one node forward. `choiceIndex` picks the branch on a choice node;
 * `success` picks the branch when finishing a minigame node. The server maps
 * the index/result through `nextID` and saves it — the client never names the
 * next node itself.
 *
 * Returns the next node, or `{ minigameId }` when a game comes next.
 */
export async function advanceStory(storyId, { choiceIndex = 0, success } = {}) {
  const data = isMinigame(storyId)
      ? await post('/story/level-end', { storyId, success })
      : await post('/story/current/choice', { storyId, choiceIndex })

  const nextId = data.minigame?.id || data.nextStory?.storyID
  if (nextId) setLocalId(nextId)
  return data.minigame ? { minigameId: data.minigame.id } : { story: data.nextStory }
}
