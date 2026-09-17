// Story progression: where the team is, and how they move.
//
// Progress lives on the user document in Mongo (`user.currentStoryId`) via the
// authenticated /api/story routes. Until a real login token exists we fall back
// to the public routes and keep the checkpoint in localStorage.
// ponytail: localStorage fallback goes away once AuthPage issues a real JWT.

// Empty = same origin: the Vite dev proxy forwards /api to the server. Set
// VITE_API_URL when the client is served from a different origin than the API.
const API = import.meta.env.VITE_API_URL || ''

/** `MG*` nodes are minigame hand-offs rather than scenes — see minigames/registry.js. */
export const isMinigame = (storyId) => /^MG/i.test(storyId || '')

const token = () => localStorage.getItem('token')

async function call(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || res.statusText)
  return res.json()
}

const localId = () => localStorage.getItem('storyId') || '01a'
const setLocalId = (id) => localStorage.setItem('storyId', id)

/** The node the team left off at. */
export async function loadCurrentStory() {
  try {
    const { story } = await call('/api/story/current/me')
    setLocalId(story.storyID)
    return story
  } catch {
    const { story } = await call(`/api/story/node/${localId()}`)
    return story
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
export async function advanceStory(storyId, { choiceIndex = 0, success } = {}) {
  let data
  try {
    data = isMinigame(storyId)
      ? await call('/api/story/level-end', {
          method: 'POST',
          body: JSON.stringify({ storyId, success }),
        })
      : await call('/api/story/current/choice', {
          method: 'POST',
          body: JSON.stringify({ storyId, choiceIndex }),
        })
  } catch {
    data = await call('/api/story/advance', {
      method: 'POST',
      body: JSON.stringify({ currentStoryId: storyId, choiceIndex, success }),
    })
  }

  const nextId = data.minigame?.id || data.nextStory?.storyID
  if (nextId) setLocalId(nextId)
  return data.minigame ? { minigameId: data.minigame.id } : { story: data.nextStory }
}
