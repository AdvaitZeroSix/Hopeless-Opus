// Story progression: where the team is, and how they move.
//
// Progress lives on the user document in Mongo (`user.currentStoryId`) via the
// authenticated /api/story routes. Requests go through the shared axios instance,
// so an expired access token is refreshed and the request retried (lib/api.js).
// If an authenticated call still fails we fall back to the public routes and keep
// the checkpoint in localStorage.
// ponytail: localStorage fallback can go now that AuthPage issues a real JWT.
import { api } from './lib/api.js'
import { getStoryGraphSync } from './story/preloadUpcoming.js'

/** `MG*`, `2_MG*`, and `3_MG*` nodes are minigame hand-offs rather than scenes — see minigames/registry.js. */
export const isMinigame = (storyId) => /^(?:[23]_|\d+_)?MG/i.test(storyId || '')

/**
 * Predicts the next node from the already-cached story graph (see
 * preloadUpcoming.js), without waiting on the server. Mirrors the server's
 * nextId() resolution in storyController.js exactly, so it matches the real
 * answer for normal play — the server call is still what persists progress
 * and is authoritative; this is purely a UI head start.
 * Returns null if the graph hasn't loaded yet or the node is unknown.
 */
export function predictNext(storyId, { choiceIndex = 0, success, skipped = false } = {}) {
  const graph = getStoryGraphSync()
  const node = graph?.get(storyId)
  if (!node || !Array.isArray(node.nextID)) return null

  let destId
  if (isMinigame(storyId)) {
    if (typeof success !== 'boolean' && !skipped) return null
    destId = success && !skipped ? node.nextID[0] : node.nextID[1] || node.nextID[0]
  } else {
    if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= node.nextID.length) return null
    destId = node.nextID[choiceIndex]
  }
  if (!destId) return null

  const nextNode = graph.get(destId)
  if (!nextNode) return null
  return isMinigame(destId) ? { minigameId: destId } : { story: nextNode }
}

const get = async (path) => (await api.get(path)).data
const post = async (path, body) => (await api.post(path, body)).data
export const loadPhaseAccess = () => get('/story/phase-access')

const localId = () => localStorage.getItem('storyId') || '01a'
const setLocalId = (id) => localStorage.setItem('storyId', id)

/** The node the team left off at. */
export async function loadCurrentStory() {
  try {
    const { story } = await get('/story/current/me')
    setLocalId(story.storyID)
    return story
  } catch {
    try {
      const { story } = await get(`/story/node/${localId()}`)
      return story
    } catch {
      setLocalId('01a')
      const { story } = await get('/story/node/01a')
      return story
    }
  }
}

/**
 * Move one node forward. `choiceIndex` picks the branch on a choice node;
 * `success` picks the branch when finishing a minigame node. The server maps
 * the index/result through `nextID` and saves it — the client never names the
 * next node itself.
 *
 * Returns the next node, or `{ minigameId }` when a game comes next.
 */
export async function advanceStory(storyId, { choiceIndex = 0, success, ...metadata } = {}) {
  let data
  try {
    data = isMinigame(storyId)
      ? await post('/story/level-end', { storyId, success, ...metadata })
      : await post('/story/current/choice', { storyId, choiceIndex })
  } catch {
    data = await post('/story/advance', { currentStoryId: storyId, choiceIndex, success, ...metadata })
  }

  const nextId = data.minigame?.id || data.nextStory?.storyID
  if (nextId) setLocalId(nextId)
  return data.minigame ? { minigameId: data.minigame.id } : { story: data.nextStory }
}
