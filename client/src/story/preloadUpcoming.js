// Warms assets for nodes just ahead of the player, so the next screen is
// already decoded/buffered by the time they arrive.
import { api } from '../lib/api.js'

let graphPromise = null
let resolvedGraph = null
const getGraph = () =>
  graphPromise ||
  (graphPromise = api
    .get('/story/all')
    .then(({ data }) => (resolvedGraph = new Map((data.stories || []).map((n) => [n.storyID, n]))))
    .catch(() => (resolvedGraph = new Map())))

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

/** Preloads backgroundImg/backgroundMusic for up to `limit` nodes reached by walking nextID from `storyID`. */
export async function preloadUpcoming(storyID, limit = 5) {
  const byId = await getGraph()
  const seen = new Set([storyID])
  const queue = [...(byId.get(storyID)?.nextID || [])]
  let found = 0

  while (queue.length && found < limit) {
    const id = queue.shift()
    if (seen.has(id)) continue
    seen.add(id)
    const node = byId.get(id)
    if (!node) continue
    preloadImage(node.backgroundImg)
    preloadAudio(node.backgroundMusic)
    found += 1
    queue.push(...(node.nextID || []))
  }
}
