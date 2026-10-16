// Warms assets for nodes just ahead of the player, so the next screen is
// already decoded/buffered by the time they arrive.
import { api } from '../lib/api.js'
import STORY_ASSET_MAP from './storyAssetMap.json'

let graphPromise = null
let resolvedGraph = null
let creditsWarmed = false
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

// The Phase 3 end credits play right after an ending scene; buffer them once an ending is close.
function warmEndCredits() {
  if (creditsWarmed) return
  creditsWarmed = true
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.src = '/hoend.mp4'
}

/** Preloads backgroundImg/backgroundMusic for up to `limit` nodes ahead of `storyID`, fetched fresh from the server each call since the set is phase-gated to the team's own position. */
export async function preloadUpcoming(storyID, limit = 5) {
  graphPromise = getGraph(storyID, limit)
  const byId = await graphPromise
  for (const node of byId.values()) {
    // Same lookup order as the story screen: the node's own image, then the asset map
    preloadImage(node.backgroundImg || STORY_ASSET_MAP[node.storyID])
    preloadAudio(node.backgroundMusic)
    if (node.storyID.startsWith('3_') && !node.nextID?.length) warmEndCredits()
  }
}
