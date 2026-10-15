// Warms assets for nodes just ahead of the player, so the next screen is
// already decoded/buffered by the time they arrive.
import { api } from '../lib/api.js'

let graphPromise = null
let resolvedGraph = null
const getGraph = (storyID, limit) =>
  api
    .get('/story/upcoming', { params: { limit } })
    .then(({ data }) => (resolvedGraph = new Map((data.nodes || []).map((n) => [n.storyID, n]))))
    .catch(() => (resolvedGraph = new Map()))

/** Synchronous access to the cached story graph, once loaded (null before then). */
export function getStoryGraphSync() {
  return resolvedGraph
}

function preloadImage(url) {
  if (!url || url.endsWith('.mp4') || url.includes('/video/upload/')) return
  new Image().src = url
}

function preloadAudio(url) {
  if (!url) return
  const audio = new Audio()
  audio.preload = 'auto'
  audio.src = url
}

/** Preloads backgroundImg/backgroundMusic for up to `limit` nodes ahead of `storyID`, fetched fresh from the server each call since the set is phase-gated to the team's own position. */
export async function preloadUpcoming(storyID, limit = 5) {
  graphPromise = getGraph(storyID, limit)
  const byId = await graphPromise
  for (const node of byId.values()) {
    preloadImage(node.backgroundImg)
    preloadAudio(node.backgroundMusic)
  }
}
